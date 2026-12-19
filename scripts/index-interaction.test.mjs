import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

async function frameChanges(canvas) {
  return canvas.evaluate(async element => {
    const first = element.toDataURL()
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 80))
      if (element.toDataURL() !== first) return true
    }
    return false
  })
}

async function openAtlas(t, options) {
  let browser
  try {
    browser = await chromium.launch({
      channel: 'chrome', headless: true,
      args: ['--no-proxy-server', '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
    })
  } catch (error) {
    if (/distribution 'chrome' is not found/i.test(error.message)) {
      t.skip('The interaction test uses an installed Chrome.')
      return
    }
    throw error
  }
  t.after(() => browser.close())
  const server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false }
  })
  t.after(() => server.close())
  await server.listen()
  const page = await browser.newPage(options)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  await page.route(/^https?:/, route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  return { page, origin, errors }
}

test('Index avatars respond to the whole row, keyboard focus and live motion preferences', async t => {
  const atlas = await openAtlas(t, { reducedMotion: 'no-preference' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  await page.goto(origin + '/?view=index')

  const row = page.locator('[data-index-work]').first()
  const bot = row.locator('canvas[data-bot-avatar]')
  const working = row.locator('canvas[data-bot-avatar][data-state="working"]')
  await row.locator('.index-title').hover()
  await working.waitFor()
  await page.locator('h1').hover()
  await row.locator('canvas[data-state="default"]').waitFor()
  await page.getByRole('button', { name: 'Index', exact: true }).focus()
  await page.keyboard.press('Tab')
  assert.equal(await row.evaluate(el => el === document.activeElement), true)
  await working.waitFor()
  await page.keyboard.press('Enter')
  await page.locator('#work-reader').waitFor()
  assert.equal(await row.getAttribute('aria-pressed'), 'true')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  assert.equal(await frameChanges(bot), false, 'a visible avatar rests when motion is reduced')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await frameChanges(bot), true, 'the same avatar resumes without reloading')
  assert.deepEqual(errors, [])
})

test('retired OTC links open the KODA overview and FX links clear the selection', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  for (const view of ['', 'view=index&']) {
    await page.goto(origin + '/?' + view + 'work=custody-otc&stage=design&record=template')
    await page.locator('#work-reader').waitFor()
    assert.equal(new URL(page.url()).search, '?' + view + 'work=koda')
    assert.equal(await page.locator('.project-notes strong').count(), 3)
    await page.goto(origin + '/?' + view + 'work=fx')
    await page.locator(view ? '[data-index-work=koda]' : '[data-work=koda]').waitFor()
    assert.equal(new URL(page.url()).search, view ? '?view=index' : '')
    assert.equal(await page.locator('#work-reader').count(), 0)
    await page.goBack()
    await page.locator('#work-reader').waitFor()
    assert.equal(new URL(page.url()).search, '?' + view + 'work=koda')
  }
  assert.deepEqual(errors, [])
})

test('parking notes follow the same reader from the map and index and preserve history', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const notes = page.locator('.project-notes')
  const heading = page.locator('#note-heading')
  await page.goto(origin + '/?surface=convex&work=shared-parking')
  const recognition = page.getByRole('region', { name: 'Recognition' })
  assert.equal(await recognition.locator('strong').innerText(), 'KISA President’s Award · 2nd place')
  assert.match(await recognition.innerText(), /University competition at 2026 BlockChain Grand Week/)
  assert.equal(await recognition.locator('p').last().innerText(), 'Team Hanaro · Inha University × Hana Financial TI')
  assert.equal(await page.locator('[data-work=shared-parking] .note-count').textContent(), '2 notes')
  assert.deepEqual(await notes.locator('strong').allTextContents(), ['Why Deposit Tokens?', 'Payment Flow Diagram'])
  await notes.getByText('Why Deposit Tokens?').click()
  assert.equal(await heading.textContent(), 'Why Deposit Tokens?')
  const sections = page.locator('.note-sections li')
  assert.deepEqual(await sections.locator('h3').allTextContents(), [
    '01 은행예금의 성격', '02 프로그래밍 기능과 스마트계약', '03 통합원장과 은행 간 통용'
  ])
  assert.equal(await page.locator('.note-text [lang=ko] p').count(), 4)
  assert.equal(await sections.locator('p').count(), 3)
  assert.equal(new URL(page.url()).searchParams.get('surface'), 'convex')
  assert.equal(await page.locator('figure img').count(), 0)
  await page.getByRole('link', { name: 'Payment Flow Diagram' }).click()
  assert.equal(new URL(page.url()).searchParams.get('note'), 'payment-flow')
  assert.equal(await sections.count(), 0)
  await page.reload()
  assert.equal(await heading.textContent(), 'Payment Flow Diagram')
  assert.equal(await page.locator('.note-text > :not(h2)').count(), 0)
  const image = page.locator('figure img')
  assert.equal(await image.getAttribute('lang'), 'ko')
  assert.match(await page.locator('figcaption [lang=ko]').innerText(), /최종 발표 18쪽/)
  assert.deepEqual(await image.evaluate(async img => {
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  }), [1920, 1080])
  assert.equal(await image.getAttribute('src'), await page.getByText('View full size').getAttribute('href'))
  await page.goBack()
  await page.getByRole('heading', { name: 'Why Deposit Tokens?' }).waitFor()
  await page.keyboard.press('Escape')
  await notes.waitFor()
  assert.equal(new URL(page.url()).searchParams.get('note'), null)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto(origin + '/?view=index&work=shared-parking')
  await recognition.waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await notes.getByText('Payment Flow Diagram').click()
  assert.equal(await heading.textContent(), 'Payment Flow Diagram')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.getByRole('link', { name: 'Back to Shared Parking Payments' }).click()
  await page.locator('[data-index-work=shared-parking][aria-pressed=true]').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(origin + '/?work=shared-parking&note=unknown')
  await notes.waitFor()
  await page.goto(origin + '/?work=infra&note=payment-flow')
  await page.locator('#work-reader .ideas').waitFor()
  assert.equal(await recognition.count(), 0)
  assert.equal(await page.locator('.project-notes, .project-note').count(), 0)
  assert.deepEqual(errors, [])
})

test('T-Layer links five Korean notes in order and keeps their English titles', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const titles = ['Problem', 'Concepts', 'Architecture', 'Contribution', 'Review']
  await page.goto(origin + '/?view=index&work=t-layer')
  assert.equal(await page.locator('[data-index-work=t-layer] .note-count').textContent(), '5 notes')
  assert.deepEqual(await page.locator('.project-notes strong').allTextContents(), titles)
  await page.locator('.project-notes').getByText('Problem').click()
  for (const [i, title] of titles.entries()) {
    assert.equal(await page.locator('#note-heading').textContent(), title)
    assert.equal(new URL(page.url()).searchParams.get('note'), title.toLowerCase())
    assert.match(await page.locator('.note-text [lang=ko]').innerText(), /[가-힣]/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const links = page.locator('.note-links a')
    if (i) assert.equal(await links.first().innerText(), titles[i - 1])
    assert.equal(await links.last().innerText(), titles[i + 1] ?? 'Back to T-Layer')
    await links.last().click()
  }
  await page.locator('[data-index-work=t-layer][aria-pressed=true]').waitFor()
  await page.getByRole('link', { name: 'View on GitHub' }).waitFor()
  await page.goto(origin + '/?work=t-layer&note=payment-flow')
  await page.locator('#work-reader').waitFor()
  assert.equal(await page.locator('[data-work=t-layer] .note-count').textContent(), '5 notes')
  assert.deepEqual(errors, [])
})

test('KODA keeps three title-only notes and the OTC question belongs with T-Layer', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const related = page.locator('.related button')
  await page.goto(origin + '/?work=t-layer')
  await related.filter({ hasText: 'KODA' }).click()
  await page.locator('[data-work="koda"][aria-pressed=true]').waitFor()
  assert.match(await page.locator('#work-reader h2').innerText(), /KODA/)
  assert.equal(await page.locator('[data-work=koda] .note-count').textContent(), '3 notes')
  assert.deepEqual(await page.locator('.edges [data-emphasis="active"]').evaluateAll(edges =>
    edges.map(e => [e.dataset.from, e.dataset.to]).sort()), [
      ['t-layer', 'koda']
    ])
  assert.deepEqual(await related.locator('strong').allTextContents(), ['T-Layer'])
  assert.equal(await related.locator('i[data-kind=topic]').count(), 1)

  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto(origin + '/?view=index&work=koda')
  await page.locator('[data-index-work="koda"][aria-pressed=true]').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const titles = ['Understanding Custody', 'Corporate Custody in Practice', 'Beyond Custody']
  assert.deepEqual(await page.locator('.project-notes strong').allTextContents(), titles)
  await page.locator('.project-notes a').first().click()
  for (const title of titles) {
    assert.equal(await page.locator('#note-heading').textContent(), title)
    assert.equal(await page.locator('.note-text').textContent(), title)
    assert.equal(await page.locator('.project-note figure').count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('.note-links a').last().click()
  }
  await page.locator('[data-index-work="koda"][aria-pressed=true]').waitFor()
  await related.filter({ hasText: 'T-Layer' }).click()
  await page.locator('[data-index-work="t-layer"][aria-pressed=true]').waitFor()
  await related.filter({ hasText: 'KODA' }).click()
  await page.locator('[data-index-work="koda"][aria-pressed=true]').waitFor()
  assert.deepEqual(errors, [])
})

test('the map and index distinguish project links from incidental mentions', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const groups = [
    ['finance-digital', 'digital-assets', 'korea-japan-stablecoins'],
    ['rwa-1', 'rwa-2'],
    ['subsidy', 'shared-parking', 'hangang', 'infra', 'canton-daml'],
    ['t-layer', 'koda'],
    ['x402']
  ]
  await page.goto(origin)
  await page.locator('[data-work=koda][data-label=true]').waitFor()
  const mapIds = await page.locator('[data-work]').evaluateAll(nodes => nodes.map(n => n.dataset.work))
  assert.ok(!mapIds.includes('custody-otc') && !mapIds.includes('fx'))
  const parking = page.locator('[data-work="shared-parking"]')
  await parking.click()
  const focused = await page.locator('.edges [data-emphasis="active"]').evaluateAll(paths =>
    paths.map(path => [path.dataset.from, path.dataset.to, path.dataset.kind]).sort())
  assert.deepEqual(focused, [['shared-parking', 'hangang', 'revisited'], ['subsidy', 'shared-parking', 'sequence']])
  await page.getByRole('button', { name: '전체 지도 보기' }).click()
  const edges = await page.locator('.edges path').evaluateAll(paths =>
    paths.map(p => [p.dataset.from, p.dataset.to, p.dataset.kind]).sort())
  const idsInScope = groups.flat()
  assert.deepEqual(edges.filter(([a, b]) => idsInScope.includes(a) && idsInScope.includes(b)), [
    ['digital-assets', 'korea-japan-stablecoins', 'topic'],
    ['finance-digital', 'digital-assets', 'sequence'],
    ['hangang', 'infra', 'sequence'],
    ['infra', 'canton-daml', 'topic'],
    ['rwa-1', 'rwa-2', 'sequence'],
    ['shared-parking', 'hangang', 'revisited'],
    ['subsidy', 'hangang', 'topic'],
    ['subsidy', 'shared-parking', 'sequence'],
    ['t-layer', 'koda', 'topic']
  ])
  await page.locator('[data-work=rwa-2]').click()
  assert.deepEqual(await page.locator('.related strong').allTextContents(), ['RWA I · One Market, Two Worlds'])
  await page.locator('[data-work=x402]').click()
  await page.locator('[data-work=x402][aria-pressed=true]').waitFor()
  assert.equal(await page.locator('.related').count(), 0)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto(origin + '/?view=index')
  await page.locator('[data-index-work=koda]').waitFor()
  const ids = await page.locator('[data-index-work]').evaluateAll(rows => rows.map(row => row.dataset.indexWork))
  assert.deepEqual(ids.filter(id => idsInScope.includes(id)), idsInScope)
  assert.deepEqual(ids.sort(), mapIds.sort())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
})

test('Canton links back to infrastructure and opens the Velog blog from both views', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const reader = page.locator('#work-reader')
  const checkCanton = async () => {
    assert.equal(await reader.locator('h2').textContent(), 'Canton · Daml')
    assert.equal(await reader.locator('.state').textContent(), 'Researching')
    assert.equal(await reader.locator('.reading p:not([hidden])').textContent(), 'I’m studying Daml 3 Foundations.')
    const link = reader.locator('h2 + a')
    assert.equal(await link.getAttribute('href'), 'https://velog.io/@sghtao/posts')
    assert.equal(await link.getAttribute('target'), '_blank')
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer')
    assert.match(await link.textContent(), /Development Blog · Velog/)
    assert.equal(await reader.locator('.reading a').count(), 1)
    assert.equal(await reader.locator('.project-notes, .recognition').count(), 0)
    assert.deepEqual(await reader.locator('.related strong').allTextContents(), ['Programmable Financial Infrastructure in Korea'])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.goto(origin)
  await page.locator('[data-work=canton-daml][data-label=true]').click()
  await checkCanton()
  await page.locator('.edges [data-from=infra][data-to=canton-daml][data-kind=topic][data-emphasis=active]').waitFor({ state: 'attached' })
  await reader.locator('.related button').click()
  await page.locator('[data-work=infra][aria-pressed=true]').waitFor()
  assert.equal(await reader.locator('[data-idea=cross-border-canton] .material').textContent(), 'Canton · Daml')
  await reader.getByRole('button', { name: /Canton · Daml/ }).click()
  await checkCanton()
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto(origin + '/?view=index')
  await page.locator('[data-index-work=canton-daml]').click()
  await checkCanton()
  await page.reload()
  await page.locator('[data-index-work=canton-daml][aria-pressed=true]').waitFor()
  await checkCanton()
  assert.deepEqual(errors, [])
})

test('titles clear other labels and markers across the map on desktop and mobile', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 901, height: 850 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin } = atlas
  await page.goto(origin)
  await page.locator('[data-work=digital-assets][data-label=true]').waitFor()
  for (const width of [901, 1440, 768, 541, 540, 480, 390, 320]) {
    await page.setViewportSize({ width, height: 850 })
    const overlaps = await page.locator('.work-node').evaluateAll(async nodes => {
      await document.fonts.ready
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      const boxes = nodes.map(node =>
        [...node.querySelectorAll('.work-mark, .node-copy')].map(el => el.getBoundingClientRect()))
      const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      return nodes.flatMap((node, i) => nodes.slice(i + 1)
        .filter((_, j) => boxes[i].some(a => boxes[i + j + 1].some(b => intersects(a, b))))
        .map(other => [node.dataset.work, other.dataset.work]))
    })
    assert.deepEqual(overlaps, [], 'map width ' + width)
  }
})

test('dragging a work moves its curved edge, while a click follows its relationship in either direction', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  await page.goto(origin + '/?surface=convex')
  const node = page.locator('[data-work="t-layer"][data-front=true]')
  const edge = page.locator('.edges [data-from="t-layer"][data-to="koda"]')
  await node.waitFor()
  const before = await edge.getAttribute('d')
  const box = await node.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 180, y - 55, { steps: 5 })
  await page.mouse.up()
  await page.waitForFunction(old => document.querySelector('.edges [data-from="t-layer"]').getAttribute('d') !== old, before)
  assert.equal(new URL(page.url()).searchParams.get('work'), null)
  assert.equal(await page.locator('#work-reader').count(), 0)
  const gap = await node.evaluate(button => {
    const edge = document.querySelector('.edges [data-from="t-layer"]')
    const point = edge.getPointAtLength(0).matrixTransform(edge.getScreenCTM())
    const dot = button.querySelector('.work-mark').getBoundingClientRect()
    return Math.hypot(point.x - dot.x - dot.width / 2, point.y - dot.y - dot.height / 2)
  })
  assert.ok(gap < 1, 'the projected connection starts at the visible marker')
  await page.getByRole('button', { name: 'View full map' }).click()
  await page.locator('[data-surface=unfolded]').waitFor()
  await node.click()
  assert.equal(await page.getByRole('link', { name: 'View on GitHub' }).getAttribute('href'), 'https://github.com/BuidlHack-2026-DarkPool-Lite/T-LAYER')
  await page.locator('.related button').click()
  await page.locator('[data-work="koda"][aria-pressed=true]').waitFor()
  await page.locator('.related button').filter({ hasText: 'T-Layer' }).click()
  await page.getByRole('link', { name: 'View on GitHub' }).waitFor()
  assert.deepEqual(errors, [])
})

test('the mobile map pans by touch and keyboard and opens the Korea–Japan research from its source', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  await page.goto(origin)
  const field = page.locator('[data-surface=flat]')
  const source = page.locator('[data-work="digital-assets"]')
  await page.locator('[data-work="digital-assets"][data-front=true]').waitFor()
  for (const id of ['finance-digital', 'digital-assets', 'korea-japan-stablecoins']) {
    const label = page.locator('[data-work="' + id + '"][data-label=true] .node-copy')
    const box = await label.boundingBox()
    assert.ok(box && box.x >= 0 && box.x + box.width <= 390, id + ' should be readable at home')
  }
  const getTransform = () => source.evaluate(b => b.style.transform)
  const moved = old => page.waitForFunction(before => document.querySelector('[data-work="digital-assets"]').style.transform !== before, old)
  const initial = await getTransform()
  const client = await page.context().newCDPSession(page)
  for (const [type, x] of [['touchStart', 210], ['touchMove', 165], ['touchMove', 110], ['touchEnd', 0]]) {
    await client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 305 }] : [] })
  }
  await moved(initial)
  assert.equal(await page.locator('#work-reader').count(), 0)
  await field.focus()
  const dragged = await getTransform()
  await page.keyboard.press('Home')
  await moved(dragged)
  const centered = await getTransform()
  await page.keyboard.press('ArrowRight')
  await moved(centered)
  await source.tap()
  await page.getByRole('button', { name: /Korea–Japan/ }).last().click()
  await page.waitForFunction(() => new URL(location.href).searchParams.get('work') === 'korea-japan-stablecoins')
  assert.equal(await page.locator('.reading h2').textContent(), '한일경제공동체와 스테이블코인')
  assert.deepEqual(await page.locator('.related strong').allTextContents(), ['What Is a Digital Asset?'])
  assert.equal(await page.locator('.related i[data-kind=topic]').count(), 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert.deepEqual(errors, [])
})

test('the Korea–Japan connection stays shallow and clears the deposit-token caption in both map views', async t => {
  const atlas = await openAtlas(t, { reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin } = atlas
  const subsidy = page.locator('[data-work="subsidy"]')
  const edge = page.locator('.edges [data-from="digital-assets"][data-to="korea-japan-stablecoins"]')
  async function checkRoute(flat) {
    const { bendRatio, crossesCaption } = await edge.evaluate(async path => {
      await document.fonts.ready
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      const caption = document.querySelector('[data-work="subsidy"] .node-copy').getBoundingClientRect()
      const matrix = path.getScreenCTM(), length = path.getTotalLength()
      const at = t => path.getPointAtLength(t * length).matrixTransform(matrix)
      const start = at(0), end = at(1), dx = end.x - start.x, dy = end.y - start.y
      const chord = Math.hypot(dx, dy)
      let maxDistance = 0, crossesCaption = false
      for (let i = 1; i < 100; i++) {
        const p = at(i / 100)
        maxDistance = Math.max(maxDistance, Math.abs(dx * (p.y - start.y) - dy * (p.x - start.x)) / chord)
        if (p.x >= caption.left && p.x <= caption.right && p.y >= caption.top && p.y <= caption.bottom) crossesCaption = true
      }
      return { bendRatio: maxDistance / chord, crossesCaption }
    })
    assert.ok(bendRatio < (flat ? .0001 : .06), 'the long connection follows the selected surface')
    assert.equal(crossesCaption, false, 'the line clears the intervening work’s caption')
  }
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 860 })
    for (const flat of [false, true]) {
      await page.goto(origin + (flat ? '/?surface=flat' : '/?surface=convex'))
      await subsidy.focus()
      await page.locator('[data-work="subsidy"][data-label="true"]').waitFor()
      await checkRoute(flat)
      await page.getByRole('button', { name: 'View full map' }).click()
      await checkRoute(flat)
    }
  }
})

test('the default map is flat and dragging translates distant works by the same distance', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin } = atlas
  await page.goto(origin)
  const field = page.locator('[data-surface=flat]')
  await field.locator('[data-work="digital-assets"][data-label=true]').waitFor()
  const transforms = () => field.locator('[data-work]').evaluateAll(nodes => nodes.map(el => {
    const m = new DOMMatrix(getComputedStyle(el).transform)
    return { flat: m.is2D && m.b === 0 && m.c === 0 && m.a === m.d, scale: m.a, x: m.e, y: m.f }
  }))
  const before = await transforms()
  const box = await field.boundingBox()
  await page.mouse.move(box.x + 100, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + 220, box.y + 145, { steps: 4 })
  await page.mouse.up()
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const after = await transforms()
  for (const [i, m] of after.entries()) {
    assert.ok(m.flat && m.scale === before[i].scale)
    assert.ok(Math.abs(m.x - before[i].x - 120) < .1 && Math.abs(m.y - before[i].y - 45) < .1)
  }
})

test('visible labels in the convex comparison keep their proportions at rest and during a drag', async t => {
  const atlas = await openAtlas(t, { reducedMotion: 'no-preference' })
  if (!atlas) return
  const { page, origin } = atlas
  const field = page.locator('[data-surface=convex]')
  const checkType = async () => {
    const labels = await field.evaluate(el => {
      const frame = el.getBoundingClientRect()
      return [...el.querySelectorAll('[data-front=true][data-label=true]')].flatMap(node => {
        const mark = node.querySelector('.work-mark').getBoundingClientRect()
        const x = (mark.left + mark.right) / 2, y = (mark.top + mark.bottom) / 2
        if (x < frame.left || x > frame.right || y < frame.top || y > frame.bottom) return []
        const transform = new DOMMatrix(getComputedStyle(node).transform)
        const point = (u, v) => {
          const p = transform.transformPoint(new DOMPoint(u, v))
          return [p.x / p.w, p.y / p.w]
        }
        const [cx, cy] = point(0, 0), [rx, ry] = point(20, 0), [bx, by] = point(0, 20)
        return [{ work: node.dataset.work, ratio: Math.hypot(rx - cx, ry - cy) / Math.hypot(bx - cx, by - cy),
          baseline: Math.atan2(ry - cy, rx - cx) * 180 / Math.PI }]
      })
    })
    assert.ok(labels.length > 0)
    for (const { work, ratio, baseline } of labels) {
      assert.ok(ratio > .94 && ratio < 1.06, work + ' is squeezed or stretched')
      assert.ok(Math.abs(baseline) < 2, work + ' is leaning sideways')
    }
  }
  for (const viewport of [{ width: 1440, height: 940 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    await page.goto(origin + '/?surface=convex')
    await page.locator('[data-work="digital-assets"][data-label=true]').waitFor()
    await checkType()
    const box = await field.boundingBox()
    const x = box.x + box.width * .38, y = box.y + box.height * .51
    await page.mouse.move(x, y)
    await page.mouse.down()
    for (const distance of [.12, .25]) {
      await page.mouse.move(x + distance * box.width, y - 12, { steps: 4 })
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await checkType()
    }
    await page.mouse.up()
  }
})
