import type { Catalog, Connection, Point } from './model'

export type Camera = { x: number; y: number }
export type MapMemory = { camera?: Camera; unfolded: boolean }
export type Pose = { x: number; y: number; a: number; b: number; c: number; d: number; front: boolean }
export type Project = (point: Point) => Pose
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function createMapScene(catalog: Catalog) {
  const works = new Map(catalog.works.map(work => [work.id, work]))
  const count = new Map<string, number>()
  const curves = catalog.connections.map(edge => {
    for (const id of [edge.from, edge.to]) count.set(id, (count.get(id) ?? 0) + 1)
    return sampleCurve(works.get(edge.from)!.anchor, works.get(edge.to)!.anchor, edge)
  })
  const hub = [...works.values()].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0))[0]
  const home = { x: hub?.anchor[0] ?? catalog.width / 2, y: hub?.anchor[1] ?? catalog.height / 2 }
  const left = Math.min(0, ...catalog.works.map(w => w.anchor[0] - w.labelOffset))
  const top = Math.min(0, ...catalog.works.map(w => w.anchor[1] - 150))
  return { curves, home, left, top, right: catalog.width, bottom: catalog.height }
}

function sampleCurve(start: Point, end: Point, edge: Connection): Point[] {
  const dx = end[0] - start[0], dy = end[1] - start[1]
  const [a, b] = edge.controls ?? [
    [start[0] + dx * .4, start[1] + dy * .12], [end[0] - dx * .4, end[1] - dy * .12]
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

export function mapProjection(width: number, height: number, scene: ReturnType<typeof createMapScene>,
  camera: Camera, unfolded: boolean) {
  const cx = width / 2, cy = height * .46
  if (unfolded) {
    const scale = Math.min(width / (scene.right - scene.left), height / (scene.bottom - scene.top))
    const mx = (scene.left + scene.right) / 2, my = (scene.top + scene.bottom) / 2
    const project: Project = ([x, y]) => ({ x: cx + (x - mx) * scale, y: height / 2 + (y - my) * scale,
      a: scale, b: 0, c: 0, d: scale, front: true })
    return { zoom: scale, project }
  }

  const unit = clamp(width / 1440, .82, 1.14)
  const radius = Math.min(1250 * unit, Math.max(440, width * 1.12))
  const distance = radius * 1.24
  const zoom = unit * .70
  const project: Project = ([x, y]) => {
    const lon = (x - camera.x) * zoom / radius, lat = (y - camera.y) * zoom / radius
    const sl = Math.sin(lon), cl = Math.cos(lon), st = Math.sin(lat), ct = Math.cos(lat)
    const depth = cl * ct, px = radius * sl * ct, py = radius * st
    const perspective = distance / (distance + radius * (1 - depth))
    const k = perspective / distance, size = unit * perspective
    // Project the two local tangent vectors too, so the lettering turns with its marker.
    return { x: cx + perspective * px, y: cy + perspective * py,
      a: size * ct * (cl - px * k * sl), b: size * (-py * k * sl * ct),
      c: size * (-sl * st - px * k * cl * st), d: size * (ct - py * k * cl * st),
      front: Math.abs(lon) < Math.PI / 2 && Math.abs(lat) < Math.PI / 2 && depth > radius / (distance + radius) }
  }
  return { zoom, project }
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
  const left = p.x + p.a * x + p.c * y, top = p.y + p.b * x + p.d * y
  return { left: left + Math.min(0, p.a * width) + Math.min(0, p.c * height),
    right: left + Math.max(0, p.a * width) + Math.max(0, p.c * height),
    top: top + Math.min(0, p.b * width) + Math.min(0, p.d * height),
    bottom: top + Math.max(0, p.b * width) + Math.max(0, p.d * height) }
}

export function intersects(a: Box, b: Box, gap = 4) {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap
}
