import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import type { Catalog, Work } from './model'
import { Bulb, Byline } from './Marks'
import { connected } from './WorkMap'

function sourceLabel(url: string) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'medium.com' || host.endsWith('.medium.com')) return 'Read on Medium'
  if (host === 'github.com') return 'View on GitHub'
  if (host === 'x.com' || host === 'twitter.com') return 'Read on X'
  return 'Open original'
}

export function Reader({ work, catalog, select, close }: {
  work: Work; catalog: Catalog; select: (work: Work) => void; close: () => void
}) {
  const box = useRef<HTMLElement>(null)
  const [roleOpen, setRoleOpen] = useState(false)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(box.current, { y: 5, opacity: .62 }, { y: 0, opacity: 1, duration: .22, ease: 'power2.out', clearProps: 'transform,opacity' })
    })
    return () => media.revert()
  }, [work.id])
  const links = catalog.connections.filter(link => connected(link, work.id))
  return <section ref={box} className="reader" id="work-reader" aria-label={work.title + ' details'}
    onKeyDown={event => {
      if (event.key === 'Escape' && roleOpen) {
        setRoleOpen(false)
        event.stopPropagation()
        event.preventDefault()
      }
    }}>
    <button type="button" className="close-reader" onClick={close}>Close <span aria-hidden="true">×</span></button>
    <div className="reading">
      <h2 lang={work.originalTitle ? 'ko' : 'en'}>{work.originalTitle || work.title}</h2>
      <Byline work={work} roleDisclosure={{ open: roleOpen, toggle: () => setRoleOpen(!roleOpen) }} />
      <p id="atlas-role-note" hidden={!roleOpen}>{work.role === 'Researcher'
        ? 'I compare primary sources and explain how a payment works.'
        : 'I model interbank payments and test their settlement rules on a distributed ledger.'}</p>
      <p>{work.summary}</p>
      {work.url && <a href={work.url} target="_blank" rel="noopener noreferrer">{sourceLabel(work.url)}</a>}
    </div>
    <div className="context">
      {work.ideas.length > 0 && <section className="ideas" aria-labelledby="ideas-title">
        <h3 id="ideas-title"><Bulb /> Ideas</h3>
        <ul>{work.ideas.map(idea => <li key={idea.id} data-idea={idea.id}>
          <span>{idea.title}</span>{idea.focus && <span className="material">{idea.focus}</span>}
        </li>)}</ul>
      </section>}
      {links.length > 0 && <section className="related" aria-labelledby="related-title">
        <h3 id="related-title">Connected work</h3>
        <ul>{links.map(link => {
          const other = catalog.works.find(w => w.id === (link.from === work.id ? link.to : link.from))!
          return <li key={[link.from, link.to, link.kind].join('/')}><button type="button" onClick={() => select(other)}>
            <i className={link.kind === 'revisited' ? 'dashes' : ''} aria-hidden="true" />
            <span><strong>{other.title}</strong><small>{link.reason}</small></span>
          </button></li>
        })}</ul>
      </section>}
    </div>
  </section>
}
