import assert from 'node:assert/strict'
import { openBook } from './browser.mjs'

const { browser, page, navigate, errors } = await openBook()
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const card = (title) => page.locator('main button').filter({ hasText: title })

async function checkWork() {
  await navigate('conversations')
  await click('Review & queue')
  await click('Queue for Atlas')
  await page.locator('[data-page="queue"]').waitFor()
  const plan = card('Checkout recovery')
  assert.match(await plan.innerText(), /Reviewed plan/)
  await plan.click()
  await click('Hold task')
  assert.match(await plan.innerText(), /Blocked/)
  await plan.click()
  await click('Release hold')
  assert.match(await plan.innerText(), /Queued/)

  await navigate('routines')
  await click('New routine')
  await page.getByLabel('Objective').fill('Review schema')
  await click('Review schedule')
  await click('Save routine')
  const routine = card('Review schema')
  await routine.click()
  await click('Pause routine')
  assert.match(await routine.innerText(), /Paused/)
  await routine.click()
  await click('Enable routine')
  await routine.click()
  await click('Queue once')
  await page.locator('[data-page="queue"]').waitFor()
  assert.match(await routine.innerText(), /Manual activation/)
  assert.equal(await plan.count(), 1, 'Navigation lost or duplicated the plan')
}

async function checkAccess() {
  await navigate('knowledge')
  await click('Agent private')
  await click('Add fact')
  const fact = 'Keep the replay fixture isolated.'
  await page.getByLabel('Fact', { exact: true }).fill(fact)
  await click('Save fact')
  await page.getByText(fact, { exact: true }).waitFor()
  await page.getByLabel('Agent', { exact: true }).selectOption('Vega')
  assert.equal(await page.getByText(fact).count(), 0, 'Private fact leaked to another agent')
  await click('Team')
  await page.getByText('Team sharing is off').waitFor()

  await navigate('tools')
  await click('MCP')
  const issues = card('Issue browser')
  await issues.click()
  await click('Enable for new sessions')
  assert.match(await issues.innerText(), /Available/)
  await issues.click()
  await click('Disable for new sessions')
  assert.match(await issues.innerText(), /Off/)
}

async function checkRun() {
  await navigate('projects')
  await click('Terminal')
  await page.getByText(/Waiting for permission/).waitFor()
  await navigate('approvals')
  await click('Inspect patch')
  await page.getByText('tests/checkout.test.ts', { exact: true }).waitFor()
  await navigate('approvals')
  await click('Allow once')
  assert.match(await page.getByRole('dialog').innerText(), /npm test -- checkout/)
  await click('Confirm once')
  await navigate('queue')
  assert.match(await card('Checkout regression test').innerText(), /Running/)

  await navigate('costs')
  await page.getByLabel('Filter costs by agent').selectOption('Atlas')
  await click('Today')
  assert.equal(await page.locator('.ops-breakdown button').count(), 1)
  await card('Checkout regression test').click()
  await click('View run')
  await page.getByText('Running the approved test').waitFor()
}

try {
  await checkWork()
  await checkAccess()
  await checkRun()
  assert.deepEqual(errors, [], 'Unexpected browser error or network request')
  console.log('Verified GrokPtah task, routine, knowledge, tool, approval and cost flows.')
} finally {
  await browser.close()
}
