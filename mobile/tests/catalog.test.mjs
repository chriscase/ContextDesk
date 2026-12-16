import assert from 'node:assert/strict'
import test from 'node:test'
import { readCatalog, findAnswer } from '../src/catalog.ts'
import { fixtures } from '../src/fixtures.ts'

test('each selected adapter is read once and only in the current space', () => {
  for (const mode of ['desk', 'agent', 'both', 'unknown']) {
    const called = []
    const sources = Object.fromEntries(
      ['desk', 'agent'].map((service) => [
        service,
        (space) => {
          assert.equal(space, 'Personal')
          called.push(service)
          return fixtures[service](space)
        },
      ]),
    )
    const result = readCatalog({ mode, space: 'Personal' }, sources)
    const expected = { desk: ['desk'], agent: ['agent'], both: ['desk', 'agent'], unknown: [] }[mode]
    assert.deepEqual(called, expected)
    assert.deepEqual([...new Set(result.map((entry) => entry.service))], expected)
  }
})

test('wrong-space and unsupported adapter replies never enter a projection', () => {
  const request = { space: 'Personal', mode: 'both' }
  assert.deepEqual(
    readCatalog(request, {
      desk: () => fixtures.desk('Engineering'),
      agent: (space) => ({ ...fixtures.agent(space), version: 99 }),
    }),
    [],
  )
})

test('work and personal queries, titles, passage content, agents and recents are isolated', () => {
  const work = readCatalog({ mode: 'both', space: 'Engineering' }, fixtures)
  const personal = readCatalog({ mode: 'both', space: 'Personal' }, fixtures)
  assert.doesNotMatch(JSON.stringify(personal), /checkout|Atlas|Vega|Copilot|work-01|studio-01|8fa21d/i)
  assert.doesNotMatch(JSON.stringify(work), /Piper|train|packing|itinerary|travel-laptop/i)
  assert.equal(findAnswer(personal, 'How do I get Copilot?'), undefined)
  assert.equal(findAnswer(work, 'When does the train depart?'), undefined)
  assert.equal(
    findAnswer(work, 'How do I activate GITHUB copilot?').data.passages[1].title,
    'Developer onboarding',
  )
  assert.equal(findAnswer(work, 'What does trace 8fa21d say?').data.kind, 'incident')
  assert.equal(findAnswer(personal, 'Train time?').data.kind, 'travel')
  for (const row of [...work, ...personal]) {
    if (row.service === 'desk') {
      assert.equal(findAnswer([...work, ...personal], row.data.question).key, row.key)
      assert.ok(
        row.data.passages.every((item) => item.excerpt && item.title && item.location && item.claim),
      )
    } else {
      assert.doesNotMatch(JSON.stringify(row), /"command"|"path"|"patch"|"token"/)
    }
  }
})

test('repeated IDs collapse within a host and remain distinct across scopes', () => {
  const run = fixtures.agent('Personal').items[0]
  const read = (space, host) =>
    readCatalog(
      { mode: 'agent', space },
      {
        ...fixtures,
        agent: () => ({ space, host, version: 1, items: [run, run] }),
      },
    )
  const records = read('Personal', 'first')
  assert.equal(records.length, 1)
  assert.notEqual(records[0].key, read('Personal', 'other')[0].key)
  assert.notEqual(records[0].key, read('Engineering', 'first')[0].key)
})
