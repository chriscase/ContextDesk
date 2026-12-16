// Exercise the actual Expo web export offline. All responses come from dist or
// the one explicit test health reply. No server or live host is required.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.WEB_DIST ?? 'dist')
const origin = 'http://localhost'
const brand = (await readFile('../branding.toml', 'utf8')).match(/^name\s*=\s*"([^"]+)"/m)[1]
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
const shots = process.env.SCREENSHOTS
const errors = []
let allowHealth = false
let requests = 0

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (allowHealth && url.href === 'https://host.example/health') {
      requests++
      assert.equal(request.method(), 'GET')
      assert.equal(request.headers().authorization, undefined)
      assert.equal(request.headers().cookie, undefined)
      return route.fulfill({
        json: { ok: true, protocol: 'cd.v1', product: brand },
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    }
    const file = resolve(
      root,
      '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
    )
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) {
      errors.push('Unexpected request ' + request.url())
      return route.abort()
    }
    return route.fulfill({ path: file })
  })

  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
  const click = async (name) => button(name).click()
  const tab = async (name) => page.getByRole('tab', { name, exact: true }).click()
  const see = async (text) =>
    page
      .getByText(text, { exact: typeof text === 'string' })
      .first()
      .waitFor()
  const absent = async (text) => assert.doesNotMatch(await page.locator('body').innerText(), text)
  const capture = async (name) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.ok(overflow <= 1, name + ' overflowed by ' + overflow)
    if (shots) {
      await mkdir(shots, { recursive: true })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: resolve(shots, name + '.png') })
    }
  }
  const start = async (mode) => {
    await page.goto(origin)
    await button(mode).waitFor()
    assert.equal(await button('Explore demo').isDisabled(), true)
    if (mode === 'Both services') await capture('01-services')
    await click(mode)
    await click('Explore demo')
    await see('Hi, Chris.')
  }

  await start('Both services')
  await capture('02-home')
  await click('Morning brief')
  await see(/The payments pool filled/)
  await click('Close')
  await tab('Ask')
  await click(/How do I get access/)
  await see('Sources')
  await capture('03-answer')
  await click(/1 · Software access/)
  await see(/Confluence · IT/)
  await capture('04-source')
  await click('Close')
  await tab('Agents')
  await click(/Atlas · #184/)
  await see('2 of 4 steps complete')
  await capture('05-run')
  await click('Back')
  await tab('Inbox')
  await click('Agents')
  await absent(/GitHub Copilot/)
  await click('Answers')
  await absent(/Atlas/)
  await click(/Checkout latency/)
  await see(/The payments pool filled/)
  await capture('11-incident')
  await click(/2 · API gateway/)
  await see(/14:32:02.481/)
  await click('Close')
  await tab('Spaces')
  await click('Personal')
  await see('travel-laptop')
  await capture('06-spaces')
  for (const name of ['Home', 'Agents', 'Inbox', 'Ask']) {
    await tab(name)
    await absent(/Atlas|Checkout|Copilot|Vega|work-01|studio-01/)
  }
  await click(/When should I leave/)
  await see(/7:55 AM/)
  // A private capture is independent of the optional host compatibility probe.
  await tab('Home')
  await click('Capture')
  await see('Personal · Only you')
  const draft = page.getByRole('textbox', { name: 'Note text' })
  await draft.fill('  ')
  assert.equal(await button('Review draft').isDisabled(), true)
  await click('Link')
  assert.match(await draft.inputValue(), /^https:/)
  await click('Photo')
  assert.match(await draft.inputValue(), /Packing list/)
  await draft.fill('Discarded photo sample')
  await click('Review draft')
  await button('Discard draft').last().click()
  await tab('Inbox')
  await absent(/Discarded photo sample|Session notes/)
  await tab('Home')
  await click('Capture')
  await click('Voice')
  await see(/Sample transcript/)
  await capture('12-capture')
  await draft.fill('Private draft only')
  await click('Review draft')
  await see('Review note')
  await click('Edit note')
  const privateNote = 'Remember the blue envelope at the station.'
  await draft.fill(privateNote)
  await click('Review draft')
  await see(privateNote)
  await capture('13-review')
  await click('Confirm save')
  await see('Note saved for this session')
  await click('View in Inbox')
  assert.doesNotMatch(
    await page.evaluate(() => JSON.stringify([location.href, localStorage, sessionStorage])),
    /blue envelope|Private draft only/,
  )
  assert.equal(await button(/blue envelope/).count(), 1)
  await absent(/Private draft only|Discarded photo sample/)
  await click(/blue envelope/)
  await see('Private note')
  await click('Close')
  await click('Agents')
  await absent(/blue envelope|Session notes/)
  await tab('Ask')
  const search = page.getByRole('textbox', { name: 'Question' })
  await search.fill('BLUE ENVELOPE')
  await click('Find answer')
  await click(/blue envelope/)
  await see('Voice sample · Text only')
  await click('Close')
  await tab('Spaces')
  await click('Engineering')
  await tab('Inbox')
  await absent(/blue envelope|Session notes/)
  await tab('Ask')
  await search.fill('envelope')
  await click('Find answer')
  await see(/No saved answer/)
  await tab('Spaces')
  await click('Personal')
  await click('Change services')
  await click('GrokPtah')
  await click('Apply selection')
  await absent(/Capture/)
  await tab('Inbox')
  await absent(/Session notes|blue envelope/)
  await tab('Spaces')
  await click('Change services')
  await click('Both services')
  await click('Apply selection')
  await tab('Inbox')
  await see(privateNote)
  await tab('Ask')
  await click(/When should I leave/)
  await see(/7:55 AM/)
  assert.equal(requests, 0)
  await click('Use light theme')
  await capture('07-personal')
  await tab('Spaces')
  await click('Check a host')
  const originField = page.getByRole('textbox', { name: 'HTTPS server origin' })
  await originField.fill('http://host.example')
  assert.equal(await button('Check compatibility').isDisabled(), true)
  await originField.fill('https://host.example')
  assert.equal(requests, 0)
  allowHealth = true
  await click('Check compatibility')
  await see(/reported cd.v1/)
  allowHealth = false
  assert.equal(requests, 1)
  await tab('Home')
  await absent(/host.example/)
  await page.setViewportSize({ width: 320, height: 640 })
  await start('GrokPtah')
  await capture('08-agent-only')
  await absent(/GitHub|Checkout latency|work-01/)
  await tab('Ask')
  await see(/Add .* to explore saved answers/)
  await click('Change services')
  await click(brand)
  await click('Apply selection')
  await see('Hi, Chris.')
  await absent(/Atlas|Vega|GrokPtah|studio-01/)
  await click('Capture')
  await see('Engineering · Only you')
  await draft.fill('a'.repeat(505))
  assert.equal((await draft.inputValue()).length, 500)
  await draft.fill('A private work reminder')
  await click('Review draft')
  await capture('14-small-review')
  await click('Confirm save')
  await click('View in Inbox')
  await see('A private work reminder')
  await tab('Agents')
  await see(/Add GrokPtah/)
  await tab('Home')
  const input = page.getByRole('textbox', { name: 'Question' })
  await input.fill('Unrelated search')
  await click('Find answer')
  await see(/No saved answer/)
  await input.fill('When did checkout time out?')
  await click('Find answer')
  await see(/INC-248 · Snapshot/)
  await capture('09-small-incident')
  await page.setViewportSize({ width: 430, height: 930 })
  await tab('Home')
  await capture('10-desk-only')
  await tab('Spaces')
  await click('Personal')
  await tab('Inbox')
  await absent(/Session notes|blue envelope/)
  assert.equal(requests, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Passed offline navigation, citations, private capture, host check, scope isolation and 320/390/430 px layouts.',
  )
} finally {
  await browser.close()
}
