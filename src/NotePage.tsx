import type { ProjectNote, Work } from './model'
import { useLayoutEffect } from 'react'
import { usePanelEntrance } from './motion'
import { Arrow, RouteLink, type Navigate } from './ProjectWorkspace'
import type { View } from './ViewButton'

export function NotePage({ work, note, view, navigate }: {
  work: Work; note: ProjectNote; view: View; navigate: Navigate
}) {
  const panel = usePanelEntrance()
  const overview = { view, selected: work.id }
  const index = work.notes.indexOf(note)
  const previous = work.notes[index - 1]
  const next = work.notes[index + 1]
  const { figure } = note
  const hasText = note.paragraphs.length > 0 || note.sections != null
  useLayoutEffect(() => {
    const title = document.title
    document.title = note.title + ' · ' + work.title + ' · Giho Atlas'
    panel.current?.querySelector('h2')?.focus({ preventScroll: true })
    panel.current?.closest('main')?.scrollIntoView({ block: 'start', behavior: 'instant' })
    return () => { document.title = title }
  }, [panel, note, work])
  return <article className="project-workspace project-note" ref={panel} aria-labelledby="note-heading">
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <RouteLink to={{ view, selected: null }} navigate={navigate}>{view === 'map' ? 'Map' : 'Index'}</RouteLink>
      <RouteLink to={overview} navigate={navigate}>{work.title}</RouteLink>
    </nav>
    <div className="note-text">
      <h2 tabIndex={-1} id="note-heading">{note.title}</h2>
      {hasText && <div lang={note.lang}>
        {note.paragraphs.map((text, i) => <p key={i}>{text}</p>)}
        {note.sections && <ol className="note-sections">
          {note.sections.map(({ heading, text }, i) => <li key={i}>
            <h3><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span> {heading}</h3>
            <p>{text}</p>
          </li>)}
        </ol>}
      </div>}
    </div>
    {figure && <figure>
      <a href={figure.src} target="_blank" rel="noopener noreferrer" aria-label="Open full-size diagram in a new tab">
        <img lang={note.lang} src={figure.src} alt={figure.alt} />
      </a>
      <figcaption>
        <span lang={note.lang}>{figure.caption}</span>
        <a href={figure.src} target="_blank" rel="noopener noreferrer">View full size <span aria-hidden="true">↗</span></a>
      </figcaption>
    </figure>}
    <nav className="note-links" aria-label="Project notes">
      {previous && <RouteLink to={{ ...overview, note: previous.id }} navigate={navigate}>
        <Arrow />{previous.title}
      </RouteLink>}
      <RouteLink to={next ? { ...overview, note: next.id } : overview} navigate={navigate}>
        {next ? next.title : 'Back to ' + work.title}<Arrow />
      </RouteLink>
    </nav>
  </article>
}
