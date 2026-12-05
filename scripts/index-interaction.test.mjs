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

test('Index avatars respond to the whole row, keyboard focus and live motion preferences', async t => {
  let browser
  try {
    browser = await chromium.launch({
      channel: 'chrome', headless: true,
      args: ['--no-proxy-server', '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
    })
  } catch (error) {
    if (/distribution 'chrome' is not found/i.test(error.message)) {
      return t.skip('The interaction test uses an installed Chrome.')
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
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  await page.route(/^https?:/, route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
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
