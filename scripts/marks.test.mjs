import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Render the same React components as the site without opening a browser.
process.env.NODE_ENV = 'production'
const { createElement } = await import('react')
const { renderToStaticMarkup } = await import('react-dom/server')
let server, Mark, Byline

before(async () => {
  server = await createServer({
    configFile: false, appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true }
  })
  const marks = await server.ssrLoadModule('/src/Marks.tsx')
  Mark = marks.Mark
  Byline = marks.Byline
})
after(() => server?.close())

const work = { id: 'sample', role: 'Researcher', state: 'Thinking', ideas: [], notes: [] }
const render = (component, props) => renderToStaticMarkup(createElement(component, props))

test('unfinished works render their Thinking Orbs canvas, completed and published works a dot', () => {
  for (const [state, label] of Object.entries({
    Thinking: 'Thinking…', Researching: 'Searching…', Writing: 'Composing…',
    Designing: 'Connecting…', Building: 'Working…'
  })) {
    const output = render(Mark, { work: { ...work, state } })
    assert.match(output, /<canvas\b/)
    assert.ok(output.includes('aria-label="' + label + '"'), state)
    assert.doesNotMatch(output, /<img\b/)
  }
  for (const state of ['Completed', 'Published']) {
    const marker = render(Mark, { work: { ...work, state } })
    assert.match(marker, /class="work-dot"/)
    assert.doesNotMatch(marker, /<canvas\b|<img\b/)
  }
})

test('each role keeps its Bot Avatars character in the map, index and reader', () => {
  for (const [role, shape] of [['Researcher', 'flower'], ['Solutions Architect', 'mech']]) {
    for (const props of [{ count: true }, { engaged: true }, { roleDisclosure: { open: true, toggle() {} } }]) {
      const output = render(Byline, { work: { ...work, role }, ...props })
      assert.match(output, /<canvas\b/)
      assert.ok(output.includes('data-bot-avatar="' + shape + '"'))
      assert.ok(output.includes(role))
      assert.ok(output.includes('data-state="' + (props.engaged || props.roleDisclosure ? 'working' : 'default') + '"'))
      assert.doesNotMatch(output, /<img\b/)
    }
  }
})
