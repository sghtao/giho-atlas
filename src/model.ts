export type Role = 'Researcher' | 'Solutions Architect'
export type WorkState = 'Thinking' | 'Researching' | 'Writing' | 'Designing' | 'Building' | 'Completed' | 'Published'
export type Idea = { id: string; title: string; focus: string }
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
  anchor: [number, number]
  side: 'above' | 'below'
  ideas: Idea[]
}
export type Connection = { from: string; to: string; kind: 'sequence' | 'revisited'; reason: string }
export type Catalog = { works: Work[]; connections: Connection[]; width: number; height: number }
