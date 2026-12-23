import { fixture } from './Agents'
import type { Page } from './model'
import { brand } from './brand'

export type AppPage = Extract<Page, `app-${string}`>
export type Role = 'Member' | 'Admin'
export type Space = 'Engineering' | 'Company' | 'Personal'
export type Account = {
  origin: string
  name: string
  roles: Partial<Record<Space, Role>>
  space?: Space
  otherDevice: 'active' | 'revoked' | 'none'
}
export const work = 'https://desk.example.com'
export const home = 'https://home.test'
export const reference = 'DEMO-INVITE'
export const browserCode = 'DEMO-ONLY-SEARCH-CODE-01'

export function account(origin: string, space?: Space): Account {
  return {
    origin,
    name: origin === home ? 'Pip Example' : 'Rin Sample',
    roles: origin === home ? { Personal: 'Member' } : { Engineering: 'Member', Company: 'Admin' },
    space,
    otherDevice: origin === home ? 'none' : 'active',
  }
}

export function sampleSession() {
  return {
    accounts: [account(work, 'Engineering'), account(home, 'Personal')],
    active: work,
    // Never keep the entered reference or browser code in the session.
    invitation: undefined as { origin: string; manual: boolean; verified: boolean } | undefined,
    remove: undefined as string | undefined,
    blocked: undefined as
      'Device revoked' | 'Session expired' | 'Server incompatible' | 'Permission denied' | undefined,
    workspace: emptyWorkspace(),
    privateText: '',
    browser: false,
    browserUsed: false,
    invitationUsed: false,
    adding: false,
  }
}
export type Session = ReturnType<typeof sampleSession>
export const useAppSession = fixture(sampleSession())

// A sample address is display data only. Nothing in this chapter sends a request.
export function checkAddress(value: string) {
  const raw = value.trim()
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') return 'Use HTTPS. Plain HTTP cannot connect to a remote server.'
    const host = url.hostname.toLowerCase().replace(/\.$/, '')
    if (/^(localhost|127\.|0\.0\.0\.0|\[::1\]|\[::ffff:7f)/.test(host) || host.endsWith('.localhost'))
      return 'Loopback points to this phone. Use the server’s HTTPS address.'
    if (!/^https:\/\/[^/?#@\\\s]+\/?$/i.test(raw) || url.username || url.password)
      return 'Enter just the HTTPS address and optional port. Remove login details, paths, queries and fragments.'
    if (host !== 'example.com' && !host.endsWith('.example.com') && !host.endsWith('.test'))
      return 'For this example, use desk.example.com or a .test address.'
    return url
  } catch {
    return 'Enter a complete HTTPS address such as https://desk.example.com.'
  }
}

const membership = 'GET /v1/sync/membership · your workspace roles'
const signed = [
  'Loading',
  'Offline',
  'Permission denied',
  'Session expired',
  'Device revoked',
  'Server incompatible',
] as const
const searchCalls = 'POST /v1/search · gateway POST /api/search'
const workspaceStudies = {
  'app-home': {
    today: membership,
    proposed: 'SP-4, SP-6, SP-7, SP-9 · cache, recent work, readiness and activity',
    states: [
      'Recent work',
      'First visit',
      'Partial data',
      'Degraded',
      'Cached',
      'Hosted Personal',
      ...signed,
    ],
  },
  'app-search': {
    today: membership + ' · ' + searchCalls,
    proposed: 'SP-5 · filter before ranking',
    states: [
      'Single',
      'Blank',
      'Compare',
      'Browser',
      'Filtered',
      'Filter unavailable',
      'No second index',
      ...signed,
    ],
  },
  'app-results': {
    today: searchCalls + ' · file, lines, excerpt and score',
    proposed: 'SP-5 · source-filtered results',
    states: ['Hits', 'None', 'Two lists', 'Browser', 'One side failed', 'Access lost mid-search', ...signed],
  },
  'app-passage': {
    today: searchCalls + ' · returned excerpt only',
    proposed: 'SP-5 · check revision, digest and original access',
    states: [
      'Match',
      'Browser',
      'Verified citation',
      'Missing revision',
      'Changed digest',
      'Denied',
      'Unavailable',
      ...signed,
    ],
  },
  'app-ask': {
    today: 'POST /v1/research · one turn, evidence events and degraded flag',
    proposed:
      'SP-5, SP-6, SP-7, SP-8 · verified evidence, cancellation, history, provider status and note review',
    states: [
      'Cited',
      'Blank',
      'In progress',
      'Cancel',
      'Missing citation',
      'Retrieval only',
      'No provider',
      'Follow-up',
      'Late reply',
      ...signed,
    ],
  },
  'app-history': {
    proposed: 'SP-4, SP-6 · approved summaries and ordered turns',
    states: ['Recent', 'None', 'Cached summary', 'Degraded turn', 'Withdrawn thread', ...signed],
  },
  'app-sources': {
    proposed: 'SP-7 · permitted inventory and index freshness',
    states: ['Current', 'Empty', 'Indexing', 'Partial', 'Stale', 'Disconnected', ...signed],
  },
  'app-source': {
    proposed: 'SP-7, SP-5 · source coverage and scoped search',
    states: ['Ready', 'Limited', 'Outdated', 'Failed check', 'Filter unavailable', ...signed],
  },
  'app-skills': {
    proposed: 'SP-7 · permitted playbooks and versions',
    states: ['Available', 'None', 'Version changed', 'Restricted', ...signed],
  },
  'app-memory': {
    today: 'POST /v1/memory/list · saved workspace notes',
    proposed: 'SP-4, SP-8 · approved summaries, candidates and receipts',
    states: ['Saved', 'Empty', 'Drafts', 'List limit reached', 'Cached summary', 'Retracted', ...signed],
  },
  'app-note': {
    today: 'POST /v1/memory/list · saved title and text',
    proposed: 'SP-3, SP-5, SP-8 · device limit, evidence, review and receipt',
    states: [
      'Review',
      'Saved',
      'Blank',
      'Edited',
      'Discard',
      'Changed revision',
      'Publish blocked',
      'Receipt',
      'Outcome unknown',
      ...signed,
    ],
  },
  'app-sync': {
    today: 'POST /v1/sync/changes_since · records, cursor, has_more and server time',
    proposed: 'SP-3, SP-4, SP-8 · grant status, cache lease and pending receipt',
    states: [
      'Current',
      'More pages',
      'Interrupted',
      'Reconnecting',
      'Retracted',
      'Conflict',
      'Cached',
      'Lease ended',
      ...signed,
    ],
  },
} as const
export type WorkspacePage = keyof typeof workspaceStudies
export const isWorkspace = (id: AppPage): id is WorkspacePage => Object.hasOwn(workspaceStudies, id)
export const isSearch = (id: AppPage) => ['app-search', 'app-results', 'app-passage'].includes(id)
export function owningTab(page: AppPage) {
  if (page === 'app-home') return 'Home'
  if (isSearch(page)) return 'Search'
  if (page === 'app-ask' || page === 'app-history') return 'Ask'
  return 'More'
}

export const studies = {
  'app-welcome': {
    today: 'Local setup choices',
    proposed: 'SP-1, SP-2 · verified invitation',
    states: ['First launch', 'Returning', 'Offline', 'Cancelled setup'],
  },
  'app-add-server': {
    today: 'Local validation of a typed HTTPS origin',
    proposed: 'SP-1, SP-2 · owner-issued invitation',
    states: [
      'QR',
      'Manual',
      'Camera denied',
      'Malformed',
      'HTTP refused',
      'Loopback refused',
      'Cancel',
      'Offline',
    ],
  },
  'app-verify': {
    today: 'GET /health · ' + brand + ' and cd.v1. Anonymous GET /v1/sync/membership · 401',
    proposed: 'SP-1 · installation fingerprint',
    states: [
      'Match',
      'Checking',
      'Unreachable',
      'Incompatible version',
      'Wrong product',
      'Access check failed',
      'Redirect refused',
      'Untrusted connection',
      'Fingerprint absent',
      'Fingerprint changed',
      'Offline',
    ],
  },
  'app-sign-in': {
    proposed: 'SP-1, SP-2, SP-3 · trusted confirmation and device grant',
    states: [
      'Invitation',
      'Manual reference',
      'Waiting',
      'Approved',
      'Expired invitation',
      'Already used',
      'Mismatched invitation',
      'Revoked invitation',
      'Cancel',
      'Offline',
      'Session expired',
    ],
  },
  'app-browser': {
    today: 'Gateway only · GET and POST /api/session, GET /api/watch, POST /api/logout',
    states: [
      'Code required',
      'Consumed',
      'No indexes',
      'Active',
      'Replaced',
      'Expired',
      'Signed out',
      'Logout unconfirmed',
      'Loading',
      'Offline',
    ],
  },
  'app-spaces': {
    today: membership,
    proposed: 'SP-3 · limit membership to this device',
    states: ['Several', 'None', 'One', 'Changed role', 'Removed space', 'Hosted Personal', ...signed],
  },
  'app-accounts': {
    today: membership,
    proposed: 'SP-1, SP-3 · independent server connections and renewal',
    states: ['Multiple hosts', 'Empty', 'Same workspace name', 'One unreachable', 'Renewal due', ...signed],
  },
  'app-devices': {
    proposed: 'SP-3, SP-4 · device limits, last use, revocation receipts and offline lease',
    states: ['This phone', 'Other device detail', 'No others', 'Lost', 'Revocation receipt', ...signed],
  },
  'app-access': {
    today: membership,
    proposed: 'SP-3, SP-11 · effective access and permitted roster',
    states: [
      'Current role',
      'Self only',
      'Roster',
      'Restricted grant',
      'Policy unavailable',
      'Role reduced',
      ...signed,
    ],
  },
  'app-sign-out': {
    proposed: 'SP-3, SP-4 · revoke this grant, remove local copies and check the receipt',
    states: [
      'Confirm',
      'Cancel',
      'Acknowledged',
      'Lost reply',
      'Other accounts remain',
      'Last account',
      ...signed,
    ],
  },
  ...workspaceStudies,
} as const satisfies Record<AppPage, { today?: string; proposed?: string; states: readonly string[] }>
export type Variant = (typeof studies)[AppPage]['states'][number]
export const isEntry = (id: AppPage) =>
  ['app-welcome', 'app-add-server', 'app-verify', 'app-sign-in', 'app-browser'].includes(id)

export function updateAccount(session: Session, next: Account): Session {
  return { ...session, accounts: session.accounts.map((item) => (item.origin === next.origin ? next : item)) }
}

export function removeAccount(session: Session, origin: string): Session {
  const accounts = session.accounts.filter((item) => item.origin !== origin)
  return {
    ...session,
    accounts,
    active: origin === session.active ? (accounts[0]?.origin ?? '') : session.active,
    remove: undefined,
    invitation: undefined,
  }
}

export function asRole(session: Session, role: Role): Session {
  const current = session.accounts.find((item) => item.origin === session.active)
  if (!current) return session
  const space = current.space ?? Object.keys(current.roles)[0]
  if (!space || space === 'Personal') return session
  return updateAccount(session, { ...current, roles: { ...current.roles, [space]: role } })
}

// Selecting a review fixture is separate from navigating the handset. Interruptions
// actually remove the affected sample instead of painting over a live account.
export function reviewSession(session: Session, page: AppPage, state: Variant): Session {
  if (
    state === 'Session expired' ||
    state === 'Device revoked' ||
    state === 'Server incompatible' ||
    state === 'Permission denied'
  ) {
    return { ...removeAccount(session, session.active), blocked: state }
  }
  const seed = sampleSession()
  if (isWorkspace(page)) {
    if (state === 'Hosted Personal' || state === 'No second index') return { ...seed, active: home }
    if (state === 'Browser') return { ...seed, accounts: [], active: '', browser: true, browserUsed: true }
    const base =
      session.browser && isSearch(page) ? session : session.browser || !session.active ? seed : session
    if (['Offline', 'Cached', 'Cached summary', 'Lease ended'].includes(state)) {
      // A disconnected review never carries live results, evidence or a pending turn.
      const { index, checkingReceipt, retracted } = base.workspace
      return { ...base, workspace: { ...emptyWorkspace(), index, checkingReceipt, retracted } }
    }
    const workspace = { ...base.workspace, pending: undefined }
    if (page === 'app-search' || page === 'app-results' || page === 'app-passage') {
      workspace.query = ''
      workspace.filter = undefined
      workspace.compare = undefined
      workspace.results = undefined
      workspace.passage = undefined
      workspace.fromHome = false
    }
    if (state === 'Withdrawn thread') workspace.history = []
    if (page === 'app-ask' || state === 'Withdrawn thread') {
      workspace.turns = []
      workspace.evidence = undefined
      workspace.prompt = undefined
    }
    if (page === 'app-note') {
      workspace.checkingReceipt = state === 'Outcome unknown'
      if (state === 'Review') workspace.discarded = false
      if (state === 'Receipt') {
        const current = base.accounts.find((item) => item.origin === base.active)
        const sample = corpus(current?.space ?? 'Engineering', base.active)
        workspace.published = workspace.draft ?? { title: sample.note, text: sample.claims[0] }
        workspace.draft = undefined
        workspace.selectedSaved = workspace.published
        workspace.discarded = true
        workspace.retracted = false
      }
      if (state === 'Publish blocked') workspace.grant = false
    }
    if (state === 'Denied' || state === 'Changed digest' || state === 'Access lost mid-search') {
      workspace.opened = undefined
      workspace.turns = []
      workspace.history = []
      workspace.evidence = undefined
      workspace.prompt = undefined
      workspace.otherDrafts = workspace.otherDrafts?.filter((draft) => !draft.evidence)
      if (workspace.draft?.evidence) {
        workspace.discarded = true
        workspace.draft = undefined
      }
    }
    if (state === 'Retracted') {
      workspace.retracted = true
      workspace.published = undefined
      workspace.selectedSaved = undefined
      workspace.otherSaved = []
    }
    return { ...base, workspace }
  }
  const [desk, personal] = seed.accounts
  if (page === 'app-sign-in')
    return {
      ...session,
      invitationUsed: false,
      invitation: {
        origin: session.invitation?.origin ?? work,
        manual: state === 'Manual reference',
        verified: true,
      },
    }
  if (page === 'app-spaces') {
    if (state === 'None') return { ...seed, accounts: [{ ...desk, roles: {}, space: undefined }, personal] }
    if (state === 'One')
      return { ...seed, accounts: [{ ...desk, roles: { Engineering: 'Member' } }, personal] }
    if (state === 'Changed role')
      return {
        ...seed,
        accounts: [{ ...desk, space: 'Company', roles: { ...desk.roles, Company: 'Member' } }, personal],
      }
    if (state === 'Removed space')
      return { ...seed, accounts: [{ ...desk, space: undefined, roles: { Company: 'Admin' } }, personal] }
    if (state === 'Hosted Personal') return { ...seed, active: home }
    if (state === 'Several') return seed
  }
  if (page === 'app-accounts') {
    if (state === 'Empty') return { ...seed, accounts: [], active: '' }
    if (state === 'Same workspace name')
      return { ...seed, accounts: [desk, account('https://studio.test', 'Engineering')] }
    return seed
  }
  if (page === 'app-access') {
    if (state === 'Roster') return asRole(seed, 'Admin')
    if (state === 'Self only' || state === 'Role reduced') return asRole(seed, 'Member')
  }
  if (page === 'app-devices' && !['Loading', 'Offline'].includes(state)) {
    const otherDevice = state === 'Revocation receipt' ? 'revoked' : state === 'No others' ? 'none' : 'active'
    return updateAccount(seed, { ...desk, otherDevice })
  }
  if (page === 'app-sign-out') {
    if (state === 'Last account') return { ...seed, accounts: [desk] }
    if (state === 'Acknowledged' || state === 'Other accounts remain' || state === 'Lost reply')
      return removeAccount(seed, work)
    return seed
  }
  if (page === 'app-welcome' && state === 'Returning') return seed
  if (page === 'app-browser')
    return {
      ...session,
      accounts: [],
      active: '',
      browserUsed: state !== 'Code required',
      browser: state === 'Active',
    }
  return session
}

export type ConnectProps = {
  page: AppPage
  state: Variant
  session: Session
  current?: Account
  save: (session: Session) => void
  show: (state: Variant) => void
  open: (page: AppPage, state?: Variant) => void
  cancel: () => void
}

// Each sample has its own corpus. Citation numbers refer to one turn or search
// only. Source identity and revision are deliberately separate from the score.
export type Source = 'Confluence' | 'GitHub'
export type Passage = {
  space: Space
  source: Source
  file: string
  lines: string
  excerpt: string
  score: number
  revision: string
}
type Corpus = {
  topic: string
  question: string
  claims: [string, string]
  note: string
  pending: number
  skill: string
  keywords: string[]
  hits: Passage[]
}
export function corpus(space: Space, origin: string): Corpus {
  const hit = (
    source: Source,
    file: string,
    lines: string,
    excerpt: string,
    score: number,
    revision: string,
  ): Passage => ({ space, source, file, lines, excerpt, score, revision })
  if (space === 'Personal')
    return {
      topic: 'Garden',
      question: 'When should I water the herbs?',
      pending: 0,
      note: 'Balcony herbs',
      skill: 'Plan a garden check',
      keywords: ['water', 'herbs', 'garden', 'balcony', 'soil'],
      claims: ['Water the balcony herbs in the early morning.', 'Check the top layer of soil first.'],
      hits: [
        hit(
          'Confluence',
          'Garden notes.md',
          '12–15',
          'Water balcony herbs in the early morning. Check pots again during hot weather.',
          0.89,
          'r4',
        ),
        hit(
          'GitHub',
          'Herb care.md',
          '5–7',
          'Check the top layer of soil before watering herbs. Skip watering if it is still damp.',
          0.78,
          'r2',
        ),
      ],
    }
  if (space === 'Company')
    return {
      topic: 'Equipment',
      question: 'How do I request equipment?',
      pending: 1,
      note: 'Equipment requests',
      skill: 'Check an expense policy',
      keywords: ['expense', 'equipment', 'order', 'receipt', 'purchase', 'approval'],
      claims: [
        'Request equipment in the purchasing portal.',
        'Attach the original receipt before the monthly cutoff.',
      ],
      hits: [
        hit(
          'Confluence',
          'Purchasing guide.md',
          '18–23',
          'Open the purchasing portal for equipment requests. Access to purchases needs manager approval.',
          0.94,
          'r9',
        ),
        hit(
          'GitHub',
          'Expense checklist.md',
          '9–12',
          'Equipment purchases require the original receipt before the monthly cutoff. Check portal access first.',
          0.73,
          'r6',
        ),
      ],
    }
  if (origin !== work && origin !== work + ':8443')
    return {
      topic: 'Studio',
      question: 'How do I book the studio?',
      pending: 0,
      note: 'Studio access',
      skill: 'Prepare a studio visit',
      keywords: ['studio', 'booking', 'visit', 'room', 'pass'],
      claims: ['Reserve a room in the studio calendar.', 'Collect the access pass at reception.'],
      hits: [
        hit(
          'Confluence',
          'Studio calendar.md',
          '4–9',
          'Reserve a room for your studio visit before arrival.',
          0.85,
          'r3',
        ),
        hit(
          'GitHub',
          'Visitor guide.md',
          '15–16',
          'For studio access collect the visitor pass at reception.',
          0.71,
          'r5',
        ),
      ],
    }
  return {
    topic: 'Copilot',
    question: 'How do I get GitHub Copilot access?',
    pending: 2,
    note: 'Software access',
    skill: 'Review an incident handoff',
    keywords: ['copilot', 'access', 'sso', 'seat', 'approval', 'manager', 'onboarding', 'github'],
    claims: [
      'Request a GitHub Copilot seat in Engineering Tools. Your manager approves the request.',
      'After approval, sign in to GitHub with company SSO.',
    ],
    hits: [
      hit(
        'Confluence',
        'Software access.md',
        '34–39',
        'Request a GitHub Copilot seat in Engineering Tools. Your manager must approve the request before the seat is assigned.',
        0.96,
        'r12',
      ),
      hit(
        'GitHub',
        'Developer onboarding.md',
        '81–86',
        'After approval, sign in to GitHub with company SSO. Check the Copilot access banner in your editor.',
        0.88,
        'r7',
      ),
      hit(
        'Confluence',
        'Software access.md',
        '45–47',
        'If Copilot access is pending, check the seat request before submitting another one.',
        0.82,
        'r12',
      ),
      hit(
        'GitHub',
        'Checkout handoff.md',
        '17–20',
        'INC-248 · Trace 8fa21d shows two checkout events 377 ms apart. The order alone cannot establish a cause.',
        0.76,
        'r3',
      ),
    ],
  }
}
export type ResultSet = { space: Space; hits: Passage[] }
export function availableIndexes(browser: boolean, current?: Account): Space[] {
  return browser ? ['Engineering', 'Company'] : (Object.keys(current?.roles ?? {}) as Space[])
}
export function matchIndex(space: Space, origin: string, query: string, filter?: Source): ResultSet {
  const words = query.toLowerCase().match(/[a-z0-9]+/g) ?? []
  const hits = corpus(space, origin)
    .hits.filter((h) => !filter || h.source === filter)
    .filter((h) => {
      const text = [h.file, h.excerpt, h.source].join(' ').toLowerCase()
      return words.some((w) => text.includes(w))
    })
  return { space, hits }
}
export type Turn = { question: string; claims: string[]; citations: Passage[] }
export type Draft = { title: string; text: string; evidence?: Passage }
export type WorkspaceData = {
  index: Space
  query: string
  compare?: Space
  filter?: Source
  results?: ResultSet[]
  passage?: Passage
  opened?: Passage
  fromHome?: boolean
  source?: Source
  turns: Turn[]
  history?: Turn[][]
  prompt?: string
  pending?: string
  evidence?: Passage
  draft?: Draft
  otherDrafts?: Draft[]
  published?: Draft
  otherSaved?: Draft[]
  selectedSaved?: Draft
  receiptCount?: number
  discarded?: boolean
  retracted?: boolean
  checkingReceipt?: boolean
  pageComplete?: boolean
  grant: boolean
}
export function emptyWorkspace(): WorkspaceData {
  return { index: 'Engineering', query: '', turns: [], grant: false }
}
export function selection(s: Session) {
  const current = s.accounts.find((a) => a.origin === s.active)
  return JSON.stringify([s.active, current?.name, current?.space, s.browser, s.blocked])
}
export function isPermittedAdmin(s: Session) {
  const current = s.accounts.find((a) => a.origin === s.active)
  const space = current?.space
  return (
    !!space &&
    space !== 'Personal' &&
    current.roles[space] === 'Admin' &&
    s.workspace.grant &&
    !s.blocked &&
    !s.browser
  )
}
export type WorkspaceSheet =
  | { kind: 'passage'; hit: Passage; cited: boolean }
  | { kind: 'publish'; draft: Draft }
  | { kind: 'activity' | 'skill' | 'private' }
export type WorkspaceProps = ConnectProps & {
  space: Space
  origin: string
  sheet: (sheet: WorkspaceSheet) => void
}
