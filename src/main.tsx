import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import catalog from 'virtual:atlas-catalog'
import type { Work } from './model'
import { Byline, Mark } from './Marks'
import { WorkMap } from './WorkMap'
import { Reader } from './Reader'
import mapIcon from './art/map.svg?raw'
import indexIcon from './art/index.svg?raw'
import './style.css'

type View = 'map' | 'index'
const workById = new Map(catalog.works.map(w => [w.id, w]))
const indexOrder = [...catalog.works].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
const root = document.getElementById('giho-atlas')!
function readLocation(): { view: View; selected: string | null } {
  const params = new URLSearchParams(location.search)
  const id = params.get('work') ?? root.dataset.initialWork ?? ''
  return { view: params.get('view') === 'index' ? 'index' : 'map', selected: workById.has(id) ? id : null }
}
function App() {
  const [state, setState] = useState(readLocation)
  const origin = useRef<HTMLElement | null>(null)
  const selected = workById.get(state.selected ?? '')
  function change(view: View, id: string | null) {
    setState({ view, selected: id })
    if (window.self !== window.top || !/^https?:$/.test(location.protocol)) return
    const url = new URL(location.href)
    if (id) url.searchParams.set('work', id); else url.searchParams.delete('work')
    if (view === 'index') url.searchParams.set('view', view); else url.searchParams.delete('view')
    if (url.href !== location.href) history.pushState(null, '', url)
  }
  function close() {
    change(state.view, null)
    if (origin.current?.isConnected) origin.current.focus({ preventScroll: true })
  }
  useEffect(() => {
    const update = () => setState(readLocation())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  function choose(work: Work, button: HTMLElement) {
    origin.current = button
    if (state.selected === work.id) { close(); return }
    change(state.view, work.id)
    if (root.clientWidth <= 760) requestAnimationFrame(() => {
      document.getElementById('work-reader')?.scrollIntoView({ block: 'nearest' })
    })
  }
  return <main className="atlas" onKeyDown={event => { if (event.key === 'Escape' && selected) { close(); event.preventDefault() } }}>
    <header className="mast"><h1>Giho Atlas</h1><nav aria-label="Views">
      {(['map', 'index'] as const).map(view => <button key={view} type="button" data-view={view} aria-pressed={state.view === view}
        onClick={() => { origin.current = null; change(view, null) }}>
        <span className="nav-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: view === 'map' ? mapIcon : indexIcon }} />
        <span>{view === 'map' ? 'Map' : 'Index'}</span>
      </button>)}
    </nav></header>
    {state.view === 'map'
      ? <WorkMap catalog={catalog} selected={state.selected} onSelect={choose} />
      : <section className="index" aria-label="Work index">{indexOrder.map(work =>
        <button type="button" key={work.id} data-index-work={work.id} aria-pressed={selected?.id === work.id}
          onClick={evt => choose(work, evt.currentTarget)}>
          <Mark work={work}/><span className="index-title">{work.title}{work.date && <small>{work.date}</small>}</span>
          <Byline work={work} count />
        </button>)}</section>}
    {selected && <Reader key={selected.id} work={selected} catalog={catalog} close={close} select={work => change(state.view, work.id)} />}
  </main>
}
createRoot(root).render(<App />)
