import { useLayoutEffect, type AnchorHTMLAttributes } from 'react'
import type { Catalog, Work } from './model'
import { ConnectedWork } from './ConnectedWork'
import { usePanelEntrance } from './motion'
import { routeHref, stages, type Stage, type AtlasLocation } from './routes'

export type Navigate = (target: AtlasLocation) => void
type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: AtlasLocation; navigate: Navigate }

export function RouteLink({ to, navigate, children, ...props }: LinkProps) {
  return <a {...props} href={routeHref(to)} onClick={event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to)
  }}>{children}</a>
}

export function Arrow() {
  return <svg className="action-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>
}

export function ProjectWorkspace({ work, catalog, route, navigate }: { work: Work; catalog: Catalog; route: AtlasLocation; navigate: Navigate }) {
  const panel = usePanelEntrance()
  const { view, template } = route
  const stage = route.stage === 'overview' ? undefined : route.stage
  const overview = { view, selected: work.id, stage: 'overview' } as const
  const listing = { ...overview, stage }
  const stageIds = Object.keys(stages) as Stage[]
  useLayoutEffect(() => {
    panel.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
    panel.current?.closest('main')?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [panel])

  function stageLinks(overviewList: boolean) {
    return <nav className={overviewList ? 'overview-links' : 'stage-links'} aria-label="작업 단계">
      {stageIds.map(id => <RouteLink key={id} navigate={navigate} to={{ ...overview, stage: id }}
        aria-current={stage === id ? 'page' : undefined}>
        {stages[id]}{overviewList && <Arrow />}
      </RouteLink>)}
    </nav>
  }
  return <section ref={panel} className="project-workspace" aria-labelledby="workspace-heading" lang="ko">
    <nav aria-label="탐색 경로" className="breadcrumbs">
      {!template && <RouteLink to={{ view, selected: null }} navigate={navigate}>{view === 'index' ? '인덱스' : '지도'}</RouteLink>}
      {!stage && <RouteLink to={{ view, selected: work.id }} navigate={navigate} lang="en">{work.title}</RouteLink>}
      {stage && <RouteLink to={overview} navigate={navigate}>작업 개요</RouteLink>}
      {template && <><RouteLink to={listing} navigate={navigate}>기록 목록</RouteLink><span aria-current="page">기록 서식</span></>}
    </nav>
    {!stage ? <div className="project-overview">
      <h2 id="workspace-heading" tabIndex={-1} lang="en">{work.displayTitle}</h2>
      {stageLinks(true)}
      <ConnectedWork work={work} catalog={catalog} select={other => navigate({ view, selected: other.id })} />
    </div> : template ? <div className="record-template">
      <h2 id="workspace-heading" tabIndex={-1}>기록 제목</h2>
      <div className="record-columns">
        <section className="record-body"><h3>본문</h3></section>
        <aside><section><h3>자료·산출물</h3></section><section><h3>연결된 기록</h3></section></aside>
      </div>
    </div> : <div className="project-stage">
      <aside>
        <RouteLink className="project-name" to={overview} navigate={navigate} lang="en">{work.displayTitle}</RouteLink>
        {stageLinks(false)}
      </aside>
      <div className="record-list">
        <h2 id="workspace-heading" tabIndex={-1}>{stages[stage]}</h2>
        <p>아직 등록된 기록이 없습니다.</p>
        <RouteLink className="template-link" to={{ ...listing, template: true }} navigate={navigate}>기록 서식 보기 <Arrow /></RouteLink>
      </div>
    </div>}
  </section>
}
