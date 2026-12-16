import assert from 'node:assert/strict'
import { openBook } from './browser.mjs'

const { browser, page, navigate, errors } = await openBook()
const surface = page.locator('.sp')
const button = (name) => surface.getByRole('button', { name, exact: typeof name === 'string' })

async function checkScopes() {
  await navigate('spaces')
  await button(/^Personal/).click()
  await button('Open Personal').click()
  await surface.getByText(/Weekend reservation/).waitFor()
  assert.equal(await surface.getByRole('checkbox').count(), 1)
  await button('Web app').click()
  await surface.getByText('studio-01.example.org').waitFor()
  assert.doesNotMatch(await surface.innerText(), /work-01|GitHub Copilot/)
  await button('Sign out').click()
  await surface.getByText('Signed out').waitFor()
  assert.doesNotMatch(await surface.innerText(), /Weekend reservation/)

  await navigate('scope')
  const host = surface.getByLabel('Search location')
  await host.selectOption('engineering')
  await button('Search selected').click()
  await surface.getByText(/Developer onboarding/).waitFor()
  assert.doesNotMatch(await surface.innerText(), /Software access|Weekend reservation/)
  await surface.getByLabel(/^Company/).check()
  assert.equal(await button('Show source 1').count(), 0, 'Old result survived a scope change')
  await button('Search selected').click()
  await surface.getByText(/Software access/).waitFor()
  await button('Show source 2').click()
  assert.match(await page.getByRole('dialog').innerText(), /Engineering.*Getting started/)
  await page.keyboard.press('Escape')
  await host.selectOption('local')
  await button('Search selected').click()
  await surface.getByText(/Packing list/).waitFor()
  assert.doesNotMatch(
    await surface.locator('.sp-answer').innerText(),
    /GitHub Copilot|work-01|Weekend reservation/,
  )
  await button('Web app').click()
  await surface.getByText('Local lab is device-only').waitFor()
}

async function checkSync() {
  await navigate('sync')
  await button(/^work-01/).click()
  await button('Go offline').click()
  assert.ok(await button('Reconnect to compare').isDisabled())
  assert.ok(await button('Revoke Chris’s phone').isDisabled())
  await button('Reconnect').click()
  await button('Review versions').click()
  await button('Cancel').click()
  assert.ok(await button('Resolve conflict before clearing').isDisabled())
  await button('Review versions').click()
  await button('Confirm resolution').click()
  await surface.getByText(/Revision history retained/).waitFor()
  await button('Clear cached notes').click()
  await button('Clear cache').click()
  await surface.getByText('Cached notes cleared.').waitFor()
  await button('Revoke Chris’s phone').click()
  await button('Revoke access').click()
  await surface.getByText('Revoked', { exact: true }).waitFor()
  await button(/^studio-01/).click()
  assert.doesNotMatch(await surface.innerText(), /Revoked|Checkout handoff/)
  assert.ok(await button('Revoke Home tablet').isEnabled())
}

try {
  await checkScopes()
  await checkSync()
  assert.deepEqual(errors, [], 'Unexpected browser error or network request')
  console.log('Verified space isolation, hosted access, offline conflicts and device revocation.')
} finally {
  await browser.close()
}
