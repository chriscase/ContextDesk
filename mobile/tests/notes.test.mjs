import assert from 'node:assert/strict'
import test from 'node:test'
import { noteLimit, noteMatches, saveReviewedNote, visibleNotes } from '../src/notes.ts'

const personal = { space: 'Personal', mode: 'both' }
const engineering = { space: 'Engineering', mode: 'desk' }
const agent = { space: 'Personal', mode: 'agent' }
const snapshot = { space: 'Personal', id: 1, source: 'Voice', text: 'Pick up the blue envelope.' }

test('save only the reviewed text and source metadata, once', () => {
  const draft = { ...snapshot, audio: 'fixture', attachment: 'discard', coordinates: [41, 82] }
  const saved = saveReviewedNote(personal, [], draft)
  draft.text = 'different'
  assert.deepEqual(saved, [snapshot])
  assert.equal(saveReviewedNote(personal, saved, snapshot), saved)
  assert.equal(saveReviewedNote(personal, saved, draft), saved)
})

test('reject changed destination, unavailable service, invalid sequence, empty and oversized notes', () => {
  const current = []
  for (const scope of [engineering, agent, { ...personal, mode: 'unknown' }]) {
    assert.equal(saveReviewedNote(scope, current, snapshot), current)
  }
  for (const invalid of [{ text: ' \n\t' }, { text: 'x'.repeat(noteLimit + 1) }, { id: 0 }, { id: 2 }]) {
    assert.equal(saveReviewedNote(personal, current, { ...snapshot, ...invalid }), current)
  }
  assert.equal(saveReviewedNote(personal, current, { ...snapshot, text: 'x'.repeat(noteLimit) }).length, 1)
})

test('search only the visible space, even with matching local IDs and service changes', () => {
  const work = { ...snapshot, space: 'Engineering', text: 'Pick up the test report.' }
  const saved = saveReviewedNote(engineering, saveReviewedNote(personal, [], snapshot), work)
  assert.deepEqual(visibleNotes(agent, saved), [])
  const mine = visibleNotes({ ...personal, mode: 'desk' }, saved)
  assert.deepEqual(mine, [snapshot])
  assert.deepEqual(noteMatches(mine, '  BLUE ENVELOPE '), [snapshot])
  assert.deepEqual(noteMatches(mine, 'test report'), [])
  assert.deepEqual(noteMatches(mine, '  '), [])
  assert.deepEqual(noteMatches(visibleNotes(engineering, saved), 'pick up'), [work])
})
