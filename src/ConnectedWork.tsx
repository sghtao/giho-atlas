import { connected, type Catalog, type Work } from './model'

export function ConnectedWork({ work, catalog, select }: {
  work: Work; catalog: Catalog; select: (work: Work) => void
}) {
  const links = catalog.connections.filter(link => connected(link, work.id))
  if (!links.length) return null
  return <section className="related" aria-labelledby="related-title" lang="en">
    <h3 id="related-title">Connected work</h3>
    <ul>{links.map(link => {
      const other = catalog.works.find(w => w.id === (link.from === work.id ? link.to : link.from))!
      return <li key={[link.from, link.to, link.kind].join('/')}><button type="button" onClick={() => select(other)}>
        <i data-kind={link.kind} aria-hidden="true" />
        {link.kind === 'topic' && <span className="sr-only">Related topic. </span>}
        <span><strong>{other.title}</strong><small>{link.reason}</small></span>
      </button></li>
    })}</ul>
  </section>
}
