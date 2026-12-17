export type Role = 'Researcher' | 'Solutions Architect'
export type WorkState = 'Thinking' | 'Researching' | 'Writing' | 'Designing' | 'Building' | 'Completed' | 'Published'
export type Idea = { id: string; title: string; focus: string }
export type ProjectNote = {
  id: string
  title: string
  category: string
  lang: 'en' | 'ko'
  paragraphs: string[]
  sections?: { heading: string; text: string }[]
  figure?: { src: string; alt: string; caption: string }
}
export function noteCount(work: Work) {
  const count = work.notes.length
  return count ? count + (count === 1 ? ' note' : ' notes') : ''
}
export type Point = [number, number]
export type Work = {
  id: string
  title: string
  displayTitle: string
  workspace: boolean
  wideLabel: boolean
  indexOrder?: number
  originalTitle: string
  role?: Role
  state: WorkState
  date: string
  url: string
  summary: string
  recognition?: { award: string; event: string; team: string }
  anchor: Point
  labelOffset: number
  flatLabelOffset?: Point
  side: 'above' | 'below'
  ideas: Idea[]
  notes: ProjectNote[]
}
export type Connection = { from: string; to: string; kind: 'sequence' | 'revisited' | 'topic'; reason: string; controls?: [Point, Point] }
export function connected(link: Connection, id: string) {
  return link.from === id || link.to === id
}
export type Catalog = { works: Work[]; connections: Connection[]; width: number; height: number }
