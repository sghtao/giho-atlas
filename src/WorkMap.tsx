import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { connected, noteCount, type Catalog, type Work } from './model'
import { Byline, Mark } from './Marks'
import { useItemPreview } from './useItemPreview'
import { usePanelEntrance } from './motion'
import type { MapMemory } from './mapSurface'
import { useMapSurface } from './useMapSurface'

export function WorkMap({ catalog, selected, onSelect, onReset, memory }: {
  catalog: Catalog; selected: string | null; onSelect: (w: Work, el: HTMLElement) => void
  onReset: () => void; memory: MapMemory
}) {
  const field = useRef<HTMLDivElement>(null)
  const { previewed, previewProps } = useItemPreview()
  const panel = usePanelEntrance()
  const surface = new URLSearchParams(window.location.search).get('surface') === 'convex' ? 'convex' : 'flat'
  const [unfolded, setUnfolded] = useState(memory.unfolded)
  const camera = useMapSurface(field, catalog, memory, unfolded, surface)
  const emphasis = selected ?? previewed
  useLayoutEffect(() => {
    const work = catalog.works.find(w => w.id === selected)
    if (work && !unfolded) camera.current?.center({ x: work.anchor[0], y: work.anchor[1] })
  }, [selected, catalog, camera, unfolded])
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
  function toggleSurface() {
    memory.unfolded = !unfolded
    setUnfolded(!unfolded)
  }
  return <section ref={panel} aria-label="Map of connected work" className="work-map">
    <div className="map-field" ref={field} data-surface={unfolded ? 'unfolded' : surface}
      role="group" aria-label={unfolded ? 'Unfolded map' : 'Draggable map'} tabIndex={0} aria-describedby="map-help">
      <span className="sr-only" id="map-help">Drag or use the arrow keys to move. Home returns to the starting point. Tab to a work and press Enter to open it.</span>
      <svg className="edges" aria-hidden="true">{catalog.connections.map(link =>
        <path key={[link.from, link.to, link.kind].join('/')} data-from={link.from} data-to={link.to} data-kind={link.kind}
          data-emphasis={emphasis ? (connected(link, emphasis) ? 'active' : 'quiet') : 'default'} />)}</svg>
      {[...catalog.works].sort((a, b) => (a.indexOrder ?? Infinity) - (b.indexOrder ?? Infinity) || a.id.localeCompare(b.id)).map(work =>
        <button key={work.id} type="button" className={'work-node ' + work.side} data-work={work.id}
          data-wide-label={work.wideLabel || undefined} data-muted={!!selected && !adjacent.has(work.id)}
          aria-pressed={selected === work.id}
          aria-label={[work.title, work.role, work.state, work.ideas.length ? work.ideas.length + ' ideas' : '', noteCount(work)].filter(Boolean).join(', ')}
          {...previewProps(work.id)}
          onClick={event => onSelect(work, event.currentTarget)}>
          <Mark work={work} />
          <span className="node-copy"><span className="work-title">{work.displayTitle}</span>
            {work.role && <Byline work={work} count engaged={selected === work.id || previewed === work.id} />}</span>
        </button>)}
    </div>
    <div className="legend">
      <span><i />Series or next step</span>
      <span><i data-kind="revisited" />Revisited in later work</span>
      <span><i data-kind="topic" />Related topic</span>
      <div className="map-controls">
        {!unfolded && <span className="drag-hint">Drag to explore</span>}
        {selected ? <button type="button" lang="ko" onClick={() => { onReset(); memory.unfolded = true; setUnfolded(true) }}>전체 지도 보기</button>
          : <button type="button" aria-pressed={unfolded} onClick={toggleSurface}>{unfolded ? 'Explore map' : 'View full map'}</button>}
      </div>
    </div>
  </section>
}
