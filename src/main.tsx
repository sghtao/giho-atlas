import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import catalog from 'virtual:atlas-catalog'
import type { Work } from './model'
import { WorkIndex } from './WorkIndex'
import { WorkMap } from './WorkMap'
import type { MapMemory } from './mapSurface'
import { Reader } from './Reader'
import { ViewButton } from './ViewButton'
import { ProjectWorkspace } from './ProjectWorkspace'
import { NotePage } from './NotePage'
import { readRoute, routeHref, type AtlasLocation } from './routes'
import './style.css'

const workById = new Map(catalog.works.map(w => [w.id, w]))
const indexOrder = [...catalog.works].sort((a, b) =>
  (a.indexOrder ?? Infinity) - (b.indexOrder ?? Infinity) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
const root = document.getElementById('giho-atlas')!
function readLocation(): AtlasLocation {
  const route = readRoute(location.search, workById, root.dataset.initialWork)
  const params = new URLSearchParams(location.search)
  const work = params.get('work')
  const retiredWork = !route.selected && (work === 'custody-otc' || work === 'fx')
  const retiredNote = route.selected === 't-layer' && params.has('note') && !route.note
  if (retiredWork || retiredNote) {
    const next = retiredWork ? { view: route.view, selected: work === 'custody-otc' ? 'koda' : null } : route
    if (window.self === window.top && /^https?:$/.test(location.protocol)) {
      history.replaceState(null, '', routeHref(next))
    }
    return next
  }
  return route
}
function App() {
  const [state, setState] = useState(readLocation)
  const mapMemory = useRef<MapMemory>({ unfolded: false })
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
  }
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = state
    if (state.selected || before.view !== state.view || !before.selected) return
    const source = state.view === 'map' ? 'data-work' : 'data-index-work'
    const button = root.querySelector<HTMLElement>('[' + source + '="' + before.selected + '"]')
    button?.focus({ preventScroll: true })
    if (state.view === 'index') button?.scrollIntoView({ block: 'nearest' })
    else root.querySelector('.mast')?.scrollIntoView({ block: 'start' })
  }, [state])
  useEffect(() => {
    const update = () => setState(readLocation())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  function choose(work: Work) {
    if (state.selected === work.id) { close(); return }
    change({ view: state.view, selected: work.id })
  }
  const note = selected?.notes.find(item => item.id === state.note)
  const detail = note || state.stage
  const reader = selected && <Reader key={selected.id} work={selected} catalog={catalog} close={close} view={state.view} navigate={change} />
  return <main className={detail ? 'atlas project-open' : 'atlas'} onKeyDown={event => {
    if (event.key !== 'Escape' || !selected) return
    if (state.template) change({ ...state, template: false })
    else if (state.stage && state.stage !== 'overview') change({ ...state, stage: 'overview' })
    else if (detail) change({ view: state.view, selected: selected.id })
    else close()
    event.preventDefault()
  }}>
    <header className="mast"><h1>Giho Atlas</h1><nav aria-label="Views">
      {(['map', 'index'] as const).map(view => <ViewButton key={view} view={view} selected={!detail && state.view === view}
        onSelect={() => change({ view, selected: null })} />)}
    </nav></header>
    {selected && note
      ? <NotePage key={selected.id + '/' + note.id} work={selected} note={note} view={state.view} navigate={change} />
      : selected && state.stage
      ? <ProjectWorkspace key={[selected.id, state.stage, state.template].join('/')} work={selected} catalog={catalog} route={state} navigate={change} />
      : state.view === 'map'
        ? <><WorkMap catalog={catalog} selected={state.selected} onSelect={choose} onReset={close} memory={mapMemory.current} />{reader}</>
        : <WorkIndex works={indexOrder} selected={state.selected} onSelect={choose} reader={reader} />}
  </main>
}
createRoot(root).render(<App />)
