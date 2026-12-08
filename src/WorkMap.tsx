import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { gsap } from 'gsap'
import type { Catalog, Connection, Work } from './model'
import { Byline, Mark } from './Marks'
import { useItemPreview } from './useItemPreview'
import { usePanelEntrance } from './motion'

type Point = { x: number; y: number }

function curve(a: Point, b: Point, narrow: boolean, lane: number) {
  if (narrow) {
    const side = Math.max(4, Math.min(a.x, b.x) - 17 - (lane % 5) * 5)
    const sign = Math.sign(b.y - a.y)
    const radius = Math.min(Math.abs(b.y - a.y) / 4, 18)
    return `M ${a.x} ${a.y} Q ${side} ${a.y} ${side} ${a.y + sign * radius} L ${side} ${b.y - sign * radius} Q ${side} ${b.y} ${b.x} ${b.y}`
  }
  const dx = b.x - a.x, dy = b.y - a.y
  if (Math.abs(dx) < Math.abs(dy) * .85) {
    const bend = Math.min(38, Math.abs(dy) * .18) * (dx < 0 ? -1 : 1)
    return `M ${a.x} ${a.y} C ${a.x + bend} ${a.y + dy * .34} ${b.x + bend} ${b.y - dy * .34} ${b.x} ${b.y}`
  }
  return `M ${a.x} ${a.y} C ${a.x + dx * .43} ${a.y} ${b.x - dx * .43} ${b.y} ${b.x} ${b.y}`
}

export function connected(link: Connection, id: string) {
  return link.from === id || link.to === id
}

export function WorkMap({ catalog, selected, onSelect, onReset }: {
  catalog: Catalog; selected: string | null; onSelect: (w: Work, el: HTMLElement) => void; onReset: () => void
}) {
  const field = useRef<HTMLDivElement>(null)
  const { previewed, previewProps } = useItemPreview()
  const panel = usePanelEntrance()
  const emphasis = selected ?? previewed
  useLayoutEffect(() => {
    const el = field.current!
    let alive = true
    function draw() {
      if (!alive) return
      const box = el.getBoundingClientRect()
      if (!box.width) return
      const points = new Map<string, Point>()
      el.querySelectorAll<HTMLElement>('[data-marker]').forEach(mark => {
        const b = mark.getBoundingClientRect()
        points.set(mark.dataset.marker!, { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 })
      })
      const narrow = getComputedStyle(el).display === 'flex'
      el.querySelectorAll<SVGPathElement>('path[data-from]').forEach((path, i) => {
        const a = points.get(path.dataset.from!), b = points.get(path.dataset.to!)
        if (a && b) path.setAttribute('d', curve(a, b, narrow, i))
      })
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(el)
    el.querySelectorAll('button').forEach(button => observer.observe(button))
    window.addEventListener('resize', draw, { passive: true })
    window.addEventListener('pageshow', draw)
    document.fonts?.ready.then(draw)
    return () => {
      alive = false; observer.disconnect()
      window.removeEventListener('resize', draw)
      window.removeEventListener('pageshow', draw)
    }
  }, [catalog])
  useLayoutEffect(() => {
    const paths = Array.from(field.current!.querySelectorAll<SVGPathElement>('.edges path'))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function paint() {
      for (const path of paths) {
        const active = path.dataset.emphasis === 'active'
        const quiet = path.dataset.emphasis === 'quiet'
        gsap.to(path, {
          stroke: active ? '#333' : quiet ? '#ddd' : '#aaa', strokeWidth: active ? 1.35 : 1.05,
          duration: motion.matches ? 0 : .18, ease: 'power2.out', overwrite: 'auto'
        })
      }
    }
    paint()
    motion.addEventListener('change', paint)
    return () => {
      motion.removeEventListener('change', paint)
      gsap.killTweensOf(paths)
    }
  }, [catalog, emphasis])
  const adjacent = new Set([selected])
  for (const edge of catalog.connections) if (selected && connected(edge, selected)) {
    adjacent.add(edge.from); adjacent.add(edge.to)
  }
  return <section ref={panel} aria-label="Map of connected work" className="work-map">
    <div className="map-field" ref={field} style={{ aspectRatio: catalog.width + '/' + catalog.height,
      '--map-scale': catalog.height / 800 } as CSSProperties}>
      <svg className="edges" aria-hidden="true">{catalog.connections.map(link =>
        <path key={[link.from, link.to, link.kind].join('/')} data-from={link.from} data-to={link.to} data-kind={link.kind}
          data-emphasis={emphasis ? (connected(link, emphasis) ? 'active' : 'quiet') : 'default'} />)}</svg>
      {[...catalog.works].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.id.localeCompare(b.id)).map(work =>
        <button key={work.id} type="button" className={'work-node ' + work.side} data-work={work.id}
          data-wide-label={work.wideLabel || undefined} data-muted={!!selected && !adjacent.has(work.id)}
          aria-pressed={work.workspace ? undefined : selected === work.id}
          aria-label={[work.title, work.role, work.state, work.ideas.length ? work.ideas.length + ' ideas' : ''].filter(Boolean).join(', ')}
          style={{ left: 100 * work.anchor[0] / catalog.width + '%', top: 100 * work.anchor[1] / catalog.height + '%' }}
          {...previewProps(work.id)}
          onClick={event => onSelect(work, event.currentTarget)}>
          <Mark work={work} />
          <span className="node-copy"><span className="work-title">{work.displayTitle}</span>
            {work.role && <Byline work={work} count engaged={selected === work.id || previewed === work.id} />}</span>
        </button>)}
    </div>
    <div className="legend"><span><i />Series or next step</span><span><i className="dashes" />Revisited in later work</span>
      {selected && <button type="button" className="reset-map" lang="ko" onClick={onReset}>전체 지도 보기</button>}</div>
  </section>
}
