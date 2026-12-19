import { useLayoutEffect, useState } from 'react'
import type { Catalog, Work } from './model'
import { IdeasIcon, Byline } from './Marks'
import { ConnectedWork } from './ConnectedWork'
import { usePanelEntrance } from './motion'
import { Arrow, RouteLink, type Navigate } from './ProjectWorkspace'

function sourceLabel(url: URL) {
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'medium.com' || host.endsWith('.medium.com')) return 'Read on Medium'
  if (host === 'github.com') return 'View on GitHub'
  if (host === 'x.com' || host === 'twitter.com') return 'Read on X'
  return 'Open original'
}

export function Reader({ work, catalog, navigate, close, view }: {
  work: Work; catalog: Catalog; navigate: Navigate; close: () => void; view: 'map' | 'index'
}) {
  const box = usePanelEntrance()
  const [roleOpen, setRoleOpen] = useState(false)
  const source = work.url ? new URL(work.url) : null
  const blog = source?.hostname === 'velog.io' && /^\/@[^/]+\/posts\/?$/.test(source.pathname)
  const link = source && <a href={work.url} target="_blank" rel="noopener noreferrer">
    {blog ? 'Development Blog · Velog' : sourceLabel(source)} <span aria-hidden="true">↗</span>
  </a>
  useLayoutEffect(() => {
    box.current?.querySelector('h2')?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'nearest' })
  }, [box, work.id])
  return <section ref={box} className="reader" id="work-reader" aria-label={work.title + ' details'}
    onKeyDown={event => {
      if (event.key === 'Escape' && roleOpen) {
        setRoleOpen(false)
        event.stopPropagation()
        event.preventDefault()
      }
    }}>
    <button type="button" className="close-reader" onClick={close}>Back to {view}</button>
    <div className="reading">
      <h2 tabIndex={-1} lang={work.originalTitle ? 'ko' : 'en'}>{work.originalTitle || work.title}</h2>
      {blog && link}
      {work.date && <time dateTime={work.date}>{work.date}</time>}
      <Byline work={work} roleDisclosure={{ open: roleOpen, toggle: () => setRoleOpen(!roleOpen) }} />
      <p id="atlas-role-note" hidden={!roleOpen}>{work.role === 'Researcher'
        ? 'I compare primary sources and explain how a payment works.'
        : 'I design transaction flows and test how they settle.'}</p>
      {work.summary && <p>{work.summary}</p>}
      {!blog && link}
      {work.workspace && <RouteLink className="project-link" to={{ view, selected: work.id, stage: 'overview' }} navigate={navigate}>
        Explore project <Arrow />
      </RouteLink>}
    </div>
    {work.recognition && <section className="recognition" aria-labelledby="recognition-title" lang="en">
      <h3 id="recognition-title">Recognition</h3>
      <p><strong>{work.recognition.award}</strong>{work.recognition.event}</p>
      <p>{work.recognition.team}</p>
    </section>}
    <div className="context">
      {work.notes.length > 0 && <section className="project-notes" aria-labelledby="notes-title">
        <h3 id="notes-title">Project notes</h3>
        <ul>{work.notes.map(note => <li key={note.id}>
          <RouteLink to={{ view, selected: work.id, note: note.id }} navigate={navigate}>
            <span>{note.category}</span><strong>{note.title}</strong><Arrow />
          </RouteLink>
        </li>)}</ul>
      </section>}
      {work.ideas.length > 0 && <section className="ideas" aria-labelledby="ideas-title">
        <h3 id="ideas-title"><IdeasIcon /> Ideas</h3>
        <ul>{work.ideas.map(idea => <li key={idea.id} data-idea={idea.id}>
          <span>{idea.title}</span>{idea.focus && <span className="material">{idea.focus}</span>}
        </li>)}</ul>
      </section>}
      <ConnectedWork work={work} catalog={catalog} select={other => navigate({ view, selected: other.id })} />
    </div>
  </section>
}
