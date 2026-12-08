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

test('the project opens from both views and preserves the selected stage on reload and back', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin, errors } = atlas
  const title = 'From Custody to OTC Brokerage for Corporate Clients'
  const currentHeading = () => page.locator('#workspace-heading').innerText()
  await page.goto(origin)
  const parking = page.locator('[data-work="shared-parking"]')
  await parking.click()
  const focused = await page.locator('.edges [data-emphasis="active"]').evaluateAll(paths =>
    paths.map(path => [path.dataset.from, path.dataset.to, path.dataset.kind]).sort())
  assert.deepEqual(focused, [['shared-parking', 'hangang', 'revisited'], ['subsidy', 'shared-parking', 'sequence']])
  await page.getByRole('button', { name: '전체 지도 보기' }).click()
  const project = page.locator('[data-work="custody-otc"]')
  assert.equal(await project.locator('.work-mark canvas').count(), 1)
  assert.equal(await project.locator('canvas[data-bot-avatar="mech"]').count(), 1)
  await project.click()
  assert.equal((await currentHeading()).replace(/\s+/g, ' '), title)
  await page.getByRole('link', { name: '리서치', exact: true }).click()
  await page.getByText('아직 등록된 기록이 없습니다.').waitFor()
  for (const [slug, label] of [['research', '리서치'], ['design', '설계'], ['implementation', '구현']]) {
    if (slug !== 'research') await page.getByRole('link', { name: label, exact: true }).click()
    assert.equal(await currentHeading(), label)
    const template = page.getByRole('link', { name: '기록 서식 보기' })
    assert.equal(new URL(await template.getAttribute('href')).searchParams.get('stage'), slug)
    await template.click()
    assert.equal(new URL(page.url()).searchParams.get('record'), 'template')
    await page.reload()
    assert.equal(await currentHeading(), '기록 제목')
    assert.deepEqual(await page.locator('.record-columns h3').allTextContents(), ['본문', '자료·산출물', '연결된 기록'])
    await page.getByRole('link', { name: '기록 목록' }).click()
    assert.equal(await currentHeading(), label)
  }
  await page.getByRole('link', { name: '지도', exact: true }).click()
  await project.waitFor()
  assert.equal(await project.evaluate(node => node === document.activeElement), true)
  await page.getByRole('button', { name: 'Index', exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  const row = page.locator('[data-index-work="custody-otc"]')
  assert.equal(await row.locator('.index-title').textContent(), title)
  assert.equal(await row.locator('canvas[data-bot-avatar="mech"]').count(), 1)
  await row.click()
  await page.getByRole('link', { name: '설계', exact: true }).click()
  await page.goBack()
  await page.getByRole('link', { name: '인덱스' }).click()
  assert.equal(await row.evaluate(node => node === document.activeElement), true)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.goto(origin + '/?work=custody-otc&stage=invalid&record=template')
  assert.equal((await currentHeading()).replace(/\s+/g, ' '), title)
  assert.deepEqual(errors, [])
})

test('the Korea–Japan research node clears the other labels and markers on a compact desktop', async t => {
  const atlas = await openAtlas(t, { viewport: { width: 901, height: 850 }, reducedMotion: 'reduce' })
  if (!atlas) return
  const { page, origin } = atlas
  await page.goto(origin)
  const topic = page.locator('[data-work="korea-japan-stablecoins"]')
  const overlaps = await topic.evaluate(async work => {
    await document.fonts.ready
    const boxes = node => [...node.querySelectorAll('.work-mark, .node-copy')].map(el => el.getBoundingClientRect())
    const topicBoxes = boxes(work)
    const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    return [...work.parentElement.querySelectorAll('.work-node')]
      .filter(other => other !== work && boxes(other).some(b => topicBoxes.some(a => intersects(a, b))))
      .map(other => other.dataset.work)
  })
  assert.deepEqual(overlaps, [])
})
