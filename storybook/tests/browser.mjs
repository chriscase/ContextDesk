import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'

export async function openBook() {
  const executablePath =
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({ executablePath })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    offline: true,
  })
  const errors = []
  // Serve just the generated file from memory, with every external request offline.
  const url = 'http://localhost/'
  const body = await readFile('dist/index.html', 'utf8')
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body }))
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    if (request.url() !== url && /^https?:\/\//.test(request.url()))
      errors.push('Unexpected network request ' + request.url())
  })
  const navigate = async (key) => {
    await page.goto(url + '#' + key)
    await page.locator('[data-page="' + key + '"]').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  try {
    await navigate('catalog')
    const keys = await page.locator('[data-story]').evaluateAll((cards) => cards.map((c) => c.dataset.story))
    return { browser, page, keys, navigate, errors }
  } catch (error) {
    await browser.close()
    throw error
  }
}
