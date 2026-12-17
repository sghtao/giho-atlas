import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { loadCatalog, makeCatalog, readWork } from './catalog.mjs'

const base = fileURLToPath(new URL('../content/', import.meta.url))

test('a title-only idea stays inside its work and does not move or add map nodes', async () => {
  const previous = await loadCatalog(base)
  const project = previous.works.find(w => w.id === 'infra')
  const source = await readFile(new URL('../content/works/infra.md', import.meta.url), 'utf8')
  const withIdea = readWork(source.replace(/\r?\n---\r?\n\r?\n/, '\n  - Test idea\n---\n\n'), 'infra.md')
  const next = await makeCatalog(previous.works.map(w => w.id === 'infra' ? withIdea : w), previous.connections)
  assert.deepEqual(next.works.map(w => [w.id, w.anchor]), previous.works.map(w => [w.id, w.anchor]))
  assert.deepEqual(next.connections, previous.connections)
  assert.equal(withIdea.ideas.length, project.ideas.length + 1)
  assert.equal(withIdea.ideas.at(-1).focus, '')
})

test('one new Markdown file adds a work and its relationship without moving the curated map', async t => {
  const current = await loadCatalog(base)
  const copy = await mkdtemp(path.join(os.tmpdir(), 'atlas-catalog-'))
  t.after(() => rm(copy, { recursive: true, force: true }))
  await cp(base, copy, { recursive: true })
  await writeFile(path.join(copy, 'works', 'new-work.md'), [
    '---', 'title: New work', 'state: Thinking', 'role: Researcher', 'connections:',
    '  - from: hangang', '    reason: Next question.', '---', ''
  ].join('\n'))
  const next = await loadCatalog(copy)
  assert.equal(next.works.length, current.works.length + 1)
  for (const work of current.works) assert.deepEqual(next.works.find(w => w.id === work.id), work)
  const added = next.works.find(w => w.id === 'new-work')
  assert.ok(added.anchor[1] > current.height && added.anchor[1] < next.height)
  assert.deepEqual(next.connections.filter(link => link.to !== added.id), current.connections)
  assert.deepEqual(next.connections.filter(link => link.to === added.id), [
    { from: 'hangang', to: added.id, kind: 'sequence', reason: 'Next question.' }
  ])
})

test('unfinished ideas can omit a source while a published work must point to a source', () => {
  const minimal = '---\ntitle: A note\nrole: Researcher\nstate: Published\n'
  assert.throws(() => readWork(minimal + '---\n', 'note.md'), /note.md: missing source URL/)
  assert.throws(() => readWork(minimal + 'url: https://example.org\npublished_at: 2026-02-31\n---\n', 'note.md'), /date/)
  assert.throws(() => readWork(minimal + 'url: broken\n---\n', 'note.md'), /HTTPS/)
})

test('a completed design can receive its portfolio link later', () => {
  const front = '---\ntitle: A design\nrole: Solutions Architect\nstate: Completed\n'
  const parse = (metadata = '') => readWork(front + metadata + '---\n', 'design.md')
  assert.equal(parse().url, '')
  assert.equal(parse('url: https://example.org/portfolio\n').url, 'https://example.org/portfolio')
})

test('recognition is optional and needs the award, event and team together', () => {
  const parse = extra => readWork('---\ntitle: Project\nrole: Solutions Architect\nstate: Completed\n' + extra + '---\n', 'project.md')
  assert.equal(parse('').recognition, undefined)
  assert.throws(() => parse('recognition: { award: First place }\n'), /recognition needs/)
  assert.deepEqual(parse('recognition: { award: Prize, event: Competition, team: Team }\n').recognition,
    { award: 'Prize', event: 'Competition', team: 'Team' })
})

test('connections must point to independent works', async () => {
  const current = await loadCatalog(base)
  const nestedId = current.works.find(w => w.id === 'infra').ideas[0].id
  await assert.rejects(makeCatalog(current.works, [{ from: 'infra', to: nestedId, kind: 'sequence', reason: 'Invalid.' }]), /Invalid work connection/)
})

test('project notes require distinct local links and content unless marked title-only', () => {
  const minimal = '---\ntitle: Project\nrole: Solutions Architect\nstate: Completed\nnotes:\n'
  const header = '  - id: invoice\n    title: One invoice\n    category: Design\n'
  const note = header + '    paragraphs: [Two payments]\n'
  const parse = notes => readWork(minimal + notes + '---\n', 'project.md')
  const diagram = header + '    figure: { src: images/test.png, alt: Two payments, caption: Invoice }\n'
  assert.deepEqual(parse(diagram).notes[0].paragraphs, [])
  assert.throws(() => parse(header), /missing note text or figure/)
  const titleOnly = '    title_only: true\n'
  assert.deepEqual(parse(header + titleOnly).notes[0].paragraphs, [])
  assert.throws(() => parse(header + '    title_only: "true"\n'), /missing note text or figure/)
  assert.throws(() => parse(note + titleOnly), /remove title_only/)
  assert.throws(() => parse(diagram + titleOnly), /remove title_only/)
  assert.throws(() => parse(diagram + '    paragraphs: [""]\n'), /missing note text/)
  assert.equal(parse(note).notes[0].id, 'invoice')
  assert.equal(parse(note).notes[0].lang, 'en')
  assert.throws(() => parse(note + '    lang: invalid\n'), /invalid note language/)
  assert.throws(() => parse(note + note), /unique slug/)
  assert.throws(() => parse(note.replace('[Two payments]', '[]')), /missing note text/)
  assert.throws(() => parse(note + '    sections: [{ heading: Funding }]\n'), /heading and text/)
  const section = { heading: 'Funding', text: 'Two sources' }
  assert.deepEqual(parse(note + '    sections: [{ heading: Funding, text: Two sources }]\n').notes[0].sections, [section])
  assert.throws(() => parse(note + '    figure: { src: images/test.png }\n'), /invalid note figure/)
})
