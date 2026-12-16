// Fixture adapters expose read projections only. Each configuration owns a fresh
// projection. No global "current answer" or run cache is shared between hosts.
export type Service = 'desk' | 'agent'
export type Mode = Service | 'both'
export type Space = 'Engineering' | 'Personal'
export type Scope = Readonly<{ mode: Mode; space: Space }>
export type Passage = {
  title: string
  location: string
  excerpt: string
  claim: string
}
export type Answer = {
  id: string
  title: string
  question: string
  keywords: string[]
  summary: string
  passages: Passage[]
  kind: 'guide' | 'incident' | 'travel' | 'note'
}
export type Run = {
  id: number
  agent: string
  title: string
  summary: string
  state: 'Paused' | 'Complete' | 'Running'
  steps: { label: string; time?: string }[]
}
type Projection<T> = { version: number; space: Space; host: string; items: T[] }
export type Sources = {
  desk: (space: Space) => Projection<Answer>
  agent: (space: Space) => Projection<Run>
}

export type Entry =
  | { key: string; service: 'desk'; host: string; data: Answer }
  | { key: string; service: 'agent'; host: string; data: Run }

export function readCatalog(scope: Scope, sources: Sources): Entry[] {
  const records = new Map<string, Entry>()
  const key = (service: Service, host: string, id: string | number) =>
    JSON.stringify([scope.space, service, host, id])

  if (scope.mode === 'desk' || scope.mode === 'both') {
    const { version, host, space, items } = sources.desk(scope.space)
    if (version === 1 && space === scope.space && host) {
      for (const data of items) {
        const id = key('desk', host, data.id)
        records.set(id, { key: id, service: 'desk', host, data })
      }
    }
  }
  if (scope.mode === 'agent' || scope.mode === 'both') {
    const { version, host, space, items } = sources.agent(scope.space)
    if (version === 1 && space === scope.space && host) {
      for (const data of items) {
        const id = key('agent', host, data.id)
        records.set(id, { key: id, service: 'agent', host, data })
      }
    }
  }
  return [...records.values()]
}

export type DeskEntry = Extract<Entry, { service: 'desk' }>
export type AgentEntry = Extract<Entry, { service: 'agent' }>

// Offline lookup deliberately returns no match for unknown questions.
export function findAnswer(records: Entry[], query: string): DeskEntry | undefined {
  const words = new Set(query.toLowerCase().match(/[a-z0-9]+/g))
  let score = 0
  let result: DeskEntry | undefined
  for (const record of records) {
    if (record.service !== 'desk') continue
    const matches = record.data.keywords.filter((word) => words.has(word)).length
    if (matches > score) {
      score = matches
      result = record
    }
  }
  return result
}
