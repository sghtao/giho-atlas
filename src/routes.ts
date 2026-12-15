import type { Work } from './model'
import type { View } from './ViewButton'

export const stages = { research: '리서치', design: '설계', implementation: '구현' } as const
export type Stage = keyof typeof stages
export type AtlasLocation = { view: View; selected: string | null; note?: string; stage?: Stage | 'overview'; template?: boolean }

export function readRoute(search: string, works: Map<string, Work>, initialWork?: string): AtlasLocation {
  const params = new URLSearchParams(search)
  const work = works.get(params.get('work') ?? initialWork ?? '')
  const view = params.get('view') === 'index' ? 'index' : 'map'
  const note = params.get('note')
  if (note && work?.notes.some(item => item.id === note)) return { view, selected: work.id, note }
  const section = params.get('stage')
  if (work?.workspace && section === 'overview') return { view, selected: work.id, stage: section }
  if (work?.workspace && section && Object.hasOwn(stages, section)) {
    return { view, selected: work.id, stage: section as Stage, template: params.get('record') === 'template' }
  }
  return { view, selected: work?.id ?? null }
}

export function routeHref(route: AtlasLocation) {
  const url = new URL(window.location.href)
  const values = {
    view: route.view === 'index' ? 'index' : null,
    work: route.selected,
    note: route.note,
    stage: route.stage,
    record: route.stage && route.template ? 'template' : null
  }
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  return url.href
}
