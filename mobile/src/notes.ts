import type { Scope, Space } from './catalog'

export const noteLimit = 500
export type NoteSource = 'Text' | 'Voice' | 'Photo' | 'Link'
export type SessionNote = Readonly<{
  id: number
  space: Space
  source: NoteSource
  text: string
}>

export function canCapture(scope: Scope) {
  return (
    (scope.mode === 'desk' || scope.mode === 'both') &&
    (scope.space === 'Engineering' || scope.space === 'Personal')
  )
}

// Only this projection is passed to the screen tree. Never add session text to
// service records, model inputs, notifications, URLs or persistent storage.
export function visibleNotes(scope: Scope, notes: readonly SessionNote[]) {
  return canCapture(scope) ? notes.filter((note) => note.space === scope.space) : []
}

export function noteMatches(notes: readonly SessionNote[], query: string) {
  const phrase = query.trim().toLowerCase()
  return phrase ? notes.filter((note) => note.text.toLowerCase().includes(phrase)) : []
}

// IDs increase within a space. Only a reviewed snapshot can consume the next
// slot. Ignore duplicate confirmations and confirmations for a previous space.
export function saveReviewedNote(scope: Scope, notes: readonly SessionNote[], reviewed: SessionNote) {
  if (
    !canCapture(scope) ||
    reviewed.space !== scope.space ||
    reviewed.id !== visibleNotes(scope, notes).length + 1 ||
    !reviewed.text.trim() ||
    reviewed.text.length > noteLimit
  )
    return notes
  const { id, space, source, text } = reviewed
  return [{ id, space, source, text }, ...notes]
}
