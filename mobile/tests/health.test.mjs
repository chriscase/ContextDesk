import assert from 'node:assert/strict'
import test from 'node:test'
import { checkHealth, healthEndpoint } from '../src/health.ts'

const origin = 'https://host.example:9443'
const payload = { ok: true, product: 'Demo', protocol: 'cd.v1' }

test('an opted-in compatibility check only sends a public GET with no credentials', async () => {
  const calls = []
  const signal = new AbortController().signal
  const response = await checkHealth(
    origin + '/',
    'Demo',
    async (url, init) => {
      calls.push([url, init])
      return Response.json(payload)
    },
    signal,
  )
  assert.equal(response, 'compatible')
  assert.deepEqual(calls, [
    [
      origin + '/health',
      {
        method: 'GET',
        signal,
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
      },
    ],
  ])
})

test('reject paths, userinfo, query strings, malformed ports, HTTP and cancelled checks before fetch', async () => {
  let calls = 0
  const send = async () => {
    calls++
    return Response.json(payload)
  }
  for (const input of [
    '',
    'http://host.example',
    'https://name@host.example',
    'https://host:65536',
    origin + '/x',
    origin + '/#frag',
    origin + '/?x',
    origin + '\\foo',
    'file:///tmp',
  ]) {
    assert.equal(healthEndpoint(input), null)
    assert.equal(await checkHealth(input, 'Demo', send, new AbortController().signal), 'unavailable')
  }
  assert.equal(await checkHealth(origin, 'Demo', send, AbortSignal.abort()), 'unavailable')
  assert.equal(calls, 0)
})

test('unknown version, wrong product, oversized bodies, redirects and failures never indicate compatibility', async () => {
  for (const response of [
    Response.json({ ...payload, ok: false }),
    Response.json({ ...payload, protocol: 'cd.v2' }),
    Response.json({ ...payload, product: 'Other' }),
    Response.json({ ...payload, padding: 'x'.repeat(4096) }),
    new Response('offline'),
    Response.redirect(origin),
    new Response(null, { status: 401 }),
    Response.error(),
  ]) {
    const result = await checkHealth(origin, 'Demo', async () => response, new AbortController().signal)
    assert.notEqual(result, 'compatible')
  }
})
