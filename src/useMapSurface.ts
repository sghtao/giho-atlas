import { useLayoutEffect, useRef, type RefObject } from 'react'
import { gsap } from 'gsap'
import type { Catalog } from './model'
import { clamp, createMapScene, intersects, labelBox, mapProjection, nodeTransform, projectedPath, type Box, type Camera, type ExploreSurface, type MapMemory } from './mapSurface'

export function useMapSurface(field: RefObject<HTMLDivElement>, catalog: Catalog, memory: MapMemory, unfolded: boolean, explore: ExploreSurface) {
  const controller = useRef<{ center: (at: Camera, animate?: boolean) => void } | null>(null)
  useLayoutEffect(() => {
    const el = field.current!
    const scene = createMapScene(catalog, explore)
    const camera = memory.camera ??= { ...scene.home(el.clientWidth) }
    const paths = Array.from(el.querySelectorAll<SVGPathElement>('.edges path'))
    const buttons = new Map(Array.from(el.querySelectorAll<HTMLButtonElement>('[data-work]'), b => [b.dataset.work, b]))
    const nodes = catalog.works.map(work => {
      const element = buttons.get(work.id)!
      const override = explore === 'flat' && !unfolded ? work.flatLabelOffset : undefined
      const [offset, gap] = override ?? [work.labelOffset, 22]
      element.style.setProperty('--label-offset', -offset + 'px')
      element.style.setProperty('--label-gap', gap + 'px')
      return { work, element, copy: element.querySelector<HTMLElement>('.node-copy')!, offset, gap, width: 0, height: 0 }
    })
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0, height = 0, zoom = 1
    let pending = 0, disposed = false, blockClick = false
    let drag: { id: number; x: number; y: number; lastX: number; lastY: number; lastTime: number;
      start: Camera; vx: number; vy: number; moved: boolean } | null = null

    function paint() {
      pending = 0
      if (!width || !height || disposed) return
      const surface = mapProjection(width, height, scene, camera, unfolded)
      zoom = surface.zoom
      paths.forEach((p, i) => p.setAttribute('d', projectedPath(scene.curves[i], surface.project)))
      const poses = nodes.map(n => {
        const p = surface.project(n.work.anchor)
        n.element.style.transform = nodeTransform(p)
        n.element.dataset.front = String(p.front)
        const box = labelBox(p, -n.offset, n.work.side === 'above' ? -n.gap - n.height : n.gap, n.width, n.height)
        const mark = labelBox(p, -10, -10, 20, 20)
        const distance = Math.hypot(p.x - width / 2, p.y - height * .46)
        return { ...n, p, box, mark, distance }
      })
      // Give the nearest readable labels priority. A distant work keeps its marker as it rolls away.
      const visible = poses.filter(n => n.p.front)
      const occupied: Box[] = []
      const frame = { left: 0, top: 0, right: width, bottom: height }
      for (const n of poses.sort((a, b) => a.distance - b.distance)) {
        const visibleHeight = Math.min(n.box.bottom, height) - Math.max(n.box.top, 0)
        const visibleWidth = Math.min(n.box.right, width) - Math.max(n.box.left, 0)
        const show = unfolded || (n.p.front && n.p.a > .34 && n.p.d > .34 && intersects(n.box, frame, 0)
          && visibleHeight >= (n.box.bottom - n.box.top) * .60 && visibleWidth >= (n.box.right - n.box.left) * .35
          && !visible.some(other => n !== other && intersects(n.box, other.mark))
          && !occupied.some(other => intersects(n.box, other, 9)))
        n.element.dataset.label = String(show)
        if (show) occupied.push(n.box)
      }
    }
    function queue() { if (!pending && !disposed) pending = requestAnimationFrame(paint) }
    function measure() {
      width = el.clientWidth
      height = el.clientHeight
      for (const n of nodes) { n.width = n.copy.offsetWidth; n.height = n.copy.offsetHeight }
      queue()
    }
    function center(at: Camera, animate = false) {
      const x = clamp(at.x, scene.left, scene.right), y = clamp(at.y, scene.top, scene.bottom)
      gsap.killTweensOf(camera)
      if (animate && !motion.matches) {
        gsap.to(camera, { x, y, duration: .38, ease: 'power3.out', onUpdate: queue })
      } else {
        camera.x = x
        camera.y = y
        queue()
      }
    }
    function down(e: PointerEvent) {
      if (unfolded || drag || !e.isPrimary || e.button !== 0) return
      gsap.killTweensOf(camera)
      blockClick = false
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY,
        lastTime: e.timeStamp, start: { ...camera }, vx: 0, vy: 0, moved: false }
      // Window tracking preserves clicks on the original button until a real drag starts.
      if (!(e.target as Element).closest('button')) el.focus({ preventScroll: true })
    }
    function move(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 5) return
      if (!drag.moved) {
        drag.moved = true
        el.setPointerCapture(e.pointerId)
        el.dataset.dragging = ''
      }
      const dt = Math.max(12, e.timeStamp - drag.lastTime)
      drag.vx = clamp((drag.lastX - e.clientX) / dt / zoom, -2.8, 2.8)
      drag.vy = clamp((drag.lastY - e.clientY) / dt / zoom, -2.8, 2.8)
      drag.lastX = e.clientX; drag.lastY = e.clientY; drag.lastTime = e.timeStamp
      center({ x: drag.start.x - dx / zoom, y: drag.start.y - dy / zoom })
    }
    function end(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return
      const last = drag
      drag = null
      blockClick = last.moved
      delete el.dataset.dragging
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      if (last.moved && e.type === 'pointerup' && e.timeStamp - last.lastTime < 90 && !motion.matches)
        center({ x: camera.x + last.vx * 110, y: camera.y + last.vy * 110 }, true)
    }
    function click(e: MouseEvent) {
      if (blockClick && e.detail !== 0) { e.preventDefault(); e.stopPropagation() }
    }
    function wheel(e: WheelEvent) {
      if (unfolded || e.ctrlKey || (el.closest('main')?.querySelector('.reader') && !e.deltaX && !e.shiftKey)) return
      const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1
      const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * factor / zoom
      const dy = (e.shiftKey ? 0 : e.deltaY) * factor / zoom
      const x = clamp(camera.x + dx, scene.left, scene.right), y = clamp(camera.y + dy, scene.top, scene.bottom)
      if (x === camera.x && y === camera.y) return
      e.preventDefault()
      center({ x, y })
    }
    function keys(e: KeyboardEvent) {
      if (unfolded || e.altKey || e.ctrlKey || e.metaKey) return
      const step = (e.shiftKey ? .65 : .26) * Math.min(width, height) / zoom
      const moves: Record<string, Camera> = { ArrowLeft: { x: camera.x - step, y: camera.y },
        ArrowRight: { x: camera.x + step, y: camera.y }, ArrowUp: { x: camera.x, y: camera.y - step },
        ArrowDown: { x: camera.x, y: camera.y + step }, Home: scene.home(width) }
      if (moves[e.key]) { e.preventDefault(); center(moves[e.key]) }
    }
    function focus(e: FocusEvent) {
      const button = (e.target as Element).closest<HTMLButtonElement>('[data-work]')
      if (unfolded || drag || !button) return
      const work = nodes.find(n => n.element === button)?.work
      if (work) center({ x: work.anchor[0], y: work.anchor[1] })
    }
    function stopMotion() { if (motion.matches) gsap.killTweensOf(camera) }
    controller.current = { center }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    nodes.forEach(n => observer.observe(n.copy))
    measure()
    document.fonts.ready.then(() => { if (!disposed) measure() })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    el.addEventListener('lostpointercapture', end)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('keydown', keys)
    el.addEventListener('focusin', focus)
    motion.addEventListener('change', stopMotion)
    return () => {
      disposed = true
      controller.current = null
      cancelAnimationFrame(pending)
      gsap.killTweensOf(camera)
      if (drag && el.hasPointerCapture(drag.id)) el.releasePointerCapture(drag.id)
      delete el.dataset.dragging
      observer.disconnect()
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      el.removeEventListener('lostpointercapture', end)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('keydown', keys)
      el.removeEventListener('focusin', focus)
      motion.removeEventListener('change', stopMotion)
    }
  }, [catalog, memory, field, unfolded, explore])
  return controller
}
