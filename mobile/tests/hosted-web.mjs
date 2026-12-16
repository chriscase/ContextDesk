// In-memory browser adapter only. web/ owns the real gateway integration test.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.WEB_DIST ?? 'dist')
const html = await readFile(resolve(root, 'index.html'), 'utf8')
const marked = html.replace('<head>', '<head><meta name="contextdesk-companion" content="search-v1">')
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
const host = 'https://operator.example'
const session = {
  upstream: 'https://index.example',
  version: 'test-1',
  expiresAt: Date.now() + 1800000,
  workspaces: [
    { workspace_id: 'Service  desk', role: 'member' },
    { workspace_id: 'Runbooks', role: 'admin' },
  ],
}
const hit = {
  path: 'Service guide.md',
  source: 1,
  start_line: 42,
  end_line: 47,
  score: 0.848,
  excerpt: 'Open the service catalog, choose a team, and contact the team owner to request access.',
}
const requests = [],
  errors = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined })
    window.observed = []
    window.addEventListener('cd-session', (event) => window.observed.push(event.detail))
  })
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.isNavigationRequest())
      return route.fulfill({
        contentType: 'text/html',
        body: url.searchParams.has('plain') ? html : marked,
      })
    if (url.pathname.startsWith('/api/')) {
      requests.push(url.href)
      if (url.origin !== host || url.search || request.headers().authorization) {
        errors.push('Unexpected API request')
        return route.abort()
      }
      if (url.pathname === '/api/session') {
        if (request.method() === 'GET' && request.headers()['x-workspace-session'] !== session.version)
          return route.fulfill({ status: 401 })
        return route.fulfill({ json: session })
      }
      if (url.pathname === '/api/logout') return route.fulfill({ status: 204 })
      if (url.pathname === '/api/search') {
        const { workspace_id, compare } = request.postDataJSON()
        return route.fulfill({
          json: {
            hits: [
              { ...hit, workspace_id },
              ...(compare
                ? [
                    {
                      ...hit,
                      workspace_id: compare,
                      start_line: 2,
                      end_line: 2,
                      path: 'New starter checklist.md',
                      excerpt: 'Find the service owner before requesting a new seat.',
                    },
                  ]
                : []),
            ],
          },
        })
      }
    }
    const file = resolve(root, '.' + decodeURIComponent(url.pathname))
    if (url.origin !== new URL(page.url()).origin || !file.startsWith(root + sep) || !existsSync(file)) {
      errors.push('Unexpected request ' + url.href)
      return route.abort()
    }
    return route.fulfill({ path: file })
  })
  const shot = async (name) => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width)
    if (process.env.SCREENSHOTS) {
      await mkdir(process.env.SCREENSHOTS, { recursive: true })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: resolve(process.env.SCREENSHOTS, 'hosted-' + name + '.png') })
    }
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const restorePage = async () => {
    const cleared = await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
      const clear = !document.querySelector('#workspace,#code')
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      return clear
    })
    assert.ok(cleared)
  }
  for (const route of [host + '/', host + '/companion/?plain', 'http://operator.example/companion/']) {
    await page.goto(route)
    await button('Explore demo').waitFor()
    assert.deepEqual(requests, [])
  }
  await page.goto(host + '/companion/')
  const code = page.getByLabel('One-time code')
  await code.waitFor()
  assert.deepEqual(requests, [host + '/api/session'])
  assert.doesNotMatch(await page.locator('body').innerText(), /GrokPtah|Offline demo|Personal|Engineering/)
  await shot('login')
  await code.fill('clear-on-page-exit')
  await restorePage()
  await code.waitFor()
  assert.equal(await code.inputValue(), '')
  await code.fill('partially-entered-code')
  await page.evaluate(() => window.dispatchEvent(new Event('cd-revoke')))
  await button('Check session again').waitFor()
  assert.equal(await code.inputValue(), '')
  assert.deepEqual(requests, [host + '/api/session'])
  const login = async () => {
    await code.fill('z'.repeat(24))
    await button('Sign in').click()
    await page.getByLabel('Workspace', { exact: true }).waitFor()
    assert.equal(await page.evaluate(() => window.observed.at(-1)), session.version)
  }
  await login()
  assert.equal(await page.inputValue('#space'), 'Service  desk')
  await shot('empty')
  await page.getByLabel('Compare with').selectOption('Runbooks')
  const input = page.getByLabel('Search knowledge')
  await input.fill('service owner')
  await input.press('Enter')
  await page.getByText(hit.excerpt).waitFor()
  await shot('compare')
  await button('Sources').click()
  assert.equal(await page.locator('details[open]').count(), 0)
  await page.locator('summary').first().click()
  await page.getByText(hit.excerpt).waitFor()
  await button('Use light theme').click()
  await page.setViewportSize({ width: 320, height: 720 })
  await shot('small')
  await page.getByLabel('Workspace', { exact: true }).selectOption('Runbooks')
  assert.equal(await input.inputValue(), '')
  assert.equal(await page.locator('#results li').count(), 0)
  await input.fill('sensitive')
  await button('Search').click()
  await page.getByText(hit.excerpt).waitFor()
  const before = requests.length
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  assert.equal(await input.inputValue(), 'sensitive')
  assert.equal(requests.length, before)
  await restorePage()
  await input.waitFor()
  assert.equal(await input.inputValue(), '')
  assert.equal(await page.locator('#results li').count(), 0)
  assert.deepEqual(requests.slice(before), [host + '/api/session'])
  await input.fill('new query')
  await button('Search').click()
  await page.getByText(hit.excerpt).waitFor()
  await page.evaluate(() => window.dispatchEvent(new Event('cd-revoke')))
  await code.waitFor()
  assert.equal(await code.inputValue(), '')
  assert.equal(await page.evaluate(() => window.observed.at(-1)), null)
  assert.equal(await page.locator('#workspace').count(), 0)
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
  await login()
  await button('Sign out').click()
  await page.getByText('Signed out.').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Passed opt-in web boundary, credential reset, comparison, source expansion, revocation and logout.',
  )
} finally {
  await browser.close()
}
