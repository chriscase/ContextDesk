import test from 'node:test'
import assert from 'node:assert/strict'
import { Gateway, hostedRoute, resultStatus } from '../src/gateway.ts'

const session = () => ({
  upstream: 'https://index.example',
  version: 'current',
  expiresAt: Date.now() + 60000,
  workspaces: [
    { workspace_id: 'A', role: 'member' },
    { workspace_id: 'B', role: 'admin' },
  ],
})
const first = {
  workspace_id: 'A',
  source: 1,
  path: 'Notes.md',
  start_line: 1,
  end_line: 2,
  score: 0.88,
  excerpt: 'First result',
}
const second = { ...first, workspace_id: 'B', excerpt: 'Second result' }
const data = (values) => Response.json(values)
const status = (code) => new Response(null, { status: code })

function capture(t) {
  const requests = [],
    broadcasts = [],
    changes = [],
    replies = []
  let state
  const gateway = new Gateway({
    publish: (value) => (state = value),
    request: async (path, options) => {
      requests.push({ path, ...options })
      return replies.shift()
    },
    sessionChanged: (value) => changes.push(value),
    broadcast: (value) => broadcasts.push(value),
  })
  t.after(() => gateway.hide())
  return {
    gateway,
    requests,
    broadcasts,
    changes,
    replies,
    get state() {
      return state
    },
  }
}

test('hosted search requires the marker, exact route and permitted web origin', () => {
  const enabled = (url) => hostedRoute(new URL(url), 'search-v1')
  assert.ok(enabled('https://operator.example/companion/'))
  assert.ok(enabled('http://127.0.0.1:4312/companion/'))
  for (const url of [
    'http://operator.example/companion/',
    'http://localhost/companion/',
    'https://operator.example/companion',
    'https://operator.example/',
    'file:///companion/',
  ]) {
    assert.equal(enabled(url), false)
  }
  for (const marker of [null, undefined, '', 'search-v2']) {
    assert.equal(hostedRoute(new URL('https://operator.example/companion/'), marker), false)
  }
})

test('same-origin session, login, comparison and logout send exactly their allowed fields', async (t) => {
  const client = capture(t)
  const { gateway, requests, replies, broadcasts, changes } = client
  replies.push(status(401), data(session()), data({ hits: [first, second] }), status(204))
  await gateway.connect()
  assert.equal(client.state.stage, 'login')
  await gateway.connect('bogus')
  assert.equal(requests.length, 1)
  const code = 'x'.repeat(24)
  await gateway.connect(code)
  assert.equal(client.state.stage, 'active')
  assert.equal(changes.at(-1), 'current')
  assert.doesNotMatch(JSON.stringify(client.state), new RegExp(code))
  gateway.select('B', true)
  gateway.edit('  private query  ')
  await gateway.search()
  assert.equal(client.state.status, 'A · 1 passage   /   B · 1 passage')
  assert.equal(resultStatus([first, first], ['A']), '2 passages across 1 source')
  await gateway.logout()
  assert.equal(client.state.stage, 'login')
  assert.equal(client.state.message, 'Signed out.')
  assert.equal(changes.at(-1), null)
  assert.deepEqual(broadcasts, ['changed', 'changed'])
  assert.deepEqual(
    requests.map((r) => [r.path, r.method, r.body && JSON.parse(r.body)]),
    [
      ['/api/session', 'GET', undefined],
      ['/api/session', 'POST', { code }],
      ['/api/search', 'POST', { workspace_id: 'A', query: 'private query', compare: 'B' }],
      ['/api/logout', 'POST', {}],
    ],
  )
  for (const [i, request] of requests.entries()) {
    assert.equal(request.credentials, 'same-origin')
    assert.equal(request.redirect, 'error')
    assert.equal(request.cache, 'no-store')
    assert.deepEqual(request.headers, {
      'X-ContextDesk': 'web',
      ...(i > 0 ? { 'Content-Type': 'application/json' } : {}),
      ...(i > 1 ? { 'X-Workspace-Session': 'current' } : {}),
    })
  }
})

test('a workspace switch fences even a response already being decoded', async (t) => {
  const client = capture(t)
  const { gateway, replies, requests } = client
  const decoding = Promise.withResolvers(),
    late = Promise.withResolvers()
  replies.push(
    data(session()),
    {
      ok: true,
      status: 200,
      json() {
        decoding.resolve()
        return late.promise
      },
    },
    data({ hits: [second] }),
  )
  await gateway.connect()
  gateway.edit('old')
  const previous = gateway.search()
  await decoding.promise
  gateway.select('B')
  assert.equal(client.state.query, '')
  assert.equal(requests[1].signal.aborted, true)
  gateway.edit('new')
  await gateway.search()
  late.resolve({ hits: [first] })
  await previous
  assert.deepEqual(client.state.hits, [second])
  gateway.edit('next')
  assert.deepEqual(client.state.hits, [])
})

test('revoke clears the screen and invalidates pending sign-ins, queries and stale broadcasts', async (t) => {
  const client = capture(t)
  const { gateway, replies, changes } = client
  const late = Promise.withResolvers()
  replies.push(late.promise, data(session()), status(403))
  const signIn = gateway.connect()
  gateway.revoke()
  late.resolve(data(session()))
  await signIn
  assert.equal(client.state.stage, 'login')
  await gateway.connect()
  gateway.receive({ revoked: 'replaced' })
  assert.equal(client.state.stage, 'active')
  gateway.edit('sensitive')
  await gateway.search()
  assert.deepEqual(client.broadcasts, [{ revoked: 'current' }])
  assert.equal(changes.at(-1), null)
  assert.doesNotMatch(JSON.stringify(client.state), /sensitive|current|index.example/)
  for (const event of ['changed', { revoked: 'current' }]) {
    replies.push(data(session()))
    await gateway.connect()
    gateway.receive(event)
    assert.equal(client.state.stage, 'login')
  }
})

test('foreign hits, malformed citations, failed comparison and untrusted sessions fail closed', async (t) => {
  const client = capture(t)
  const { gateway, replies } = client
  for (const patch of [
    { expiresAt: 0 },
    { workspaces: [{ workspace_id: 'X', role: 'unknown' }] },
    { workspaces: [session().workspaces[0], session().workspaces[0]] },
    { upstream: 'https://example.org/private' },
    { upstream: 'http://index.example' },
    { version: '' },
  ]) {
    replies.push(data({ ...session(), ...patch }))
    await gateway.connect()
    assert.equal(client.state.stage, 'login')
  }
  replies.push(data(session()))
  await gateway.connect()
  gateway.edit('results')
  for (const patch of [
    { workspace_id: 'B' },
    { path: '/raw/private' },
    { source: 0 },
    { end_line: 0 },
    { score: null },
    { excerpt: 'x'.repeat(241) },
  ]) {
    replies.push(data({ hits: [first, { ...first, ...patch }] }))
    await gateway.search()
    assert.deepEqual(client.state.hits, [])
    assert.match(client.state.status, /unavailable/)
  }
  gateway.select('B', true)
  gateway.edit('compare')
  replies.push(data({ hits: Array(7).fill(first) }))
  await gateway.search()
  assert.deepEqual(client.state.hits, [])
  assert.match(client.state.status, /unavailable/)
  replies.push(status(502))
  await gateway.search()
  assert.match(client.state.status, /Neither workspace/)
  assert.deepEqual(client.state.hits, [])
})

test('watch failure aborts reads and visibility checks never adopt a new cookie', async (t) => {
  const client = capture(t)
  const { gateway, replies, requests } = client
  const late = Promise.withResolvers()
  replies.push(data(session()), late.promise, data(session()))
  await gateway.connect()
  gateway.edit('private')
  const search = gateway.search()
  gateway.watchFailed()
  assert.equal(requests.at(-1).signal.aborted, true)
  late.resolve(data({ hits: [first] }))
  await search
  assert.equal(client.state.stage, 'login')
  assert.equal(client.state.retry, true)
  assert.doesNotMatch(JSON.stringify(client.state), /private|First result/)
  await gateway.connect()
  gateway.edit('sensitive')
  gateway.visible()
  assert.equal(client.state.query, 'sensitive')
  assert.equal(requests.length, 3)
})

test('back-forward restore is bound to the previous session and rejects replacements', async (t) => {
  const client = capture(t)
  const { gateway, replies, requests, changes } = client
  gateway.hide()
  await gateway.restore()
  assert.equal(client.state.stage, 'login')
  assert.equal(requests.length, 0)
  replies.push(data(session()), data(session()), data({ ...session(), version: 'replacement' }))
  await gateway.connect()
  gateway.edit('private query')
  gateway.hide()
  assert.equal(client.state.stage, 'pending')
  assert.equal(changes.at(-1), null)
  assert.doesNotMatch(JSON.stringify(client.state), /private query|current|index.example/)
  await gateway.restore()
  assert.equal(client.state.stage, 'active')
  assert.equal(client.state.query, '')
  gateway.hide()
  await gateway.restore()
  assert.equal(client.state.stage, 'login')
  assert.equal(changes.includes('replacement'), false)
  for (const request of requests.slice(1)) {
    assert.equal(request.path, '/api/session')
    assert.equal(request.method, 'GET')
    assert.equal(request.headers['X-Workspace-Session'], 'current')
  }
})

test('a suspended page forgets a revoked version without attempting a restore', async (t) => {
  const client = capture(t)
  const { gateway, replies, requests } = client
  replies.push(data(session()))
  await gateway.connect()
  gateway.hide()
  gateway.receive({ revoked: 'current' })
  await gateway.restore()
  assert.equal(client.state.stage, 'login')
  assert.equal(requests.length, 1)
})

test('logout survives page exit and its late response cannot replace a new login', async (t) => {
  const client = capture(t)
  const { gateway, replies, requests } = client
  const late = Promise.withResolvers()
  replies.push(data(session()), late.promise, data({ ...session(), version: 'replacement' }))
  await gateway.connect()
  const logout = gateway.logout()
  const request = requests.at(-1)
  assert.equal(request.path, '/api/logout')
  assert.equal(request.keepalive, true)
  assert.equal(request.signal, undefined)
  assert.equal(request.headers['X-Workspace-Session'], 'current')
  gateway.hide()
  await gateway.restore()
  assert.equal(client.state.stage, 'login')
  assert.equal(requests.length, 2)
  await gateway.connect('z'.repeat(24))
  late.resolve(status(204))
  await logout
  assert.equal(client.state.session.version, 'replacement')
})

test('a session expires even while an earlier search is still pending', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 })
  const client = capture(t)
  const { gateway, replies, requests } = client
  const late = Promise.withResolvers()
  replies.push(data(session()), late.promise)
  await gateway.connect()
  gateway.edit('old query')
  const search = gateway.search()
  t.mock.timers.tick(61000)
  assert.equal(client.state.stage, 'login')
  assert.equal(requests.at(-1).signal.aborted, true)
  late.resolve(data({ hits: [first] }))
  await search
  assert.equal(client.state.stage, 'login')
  assert.equal(client.changes.at(-1), null)
})
