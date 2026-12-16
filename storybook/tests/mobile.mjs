import assert from 'node:assert/strict'
import { openBook } from './browser.mjs'

const { browser, page, navigate, errors } = await openBook()
const phone = page.getByRole('region', { name: 'Mobile prototype' })
const tabs = phone.getByRole('navigation', { name: 'Mobile navigation' })
const button = (name, root = phone) => root.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const tab = (name) => button(name, tabs).click()
const visible = (text) => phone.getByText(text).first().waitFor()

async function captureAndSwitch() {
  await navigate('mobile')
  await click('Morning brief')
  await visible('Your day at a glance')
  await click('Close')
  await click('Capture')
  for (const type of ['Voice', 'Photo']) {
    await click(type)
    await click('Review draft')
    await visible('Check your note')
    await click('Discard draft')
  }
  await click('Link')
  await click('Review draft')
  await phone.getByRole('textbox').fill('Confidential engineering note')
  await click('Device status')
  await click('Go offline')
  assert(await button('Confirm save').isDisabled())
  await click('Device status')
  await click('Reconnect')
  await click('Confirm save')
  await click('View in inbox')
  await phone.getByText('Link note').click()
  await visible('Confidential engineering note')
  assert.equal(await phone.locator('details').count(), 1, 'Discarded drafts reached the inbox')

  await tab('Spaces')
  await click('Personal')
  await click('Open Personal')
  await visible('Weekend away')
  const workOnly = /checkout|#184|copilot|engineering|confidential|atlas/i
  assert.doesNotMatch(await phone.innerText(), workOnly)
  await tab('Inbox')
  await visible('Weekend travel')
  assert.doesNotMatch(await phone.innerText(), workOnly)
  await tab('Ask')
  await visible('7:55 AM')
  assert.doesNotMatch(await phone.innerText(), workOnly)
  await navigate('approval')
  await visible('Outside this scope')
  assert.equal(await button('Allow once').count(), 0, 'Private space exposed a work approval')
  await click('View spaces')
  await click('Engineering')
  await phone.getByRole('button', { name: /work-laptop/ }).click()
  await tab('Inbox')
  await visible('Checkout latency')
  assert.doesNotMatch(await phone.innerText(), /Link note|Atlas/, 'Device exposed another inbox')
  await tab('Spaces')
  await phone.getByRole('button', { name: /work-01/ }).click()
  console.log('Verified draft review, offline save guard, private space and device isolation.')
}

async function pair() {
  await click('Pair a device')
  await click('Enter a code instead')
  await phone.getByRole('textbox').fill('111111')
  assert(await button('Verify code').isDisabled())
  await phone.getByRole('textbox').fill('842613')
  await click('Verify code')
  await click('Simulate expired invitation')
  await visible('Pairing code expired')
  await click('New sample code')

  // The first option uses the configured desktop brand.
  const desk = await phone.locator('.mp-choice button').first().innerText()
  for (const mode of [desk, 'GrokPtah', 'Both']) {
    await click(mode)
    await click('Scan sample QR')
    assert(await button('Confirm pairing').isDisabled(), 'Pairing skipped fingerprint review')
    await phone.getByRole('checkbox').check()
    await click('Confirm pairing')
    await click('View spaces')
    if (mode === 'Both') break
    await tab(mode === desk ? 'Ask' : 'Agents')
    await visible(mode === desk ? 'Software access' : 'Checkout regression test')
    await tab(mode === desk ? 'Agents' : 'Ask')
    await visible('Outside this scope')
    await click('View spaces')
    await click('Pair a device')
  }
  console.log('Verified manual entry, expiry and independent or combined service pairing.')
}

async function staleAndDelegate() {
  await tab('Agents')
  await click('Review request')
  await click('Review changes · +7')
  await visible('checkout.test.ts')
  await click('Close')
  await click('Allow once')
  await click('Simulate failed verification')
  await visible('Identity unverified')
  await click('Back to request')
  await click('Allow once')
  await click('Simulate stale request')
  await visible('Request changed')
  await click('Close')
  assert(await button('Allow once').isDisabled())
  assert(await button('Deny').isDisabled())
  await click('Refresh request')
  await click('Load latest request')
  assert(await button('Allow once').isEnabled())

  await tab('Home')
  await click('Delegate')
  assert(!(await phone.getByRole('checkbox').isChecked()), 'Evidence sharing was preselected')
  await phone.getByRole('checkbox').check()
  const objective = 'Check regression coverage for a full connection pool.'
  await phone.getByRole('textbox').fill(objective)
  await click('Review task')
  await visible('Snapshot #04')
  await click('Confirm delegation')
  await click('Track in inbox')
  await phone.getByText('Atlas · Queued').click()
  await visible(objective)
  await click('View GrokPtah queue')
  await page.locator('[data-page="queue"]').waitFor()
  assert.equal(await page.getByText(objective, { exact: true }).count(), 1, 'Expected exactly one work item')
  console.log(
    'Verified diff review, failed verification, stale approval and delegation to the desktop queue.',
  )
}

try {
  await page.setViewportSize({ width: 390, height: 844 })
  await captureAndSwitch()
  await pair()
  await staleAndDelegate()
  assert.deepEqual(errors, [], 'Unexpected browser error or network request')
} finally {
  await browser.close()
}
