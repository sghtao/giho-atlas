import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse } from 'yaml'

const states = new Set(['Thinking', 'Researching', 'Writing', 'Designing', 'Building', 'Completed', 'Published'])
const roles = new Set(['Researcher', 'Solutions Architect'])
const mapWidth = 2460
const mapHeight = 1290
const isPoint = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)

function insist(ok, message) {
  if (!ok) throw new Error(message)
}

function nonempty(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function readNotes(notes, filename) {
  insist(Array.isArray(notes), filename + ': notes must be a list')
  const ids = new Set()
  return notes.map(note => {
    const { id, title, category, lang = 'en', paragraphs = [], sections, figure } = note ?? {}
    insist(nonempty(id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !ids.has(id), filename + ': give each note a unique slug')
    ids.add(id)
    insist(nonempty(title) && nonempty(category), filename + ': a note needs a title and category')
    insist(lang === 'ko' || lang === 'en', filename + ': invalid note language')
    if (note.title_only === true) {
      insist(note.paragraphs == null && sections == null && figure == null, filename + ': remove title_only before adding note content')
      return { id, title, category, lang, paragraphs: [] }
    }
    insist(Array.isArray(paragraphs) && (paragraphs.length > 0 || figure != null) && paragraphs.every(nonempty),
      filename + ': missing note text or figure')
    if (sections != null) {
      insist(Array.isArray(sections) && sections.length && sections.every(s => nonempty(s?.heading) && nonempty(s?.text)),
        filename + ': each note section needs a heading and text')
    }
    if (figure != null) {
      insist(nonempty(figure.src) && /^images\/[a-z0-9-]+\.(png|webp|jpg)$/.test(figure.src)
        && nonempty(figure.alt) && nonempty(figure.caption), filename + ': invalid note figure')
    }
    return { id, title, category, lang, paragraphs,
      ...(sections && { sections: sections.map(({ heading, text }) => ({ heading, text })) }),
      ...(figure && { figure: { src: figure.src, alt: figure.alt, caption: figure.caption } }) }
  })
}

export function readWork(source, filename) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
  insist(front, filename + ': missing front matter')
  const item = parse(front[1])
  insist(item && typeof item === 'object' && !Array.isArray(item), filename + ': expected work metadata')
  const id = item.id ?? path.basename(filename, '.md')
  insist(nonempty(id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), filename + ': invalid work id')
  const workspace = item.workspace === true
  if (item.index_order != null) insist(Number.isSafeInteger(item.index_order) && item.index_order > 0, filename + ': expected a positive index order')
  if (item.workspace != null) insist(typeof item.workspace === 'boolean', filename + ': workspace must be a boolean')
  const validRole = roles.has(item.role) || (workspace && item.role == null)
  insist(nonempty(item.title) && validRole && states.has(item.state), filename + ': invalid title, role, or state')
  if (item.state === 'Published') insist(nonempty(item.url), filename + ': missing source URL')
  if (item.url != null) insist(nonempty(item.url) && URL.canParse(item.url) && new URL(item.url).protocol === 'https:', filename + ': expected an HTTPS source URL')
  if (item.original_title != null) insist(nonempty(item.original_title), filename + ': invalid original title')
  const { recognition } = item
  if (recognition != null) {
    insist(nonempty(recognition.award) && nonempty(recognition.event) && nonempty(recognition.team),
      filename + ': recognition needs an award, event and team')
  }
  if (item.published_at != null) {
    const date = new Date(item.published_at + 'T00:00:00Z')
    insist(typeof item.published_at === 'string' && Number.isFinite(+date) && date.toISOString().slice(0, 10) === item.published_at, filename + ': expected a date in YYYY-MM-DD format')
  }
  if (item.anchor != null) insist(isPoint(item.anchor), filename + ': invalid map position')
  if (item.label_offset != null) insist(Number.isFinite(item.label_offset), filename + ': invalid label offset')
  if (item.flat_label_offset != null) insist(isPoint(item.flat_label_offset), filename + ': invalid flat label offset')
  if (item.label_side) insist(['above', 'below'].includes(item.label_side), filename + ': invalid label side')
  if (item.wide_label != null) insist(typeof item.wide_label === 'boolean', filename + ': wide_label must be a boolean')
  const rawIdeas = item.ideas ?? []
  insist(Array.isArray(rawIdeas), filename + ': ideas must be a list')
  const keys = new Set()
  const ideas = rawIdeas.map(value => {
    const idea = typeof value === 'string' ? { title: value } : value
    insist(idea && nonempty(idea.title), filename + ': an idea needs a title')
    if (idea.focus != null) insist(nonempty(idea.focus), filename + ': invalid study material')
    const id = idea.id ?? idea.title
    insist(nonempty(id) && !keys.has(id), filename + ': give this idea a unique id')
    keys.add(id)
    return { id, title: idea.title, focus: idea.focus ?? '' }
  })
  const relations = item.connections ?? []
  insist(Array.isArray(relations), filename + ': connections must be a list')
  const connections = relations.map(link => {
    insist(link && typeof link === 'object' && (('from' in link) !== ('to' in link)), filename + ': specify one end of the connection (from or to)')
    return { from: link.from ?? id, to: link.to ?? id, kind: link.kind ?? 'sequence', reason: link.reason,
      ...(link.controls != null && { controls: link.controls }) }
  })
  const displayTitle = item.title.trim()
  return { id, title: displayTitle.replace(/\s+/g, ' '), displayTitle, workspace, originalTitle: item.original_title ?? '', date: item.published_at ?? '', connections,
    url: item.url ?? '', role: item.role, state: item.state, anchor: item.anchor, indexOrder: item.index_order,
    side: item.label_side ?? 'below', labelOffset: item.label_offset ?? 36, wideLabel: item.wide_label ?? workspace,
    ...(item.flat_label_offset && { flatLabelOffset: item.flat_label_offset }),
    ...(recognition && { recognition: { award: recognition.award, event: recognition.event, team: recognition.team } }),
    ideas, notes: readNotes(item.notes ?? [], filename), summary: source.slice(front[0].length).trim() }
}

function extendCuratedMap(works, connections) {
  const positions = new Map(works.filter(work => work.anchor).map(work => [work.id, work.anchor]))
  const known = [...positions.values()]
  const width = Math.max(mapWidth, ...known.map(([x]) => x + 300))
  const height = Math.max(mapHeight, ...known.map(([, y]) => y + 140))
  const lanes = [0.16, 0.46, 0.76].map(fraction => ({ x: Math.round(width * fraction), count: 0 }))
  const neighbors = new Map(works.map(work => [work.id, []]))
  for (const { from, to } of connections) {
    neighbors.get(from).push(to)
    neighbors.get(to).push(from)
  }
  for (const work of works) {
    if (work.anchor) continue
    const adjacent = neighbors.get(work.id).map(id => positions.get(id)).filter(Boolean)
    const center = adjacent.length ? adjacent.reduce((sum, point) => sum + point[0], 0) / adjacent.length : width / 2
    const lane = [...lanes].sort((a, b) => a.count - b.count || Math.abs(a.x - center) - Math.abs(b.x - center))[0]
    positions.set(work.id, [lane.x, height + 85 + lane.count * 245])
    lane.count++
  }
  return {
    width,
    height: height + Math.max(...lanes.map(lane => lane.count)) * 245,
    works: works.map(work => work.anchor ? work : { ...work, anchor: positions.get(work.id), side: 'below' }),
    connections
  }
}

export async function makeCatalog(records, globalConnections = []) {
  insist(Array.isArray(globalConnections), 'Connections must be a list')
  const connections = [...globalConnections]
  const works = records.map(({ connections: local = [], ...work }) => {
    connections.push(...local)
    return work
  })
  const ids = new Set(works.map(work => work.id))
  insist(ids.size === works.length, 'Duplicate work id')
  const edges = new Set()
  for (const link of connections) {
    insist(link && typeof link === 'object', 'A connection must specify both works')
    insist(ids.has(link.from) && ids.has(link.to) && link.from !== link.to, 'Invalid work connection: ' + link.from + ' / ' + link.to)
    insist(['sequence', 'revisited', 'topic'].includes(link.kind) && nonempty(link.reason), 'Missing connection type or reason')
    if (link.controls != null) insist(Array.isArray(link.controls) && link.controls.length === 2 && link.controls.every(isPoint), 'Invalid curve controls')
    const key = [link.from, link.to, link.kind].join('/')
    insist(!edges.has(key), 'Duplicate connection ' + key)
    edges.add(key)
  }
  if (!works.length || works.some(w => w.anchor)) return extendCuratedMap(works, connections)
  const { default: ELK } = await import('elkjs/lib/elk.bundled.js')
  const graph = await new ELK().layout({
    id: 'atlas', layoutOptions: { 'elk.algorithm': 'layered', 'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '50', 'elk.layered.spacing.nodeNodeBetweenLayers': '65' },
    children: works.map(w => ({ id: w.id, width: 270, height: 130 })),
    edges: connections.map((e, i) => ({ id: String(i), sources: [e.from], targets: [e.to] }))
  })
  const positions = new Map(graph.children.map(n => [n.id, [n.x + 52, n.y + 42]]))
  return { works: works.map(w => ({ ...w, anchor: positions.get(w.id), side: 'below' })),
    connections, width: graph.width + 100, height: graph.height + 100 }
}

export async function loadCatalog(base) {
  const dir = path.join(base, 'works')
  const names = (await readdir(dir)).filter(name => name.endsWith('.md')).sort()
  const works = await Promise.all(names.map(async name => readWork(await readFile(path.join(dir, name), 'utf8'), name)))
  const links = parse(await readFile(path.join(base, 'connections.yml'), 'utf8'))
  return makeCatalog(works, links)
}
