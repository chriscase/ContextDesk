import assert from 'node:assert/strict'
import { openBook } from './browser.mjs'

const { browser, page, keys, navigate, errors } = await openBook()
const button = (name, root = page) => root.getByRole('button', { name, exact: true })
const onScreen = (key) => page.locator(`[data-page="${key}"]`).waitFor()

async function checkLayouts() {
  assert.ok(keys.includes('home'), 'No home screen in the catalog')
  assert.equal(new Set(keys).size, keys.length, 'Duplicate story in catalog')
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 })
    for (const key of ['catalog', ...keys]) {
      await navigate(key)
      // Inspect page boundaries. The console and other work surfaces may scroll internally.
      const overflow = await page.evaluate(() => {
        const containers = document.querySelectorAll(
          'html, body, [data-page], .sb-catalog, .cd-main, .cd-main > *, .mp-page',
        )
        return [...containers]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className || el.tagName, el.clientWidth, el.scrollWidth])
      })
      assert.deepEqual(overflow, [], `Horizontal overflow on #${key} at ${width}px`)
    }
  }
  console.log(`Checked the catalog and ${keys.length} stories at 390px and 1366px.`)
}

async function checkMemory() {
  await navigate('ask')
  await button('Show citation 2').click()
  await page.getByText('Engineering / Getting started', { exact: true }).waitFor()
  await button('Save to memory').click()
  const draft = page.getByLabel('Memory content')
  assert.match(await draft.inputValue(), /Copilot/)
  const edited = 'Request a Copilot seat in Engineering Tools. Sign in with SSO.'
  await draft.fill(edited)
  await button('Add to review').click()
  await onScreen('memory')
  await page.getByText('Awaiting review', { exact: true }).waitFor()
  assert.equal(await button('Recall in chat').count(), 0, 'Draft is already recallable')
  await button('Accept memory').click()
  await button('Recall in chat').click()
  await onScreen('ask')
  assert.equal(await page.locator('.cd-excerpt blockquote').innerText(), edited)
  console.log('Verified citation, edited draft, acceptance and recall.')
}

async function checkIncident() {
  await navigate('console')
  await button('JSON').click()
  const { data } = JSON.parse(await page.locator('.cd-main pre').textContent())
  const event = data.evidence[0].event_citation_ids[0]
  assert.equal(event, 'log_event:16954')
  await button('Text').click()
  await button(event).click()
  await onScreen('logs')
  const dialog = page.getByRole('dialog')
  assert.match(await dialog.innerText(), /14:32:02\.104 UTC/)
  await button('Isolate trace', dialog).click()
  const filter = page.getByLabel('Filter sample events')
  assert.equal(await filter.inputValue(), '8fa21d')
  await button('Ask about logs').click()
  await onScreen('ask')
  await page.getByText('377 ms before', { exact: true }).waitFor()
  await button('Compare both logs').click()
  await button('Trace 8fa21d').click()
  await button('Merged').click()
  await page.getByLabel('Log level').selectOption('ERROR')
  const entries = page.locator('.inc-entry')
  assert.equal(await entries.count(), 2)
  assert.match(await entries.first().innerText(), /Pool exhausted/)
  assert.match(await entries.last().innerText(), /504/)
  await button('War Room', page.locator('.cd-main')).click()
  await button('Compare findings').click()
  await button('Record decision').click()
  await button('Preview GrokPtah handoff').click()
  await onScreen('build')
  console.log('Verified console evidence, log correlation, analysis and handoff.')
}

async function checkApproval() {
  await button('Review request').click()
  await button('View on mobile').click()
  await onScreen('approval')
  await button('Device status').click()
  await button('Go offline').click()
  assert.ok(await button('Allow once').isDisabled(), 'Offline phone can approve a run')
  await button('Device status').click()
  await button('Reconnect').click()
  await button('Allow once').click()
  assert.match(await page.getByRole('dialog').innerText(), /npm test -- checkout/)
  await button('Confirm approval').click()
  await button('Desktop receipt').click()
  await onScreen('run')
  assert.match(await page.getByRole('status').innerText(), /approved the request for run #184/)
  await button('Reset demo').click()
  await button('Deny').click()
  assert.match(await page.getByRole('status').innerText(), /No command ran/)
  console.log('Verified offline guard, mobile confirmation, desktop receipt and denial.')
}

async function checkCatalog() {
  await navigate('catalog')
  assert.equal(
    await page.locator('[data-story] img').count(),
    keys.length,
    'Run npm run previews for missing thumbnails',
  )
  await page.getByLabel('Find a screen').fill('evidence map')
  await page.locator('[data-story="map"]').click()
  await onScreen('map')
  await button('Shared trace').click()
  await page.getByText(/2 records hidden/).waitFor()
  await button('All evidence').click()
  await page.getByRole('button', { name: /Release v2.18.4/ }).click()
  await page.getByText('Timing only').waitFor()
  await button('Hide review controls').click()
  await navigate('personal')
  await page.getByRole('checkbox').uncheck()
  await page.getByText(/no time to board/).waitFor()
  await button('Toggle theme').click()
  await page.locator('[data-theme="light"]').waitFor()
  await button('Toggle theme').click()
  await navigate('models')
  await button('Continue with ChatGPT').click()
  await button('Got it').click()
  await button('Simulate limit').click()
  await page.getByText(/Sample usage limit reached/).waitFor()
  await button('Disconnect demo').click()
  console.log('Verified gallery search, evidence filters, travel calculation and plan preview.')
}

try {
  await checkLayouts()
  await checkCatalog()
  await checkMemory()
  await checkIncident()
  await checkApproval()
  assert.deepEqual(errors, [], 'Unexpected browser error or network request')
} finally {
  await browser.close()
}
