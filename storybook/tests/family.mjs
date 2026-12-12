import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { openBook } from './browser.mjs'

const { browser, page, keys, navigate, errors } = await openBook()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const current = (id) => page.locator('[data-ticket="' + id + '"]').waitFor()
const screen = (id) => page.locator('[data-page="' + id + '"]').waitFor()
async function download(button) {
  const [file] = await Promise.all([page.waitForEvent('download'), click(button)])
  return readFile(await file.path(), 'utf8')
}
async function checkPlan() {
  await navigate('plan')
  const epics = JSON.parse(await download('Export JSON'))
  assert.equal(epics.length, 5)
  const list = epics.flatMap((e) => e.items)
  const seen = new Set()
  const pages = new Set()
  for (const story of list) {
    assert.ok(!seen.has(story.id), 'Duplicate story ' + story.id)
    for (const dep of story.dependencies)
      assert.ok(seen.has(dep), story.id + ' has missing or forward dependency ' + dep)
    seen.add(story.id)
    for (const key of story.screens) pages.add(key)
    assert.equal(Object.keys(story.data).length, 10)
    assert.match(story.data.Acceptance, /^1\. .+ 2\. /)
  }
  assert.deepEqual(pages, new Set(keys), 'Unmapped screen')
  assert.equal(await page.locator('[data-id]').count(), list.length)
  await page.getByLabel('Implementation fit').selectOption('New')
  assert.equal(await page.locator('[data-id]').count(), list.filter((t) => t.data.Fit === 'New').length)
  await page.getByLabel('Find a story').fill('E4-12')
  await page.locator('[data-id="E4-12"]').click()
  await current('E4-12')
  assert.match(await download('Story .md'), /Never merge/)
  await page.locator('[data-target="builder"]').click()
  await screen('builder')
  await click('Related stories')
  await screen('plan')
  assert.equal(
    await page.locator('[data-id]').count(),
    list.filter((t) => t.screens.includes('builder')).length,
  )
  await page.locator('[data-id="E4-12"]').click()
  await click('E4-03')
  await current('E4-03')
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('http://localhost/#plan/E3-09')
  await current('E3-09')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  await click('Stories')
  await page.locator('[data-id="E3-08"]').click()
  await current('E3-08')
  await page.setViewportSize({ width: 1440, height: 900 })
  console.log(
    'Verified ' + list.length + ' stories, dependencies, screen coverage, filters, links and downloads.',
  )
}
async function checkBuilder() {
  await navigate('command')
  await page.locator('.cc-roster button').filter({ hasText: 'Vega' }).click()
  await page.getByRole('dialog', { name: 'Vega' }).waitFor()
  await page.keyboard.press('Escape')
  await navigate('command')
  await page.locator('.cc-list button').filter({ hasText: 'Summarize gateway retries' }).click()
  await page.getByRole('dialog', { name: 'Summarize gateway retries' }).waitFor()
  await page.keyboard.press('Escape')
  await navigate('command')
  await page.getByLabel('New task').fill('Summarize the incident notes')
  await click('Review task')
  await page.getByLabel('Assign to').selectOption('Iris')
  await click('Queue task')
  await screen('queue')
  await page.getByText('Summarize the incident notes', { exact: true }).waitFor()
  await navigate('builder')
  await click('Personal planner')
  assert.equal(
    await page.getByRole('combobox', { name: 'Project', exact: true }).inputValue(),
    'private-notes',
  )
  assert.equal(
    await page.getByRole('combobox', { name: 'Model', exact: true }).locator('option:disabled').count(),
    2,
  )
  await click('Custom')
  assert.ok(await page.getByRole('button', { name: 'Preview first run' }).isDisabled())
  await click('CI investigator')
  await page.getByLabel('Name', { exact: true }).fill('Atlas')
  assert.ok(await page.getByRole('button', { name: 'Preview first run' }).isDisabled())
  await page.getByLabel('Name', { exact: true }).fill('Scout')
  await page.getByLabel('Refine instructions').fill('Read only and limit to 10 minutes')
  await click('Send instructions')
  await click('Preview first run')
  const dialog = page.getByRole('dialog')
  assert.match(await dialog.innerText(), /Read only · 10 min/)
  assert.match(await dialog.innerText(), /No merge, push or deploy/)
  await click('Edit proposal')
  await page.getByRole('combobox', { name: 'Model' }).selectOption('OpenAI API')
  await page.getByRole('combobox', { name: 'API budget per run' }).selectOption('0.25')
  await page.getByRole('button', { name: /^Ask before changes/ }).click()
  await click('Preview first run')
  assert.match(await dialog.innerText(), /Request approval first/)
  assert.match(await dialog.innerText(), /0.25 maximum per run/)
  await click('Save agent')
  await click('View agents')
  await page.locator('.gp-record').filter({ hasText: 'Scout' }).click()
  assert.match(await dialog.innerText(), /Paused/)
  await page.keyboard.press('Escape')
  await navigate('routines')
  await page.locator('main button').filter({ hasText: 'Scout' }).first().waitFor()
  console.log('Verified task dispatch, private model restriction, agent dry run and paused routine.')
}
async function checkLauncher() {
  const body = await readFile('dist/GrokPtah.html', 'utf8')
  await page.route('http://localhost/', (route) => route.fulfill({ contentType: 'text/html', body }))
  await page.reload()
  await page.goto('http://localhost/')
  await screen('command')
  await click('Storybook')
  await screen('catalog')
  assert.equal(await page.locator('[data-story]').count(), 14)
  console.log('Verified independent GrokPtah start page and catalog.')
}
try {
  await checkPlan()
  await checkBuilder()
  await checkLauncher()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
