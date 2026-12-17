import type { Catalog, Connection, Point } from './model'

export type Camera = { x: number; y: number }
export type ExploreSurface = 'convex' | 'flat'
export type MapMemory = { camera?: Camera; unfolded: boolean }
export type Pose = {
  x: number; y: number; a: number; b: number; c: number; d: number
  perspectiveX: number; perspectiveY: number; front: boolean
}
export type Project = (point: Point) => Pose
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function createMapScene(catalog: Catalog, surface: ExploreSurface) {
  const works = new Map(catalog.works.map(work => [work.id, work]))
  const curves = catalog.connections.map(edge => {
    const start = works.get(edge.from)!.anchor, end = works.get(edge.to)!.anchor
    return surface === 'flat' ? [start, end] : sampleCurve(start, end, edge)
  })
  // Center the composition even when the most connected project sits near an edge.
  const middle = { x: catalog.width / 2, y: catalog.height / 2 }
  const distance = ([x, y]: Point) => Math.hypot(x - middle.x, y - middle.y)
  const nearest = catalog.works.map(work => work.anchor)
    .sort((a, b) => distance(a) - distance(b))[0]
  // On a phone, open on a readable work rather than the gap between groups.
  const home = (width: number) => width <= 600 && nearest
    ? { x: nearest[0], y: nearest[1] } : middle
  const left = Math.min(0, ...catalog.works.map(w => w.anchor[0] - w.labelOffset))
  const top = Math.min(0, ...catalog.works.map(w => w.anchor[1] - 150))
  return { surface, curves, home, left, top, right: catalog.width, bottom: catalog.height }
}

function sampleCurve(start: Point, end: Point, edge: Connection): Point[] {
  const dx = end[0] - start[0], dy = end[1] - start[1]
  // A new connection bows gently, with the same upper limit even across a large map.
  const bend = Math.min(.022, 12 / Math.max(1, Math.hypot(dx, dy)))
  const [a, b] = edge.controls ?? [
    [start[0] + dx / 3 - dy * bend, start[1] + dy / 3 + dx * bend],
    [end[0] - dx / 3 - dy * bend, end[1] - dy / 3 + dx * bend]
  ]
  const length = Math.hypot(a[0] - start[0], a[1] - start[1]) + Math.hypot(b[0] - a[0], b[1] - a[1])
    + Math.hypot(end[0] - b[0], end[1] - b[1])
  const steps = clamp(Math.ceil(length / 14), 20, 600)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, u = 1 - t
    return [u ** 3 * start[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t ** 3 * end[0],
      u ** 3 * start[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t ** 3 * end[1]]
  })
}

function planarProjection(cx: number, cy: number, camera: Camera, zoom: number, labelScale: number) {
  const project: Project = ([x, y]) => ({
    x: cx + (x - camera.x) * zoom, y: cy + (y - camera.y) * zoom,
    a: labelScale, b: 0, c: 0, d: labelScale, perspectiveX: 0, perspectiveY: 0, front: true
  })
  return { zoom, project }
}

export function mapProjection(width: number, height: number, scene: ReturnType<typeof createMapScene>,
  camera: Camera, unfolded: boolean) {
  const cx = width / 2, cy = height * .46
  if (unfolded) {
    const scale = Math.min(width / (scene.right - scene.left), height / (scene.bottom - scene.top))
    const center = { x: (scene.left + scene.right) / 2, y: (scene.top + scene.bottom) / 2 }
    return planarProjection(cx, height / 2, center, scale, scale)
  }

  const unit = clamp(width / 1440, .82, 1.14)
  const zoom = unit * .70
  if (scene.surface === 'flat') return planarProjection(cx, cy, camera, zoom, unit)
  // Set the tilt at the farthest visible corner, so portrait and landscape have the same gentle arc.
  const corner = Math.hypot(cx, height - cy)
  const edgeTilt = 6 * Math.PI / 180
  const distance = corner * 3.2
  const radius = corner / (Math.sin(edgeTilt) - corner / distance * (1 - Math.cos(edgeTilt)))
  const project: Project = ([x, y]) => {
    const lon = (x - camera.x) * zoom / radius, lat = (y - camera.y) * zoom / radius
    const nx = Math.sin(lon) * Math.cos(lat), ny = Math.sin(lat), nz = Math.cos(lon) * Math.cos(lat)
    const front = Math.abs(lon) < Math.PI / 2 && Math.abs(lat) < Math.PI / 2 && nz > radius / (distance + radius)
    const eyeDepth = distance + radius * (1 - nz), scale = distance / eyeDepth
    const px = radius * nx * scale, py = radius * ny * scale
    if (!front) return { x: cx + px, y: cy + py, a: unit, b: 0, c: 0, d: unit, perspectiveX: 0, perspectiveY: 0, front }

    // Rotate one rigid label plane from facing the viewer to the surface normal, with no added roll.
    const turn = 1 / (1 + nz), size = unit * scale
    const perspectiveX = unit * nx / eyeDepth, perspectiveY = unit * ny / eyeDepth
    const cross = -size * nx * ny * turn
    return { x: cx + px, y: cy + py, a: size * (1 - nx * nx * turn) - px * perspectiveX,
      b: cross - py * perspectiveX, c: cross - px * perspectiveY,
      d: size * (1 - ny * ny * turn) - py * perspectiveY, perspectiveX, perspectiveY, front }
  }
  return { zoom, project }
}

export function nodeTransform(p: Pose) {
  const at = 'translate(' + p.x + 'px,' + p.y + 'px) '
  if (!p.perspectiveX && !p.perspectiveY) return at + 'matrix(' + [p.a, p.b, p.c, p.d, 0, 0].join(',') + ')'
  const plane = [p.a, p.b, 0, p.perspectiveX, p.c, p.d, 0, p.perspectiveY, 0, 0, 1, 0, 0, 0, 0, 1]
  return at + 'matrix3d(' + plane.join(',') + ')'
}

export function projectedPath(points: Point[], project: Project) {
  let path = '', drawing = false
  for (const point of points) {
    const p = project(point)
    if (p.front) path += (drawing ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)
    drawing = p.front
  }
  return path
}

export type Box = { left: number; top: number; right: number; bottom: number }
export function labelBox(p: Pose, x: number, y: number, width: number, height: number): Box {
  const corners = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const [u, v] of corners) {
    const w = 1 + p.perspectiveX * u + p.perspectiveY * v
    const sx = p.x + (p.a * u + p.c * v) / w, sy = p.y + (p.b * u + p.d * v) / w
    box.left = Math.min(box.left, sx); box.right = Math.max(box.right, sx)
    box.top = Math.min(box.top, sy); box.bottom = Math.max(box.bottom, sy)
  }
  return box
}

export function intersects(a: Box, b: Box, gap = 4) {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap
}
