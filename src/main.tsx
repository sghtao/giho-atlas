import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import catalog from 'virtual:atlas-catalog'
import type { Work } from './model'
import { WorkIndex } from './WorkIndex'
import { WorkMap } from './WorkMap'
import { Reader } from './Reader'
import { ViewButton } from './ViewButton'
import { ProjectWorkspace } from './ProjectWorkspace'
import { readRoute, routeHref, type AtlasLocation } from './routes'
import './style.css'

const workById = new Map(catalog.works.map(w => [w.id, w]))
const indexOrder = [...catalog.works].sort((a, b) =>
  (a.indexOrder ?? Infinity) - (b.indexOrder ?? Infinity) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
const root = document.getElementById('giho-atlas')!
function readLocation() {
  return readRoute(location.search, workById, root.dataset.initialWork)
}
function App() {
  const [state, setState] = useState(readLocation)
  const origin = useRef<HTMLElement | null>(null)
  const selected = workById.get(state.selected ?? '')
  const previous = useRef(state)
  function change(next: AtlasLocation) {
    setState(next)
    if (window.self !== window.top || !/^https?:$/.test(location.protocol)) return
    const href = routeHref(next)
    if (href !== location.href) history.pushState(null, '', href)
  }
  function close() {
    change({ view: state.view, selected: null })
    if (origin.current?.isConnected) origin.current.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = state
    if (state.selected || before.view !== state.view || !workById.get(before.selected ?? '')?.workspace) return
    const source = state.view === 'map' ? 'data-work' : 'data-index-work'
    root.querySelector<HTMLElement>('[' + source + '="' + before.selected + '"]')?.focus()
  }, [state])
  useEffect(() => {
    const update = () => setState(readLocation())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  function choose(work: Work, button: HTMLElement) {
    origin.current = button
    if (state.selected === work.id) { close(); return }
    change({ view: state.view, selected: work.id })
    if (!work.workspace && root.clientWidth <= 900) requestAnimationFrame(() => {
      document.getElementById('work-reader')?.scrollIntoView({ block: 'nearest' })
    })
  }
  return <main className={selected?.workspace ? 'atlas project-open' : 'atlas'} onKeyDown={event => {
    if (event.key !== 'Escape' || !selected) return
    if (state.stage) change({ view: state.view, selected: selected.id, stage: state.template ? state.stage : undefined })
    else close()
    event.preventDefault()
  }}>
    <header className="mast"><h1>Giho Atlas</h1><nav aria-label="Views">
      {(['map', 'index'] as const).map(view => <ViewButton key={view} view={view} selected={!selected?.workspace && state.view === view}
        onSelect={() => { origin.current = null; change({ view, selected: null }) }} />)}
    </nav></header>
    {selected?.workspace
      ? <ProjectWorkspace key={[selected.id, state.stage, state.template].join('/')} work={selected} route={state} navigate={change} />
      : <>
        {state.view === 'map'
          ? <WorkMap catalog={catalog} selected={state.selected} onSelect={choose} onReset={close} />
          : <WorkIndex works={indexOrder} selected={state.selected} onSelect={choose} />}
        {selected && <Reader key={selected.id} work={selected} catalog={catalog} close={close}
          select={work => change({ view: state.view, selected: work.id })} />}
      </>}
  </main>
}
createRoot(root).render(<App />)
