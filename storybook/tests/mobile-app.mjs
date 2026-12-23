import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { openBook } from './browser.mjs'

const { browser, page, keys, navigate, errors } = await openBook()
const routes = [
  'app-welcome',
  'app-add-server',
  'app-verify',
  'app-sign-in',
  'app-browser',
  'app-spaces',
  'app-accounts',
  'app-devices',
  'app-access',
  'app-sign-out',
]
const widths = [320, 390, 430]
const phone = page.getByRole('region', { name: 'Mobile app prototype' })
const dialog = page.getByRole('dialog')
const panel = page.getByRole('complementary', { name: 'Mobile app reviewer' })
const button = (name, root = phone) => root.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const visible = (text) => phone.getByText(text).first().waitFor()
const screen = (key) => page.locator('[data-page="' + key + '"]').waitFor()
const statePicker = (root) => root.getByRole('combobox', { name: 'Review state' })

async function fresh(key) {
  await navigate(key)
  await page.reload()
  await screen(key)
  await page.evaluate(() => document.fonts.ready)
}
async function choose(state) {
  await click('Review settings')
  await statePicker(dialog).selectOption(state)
  await dialog.waitFor({ state: 'hidden' })
}

async function entry() {
  // Exercise the actual single-file download, including chapter navigation.
  await page.goto(pathToFileURL('dist/index.html').href)
  await page
    .getByRole('navigation', { name: 'Chapters' })
    .getByRole('button', { name: /^Mobile app/ })
    .click()
  assert.deepEqual(
    await page.locator('[data-story]').evaluateAll((cards) => cards.map((c) => c.dataset.story)),
    routes,
  )
  await page.locator('[data-story="app-welcome"]').click()
  await screen('app-welcome')
  await visible('Your workspace on the go')
  await click('Add a server')
  await screen('app-add-server')
  await click('Scan sample QR')
  await screen('app-verify')
  assert(await button('Confirm server').isDisabled())
  await click('Cancel')
  await visible('Setup cancelled')
  await navigate('plan')
  await page
    .getByRole('navigation', { name: 'Epics' })
    .getByRole('button', { name: /Mobile app/ })
    .click()
  const ids = await page.locator('[data-id]').evaluateAll((buttons) => buttons.map((item) => item.dataset.id))
  assert.ok(ids.length && ids.every((id) => id.startsWith('E6-')))
  const [download] = await Promise.all([page.waitForEvent('download'), button('Export JSON', page).click()])
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  const mobile = exported.find(({ id }) => id === 'E5')
  assert.ok(mobile.subgroups.some(({ id, name }) => id === 'E6' && name === 'Mobile app'))
  const items = mobile.items.filter(({ epic }) => epic === 'E6')
  assert.deepEqual(
    items.map(({ id }) => id),
    ids,
  )
  assert.deepEqual(new Set(items.flatMap(({ screens }) => screens)), new Set(routes))
  await page.locator('[data-id="E6-01"]').click()
  await page.locator('[data-target="app-verify"]').click()
  await screen('app-verify')
  assert.match(await panel.innerText(), /GET \/health/)
  assert.match(await panel.innerText(), /SP-1/)
  console.log('Verified offline file launch, Mobile app catalog, E6 links and complete JSON export.')
}

async function connect(manual) {
  await fresh('app-welcome')
  await click('Add a server')
  if (manual) {
    await click('Decline camera access')
    await visible('Camera access declined')
    const input = phone.getByLabel('HTTPS address')
    for (const [address, error] of [
      ['http://desk.example.com', 'Plain HTTP'],
      ['https://localhost', 'Loopback'],
      ['https://127.0.0.1', 'Loopback'],
      ['https://[::1]', 'Loopback'],
      ['desk.example.com', 'complete HTTPS address'],
      ['https://desk.example.com/path', 'Remove login details'],
      ['https://desk.example.com?demo', 'Remove login details'],
    ]) {
      await input.fill(address)
      await click('Check server')
      await visible(error)
      await screen('app-add-server')
    }
    await input.fill('https://desk.example.com:8443/')
    await input.press('Enter')
    await visible('https://desk.example.com:8443')
  } else await click('Scan sample QR')
  await screen('app-verify')
  await visible('cd.v1')
  const match = phone.getByRole('checkbox', { name: 'Address and fingerprint match' })
  assert(await button('Confirm server').isDisabled())
  await match.press('Space')
  assert(await match.isChecked())
  await click('Confirm server')
  if (manual) {
    await phone.getByLabel('Invitation reference').fill('DEMO-INVITE')
    await click('Review invitation')
  }
  await visible('Read and search only')
  await click('Request access')
  await visible('Waiting for approval')
  await click('Check approval')
  await visible('Device approved')
  await click('Choose workspace')
  await screen('app-spaces')
  assert(await button('Choose a workspace').isDisabled())
  await button(/^Engineering.*Member/).click()
  await click('Open Engineering')
  await visible('You’re signed in as')
  await click('Switch workspace')
  await button(/^Company.*Admin/).click()
  await click('Open Company')
  await visible('Admin')
  assert.doesNotMatch(await phone.innerText(), /Engineering/)
  await click('More')
  await dialog.waitFor()
  await page.keyboard.press('Shift+Tab')
  assert(await button('Sign out', dialog).evaluate((b) => document.activeElement === b))
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.textContent === 'More')
  await click('More')
  await button('Workspace access', dialog).click()
  await visible('Permitted members')
  await click('Review settings')
  await dialog.getByRole('combobox', { name: 'Role', exact: true }).selectOption('Member')
  await visible('Only your own role')
  assert.doesNotMatch(await phone.innerText(), /Sol Example|Kit Sample/)
  await navigate('app-sign-in')
  await visible('Invitation already used')
}

async function failures() {
  await fresh('app-add-server')
  await click('Type an address')
  await phone.getByLabel('HTTPS address').fill('https://desk.example.com')
  await click('Check server')
  await screen('app-verify')
  await choose('Incompatible version')
  await visible('does not support cd.v1')
  assert.equal(await button('Confirm server').count(), 0)
  await click('Edit address')
  await click('Use a QR code')
  await click('Scan sample QR')
  await phone.getByRole('checkbox').click()
  await click('Confirm server')
  await screen('app-sign-in')
  await choose('Expired invitation')
  await visible('Invitation expired')
  assert.equal(await button('Request access').count(), 0)
  await click('Start again')
  await screen('app-add-server')
  for (const [state, id, action] of [
    ['Session expired', 'app-sign-in', 'Sign in again'],
    ['Device revoked', 'app-accounts', 'Add a server'],
    ['Server incompatible', 'app-verify', 'Check a new address'],
    ['Permission denied', 'app-devices', 'Switch server'],
  ]) {
    await fresh('app-devices')
    await choose(state)
    await screen(id)
    await visible(state === 'Permission denied' ? 'Outside this scope' : state)
    for (const dest of ['app-spaces', 'app-access', 'app-devices']) {
      await navigate(dest)
      assert.doesNotMatch(
        await phone.innerText(),
        /Travel tablet|Engineering|Company|Personal|Rin Sample|desk\.example|home\.test/,
      )
      assert.equal(await phone.getByRole('navigation').count(), 0)
      await button(action).waitFor()
    }
    await click(action)
    await screen(state === 'Permission denied' ? 'app-accounts' : 'app-add-server')
  }
}

async function accounts() {
  await fresh('app-access')
  await choose('Restricted grant')
  await click('Review settings')
  await dialog.getByRole('combobox', { name: 'Role', exact: true }).selectOption('Admin')
  await visible('Read summaries only')
  assert.doesNotMatch(await phone.innerText(), /Sol Example|Kit Sample/)
  await choose('Roster')
  await visible('Sol Example')
  await choose('Role reduced')
  await visible('Role reduced to Member')
  assert.doesNotMatch(await phone.innerText(), /Sol Example|Kit Sample/)
  await click('Choose workspace')
  await choose('None')
  await visible('No workspaces available')
  assert.equal(await phone.getByRole('navigation').count(), 0)
  await click('Refresh membership')
  await visible('Team workspace')
  await fresh('app-accounts')
  await click('Add a server')
  await click('Scan sample QR')
  await visible('https://studio.test')
  await click('Back')
  await phone.getByLabel('HTTPS address').fill('https://home.test')
  await click('Check server')
  await visible('already connected')
  await click('Cancel')
  await visible('Servers and accounts')
  await button(/^https:\/\/home\.test/).click()
  await click('Open Personal')
  assert.doesNotMatch(await phone.innerText(), /Rin Sample|Engineering|Company|desk\.example/)
  await click('Servers and accounts')
  await button(/^https:\/\/desk\.example/).click()
  await click('Open Engineering')
  assert.doesNotMatch(await phone.innerText(), /Pip Example|Personal|home\.test/)
  await click('Servers and accounts')
  await click('Devices')
  await button(/^Travel tablet/).click()
  await phone.getByRole('dialog', { name: 'Travel tablet' }).waitFor()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.activeElement?.textContent?.includes('Travel tablet'))
  await button(/^Travel tablet/).press('Enter')
  await click('Lost this device?')
  await click('Preview desktop step')
  await page.getByRole('dialog', { name: 'Trusted desktop' }).waitFor()
  assert.equal(await phone.getByRole('dialog', { name: 'Trusted desktop' }).count(), 0)
  await button('Cancel', dialog).click()
  await click('Preview desktop step')
  await button('Revoke on desktop', dialog).click()
  await visible('Receipt DEMO-04')
  assert.equal(await button(/^Travel tablet/).count(), 0)
  await click('Servers and accounts')
  await click('Remove https://home.test')
  await visible('Pip Example')
  await click('Cancel')
  await click('Remove https://home.test')
  await click('Confirm sign out')
  await visible('server confirmed revocation')
  await click('View remaining accounts')
  assert.doesNotMatch(await phone.innerText(), /Pip Example|Personal|home\.test/)
  await click('Devices')
  await visible('Receipt DEMO-04')
  await click('Sign out here')
  await visible('last account')
  await click('Confirm sign out')
  await click('Back to welcome')
  await navigate('app-devices')
  await visible('Outside this scope')
  await fresh('app-sign-out')
  await choose('Offline')
  await click('Clear this phone')
  await visible('Remote revocation is unconfirmed')
  await click('View remaining accounts')
  assert.doesNotMatch(await phone.innerText(), /Rin Sample|Engineering|Company|desk\.example/)
}
async function browserAccess() {
  await fresh('app-welcome')
  await click('Use browser search')
  await click('Fill sample code')
  assert.equal((await phone.getByLabel('One-use browser code').inputValue()).length, 24)
  await click('Start browser session')
  await visible('30 minutes')
  await visible('Engineering')
  assert.equal(await phone.getByRole('navigation').count(), 0)
  await click('Sign out of browser')
  await visible('Signed out across')
  assert.doesNotMatch(await phone.innerText(), /Engineering|desk\.example/)
  await click('Back to welcome')
  await click('Use browser search')
  await click('Fill sample code')
  await click('Start browser session')
  await visible('This code was used')
  await click('Use a new sample code')
  await visible('One-use browser code')
  await navigate('app-accounts')
  await visible('No servers on this phone')
  await click('Back')
  await visible('Your workspace on the go')
}
async function reviewStates() {
  await page.setViewportSize({ width: 1440, height: 900 })
  await fresh('app-welcome')
  let count = 0
  for (const id of routes) {
    await navigate(id)
    const states = await statePicker(panel).locator('option').allTextContents()
    assert.equal(new Set(states).size, states.length)
    for (const state of states) {
      await statePicker(panel).selectOption(state)
      await visibleState(id, state)
      if (id === 'app-accounts' && state === 'Same workspace name') {
        await visible('studio.test')
        assert.equal(await phone.getByText(/Rin Sample · Engineering/).count(), 2)
      }
      if (id === 'app-access' && state === 'Role reduced')
        assert.doesNotMatch(await phone.innerText(), /Sol Example/)
      if (id === 'app-verify' && state !== 'Match') assert.equal(await button('Confirm server').count(), 0)
      await button('Reset this study', panel).click()
      await navigate(id)
      count++
    }
  }
  console.log('Verified ' + count + ' Mobile app reviewer states, reset and recovery links.')
}
async function visibleState(id, state) {
  const recovery = {
    'Session expired': 'app-sign-in',
    'Device revoked': 'app-accounts',
    'Server incompatible': 'app-verify',
  }
  await screen(recovery[state] ?? id)
  if (id === 'app-devices' && ['Other device detail', 'Lost'].includes(state)) {
    await phone.getByRole('dialog', { name: 'Travel tablet' }).waitFor()
    await button(state === 'Lost' ? 'Preview desktop step' : 'Lost this device?').waitFor()
    await click('Close')
    return
  }
  assert.equal(await statePicker(panel).inputValue(), state, id + ' ' + state)
  await phone.getByRole('heading', { level: 2 }).waitFor()
  assert.doesNotMatch(await phone.innerText(), /\bToday\b|\bProposed\b|SP-\d+/)
}

async function checkLayout(width) {
  await fresh('catalog')
  for (const theme of ['dark', 'light']) {
    await navigate('catalog')
    if (theme === 'light') await page.getByLabel('Toggle theme').click()
    for (const scale of [1, 2]) {
      await page.evaluate((scale) => {
        const root = document.documentElement
        root.style.fontSize = ''
        root.style.fontSize = parseFloat(getComputedStyle(root).fontSize) * scale + 'px'
      }, scale)
      for (const id of routes) {
        await navigate(id)
        await page.locator('[data-theme="' + theme + '"]').waitFor()
        const problems = await phone.evaluate((root) => {
          const errors = []
          const main = root.querySelector('.mp-page')
          if (
            main.scrollWidth > main.clientWidth + 1 ||
            document.documentElement.scrollWidth > innerWidth ||
            main.clientHeight <= 0
          )
            errors.push('clipped page')
          for (const c of root.querySelectorAll('button,input,select')) {
            const { width, height } = c.getBoundingClientRect()
            if (!width && !height) continue
            const name = c.getAttribute('aria-label') || c.labels?.[0]?.textContent || c.textContent.trim()
            if (!name) errors.push('unnamed control')
            if (width < 44 || height < 44) errors.push(name + ' is ' + width + ' by ' + height)
            if (c.matches('button') && c.scrollWidth > c.clientWidth + 1) errors.push(name + ' overflow')
          }
          return errors
        })
        assert.deepEqual(problems, [], [id, width, theme, scale].join(' '))
      }
    }
  }
}

try {
  assert.deepEqual(
    keys.filter((id) => id.startsWith('app-')),
    routes,
  )
  await entry()
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 })
    await connect(false)
    await connect(true)
    await failures()
    await accounts()
    await browserAccess()
    await checkLayout(width)
    console.log(
      'Verified ' +
        width +
        ' px · QR, typed HTTPS, recovery, roles, devices, sign-out and browser access. Both themes at 100% and 200% text.',
    )
  }
  await reviewStates()
  assert.deepEqual(errors, [], 'Unexpected browser error or network request')
} finally {
  await browser.close()
}
