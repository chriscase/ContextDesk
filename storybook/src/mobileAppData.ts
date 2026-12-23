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

export const decisionWindow = 5 * 60 * 1000
export function sampleSession() {
  return {
    accounts: [account(work, 'Engineering'), account(home, 'Personal')],
    active: work,
    // Never keep the entered reference or browser code in the session.
    invitation: undefined as { origin: string; manual: boolean; verified: boolean } | undefined,
    remove: undefined as string | undefined,
    blocked: undefined as
      'Device revoked' | 'Session expired' | 'Server incompatible' | 'Permission denied' | undefined,
    workspace: { ...emptyWorkspace(), decisionGrant: 'draft' as DecisionGrant },
    spaces: {} as Record<string, SpaceReview>,
    decisionDeadline: Date.now() + decisionWindow,
    settings: defaultSettings(),
    locked: undefined as undefined | 'Locked' | 'Cancelled unlock',
    notification: undefined as string | undefined,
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
    today: 'POST /v1/research · one invocation only',
    proposed: 'SP-4, SP-6 · approved summaries and ordered turns',
    states: ['Recent', 'None', 'Cached summary', 'Degraded turn', 'Withdrawn thread', ...signed],
  },
  'app-sources': {
    proposed: 'SP-7 · permitted inventory and index freshness',
    states: ['Current', 'Empty', 'Indexing', 'Partial', 'Stale', 'Disconnected', ...signed],
  },
  'app-source': {
    today: 'POST /v1/search · unfiltered keyword search only',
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
const activityStudies = {
  'app-activity': {
    proposed: 'SP-4, SP-9, SP-10, SP-13 · summaries, read position, eligible requests and authorized cases',
    states: ['Unread', 'Empty', 'Partial', 'Duplicate', 'Gap', 'Cached summary', 'Withdrawn link', ...signed],
  },
  'app-request': {
    proposed: 'SP-3, SP-8, SP-10 · device and decision rights, review, receipt and outcome',
    states: [
      'Pending',
      'Blocked',
      'Changed',
      'Expired',
      'Cancelled confirmation',
      'Already answered',
      'Receipt',
      'Unknown outcome',
      ...signed,
    ],
  },
  'app-watchers': {
    today: 'GET /v1/watchers · workspace enablement and watcher state',
    proposed: 'SP-4, SP-7 · approved summaries without arguments or destinations',
    states: ['Enabled', 'Disabled', 'Empty', 'Partial', 'Cached summary', ...signed],
  },
  'app-watcher': {
    today: 'GET /v1/watchers/{watcher_id} · schedule and latest state',
    proposed: 'SP-7, SP-9 · safe status and linked activity. Run now stays on desktop.',
    states: ['Fired', 'Never run', 'Quiet', 'Failed', 'Stale', 'Removed', 'Desktop guidance', ...signed],
  },
  'app-incidents': {
    proposed: 'SP-13, SP-12 · frozen case access and independent evidence checks',
    states: [
      'Frozen',
      'None',
      'Limited excerpts',
      'Fingerprint mismatch',
      'Newer snapshot',
      'Access lost',
      ...signed,
    ],
  },
  'app-trace': {
    proposed: 'SP-12, SP-13 · redacted events and link reasons, separate case permission for brief links',
    states: [
      'Shared trace',
      'No matches',
      'Time only',
      'Uncertain clock',
      'Redacted',
      'Gap',
      'Revision changed',
      ...signed,
    ],
  },
  'app-more': {
    today: 'Local navigation · ' + membership,
    proposed: 'SP-3 · grant-limited destinations',
    states: ['Full list', 'Restricted', 'Local settings only', ...signed],
  },
  'app-status': {
    today: 'GET /health · product, version, protocol and reachability',
    proposed: 'SP-7, SP-9, SP-12 · readiness, operational summaries, imports and coverage',
    states: [
      'Healthy',
      'Unreachable',
      'Incompatible',
      'Degraded',
      'Indexing',
      'Partial import',
      'Coverage gap',
      ...signed,
    ],
  },
  'app-notify': {
    proposed: 'SP-3, SP-9 · per-workspace preference and checks after unlock',
    states: ['Off', 'Permitted', 'OS denied', 'Policy limited', 'Saving', 'Failed', 'Restored', ...signed],
  },
  'app-settings': {
    today: 'Local appearance and app version · GET /health for server version',
    proposed: 'SP-1, SP-3, SP-4 · installation identity, lock policy and offline limits',
    states: [
      'System',
      'Dark',
      'Light',
      'Enlarged',
      'Locked',
      'Cancelled unlock',
      'Required lock',
      'About',
      ...signed,
    ],
  },
  'app-cache': {
    proposed: 'SP-3, SP-4 · scoped policy, summary expiry and invalidation',
    states: [
      'Default off',
      'Prohibited',
      'Empty',
      'Available until',
      'Expired',
      'Cleared',
      'Invalidated',
      ...signed,
    ],
  },
} as const
export type ActivityPage = keyof typeof activityStudies
export const isActivityPage = (id: AppPage): id is ActivityPage => Object.hasOwn(activityStudies, id)
export function owningTab(page: AppPage) {
  if (
    ['app-activity', 'app-request', 'app-watchers', 'app-watcher', 'app-incidents', 'app-trace'].includes(
      page,
    )
  )
    return 'Activity'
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
    today: 'Bearer access stays on the host. No native exchange.',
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
  ...activityStudies,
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
    spaces: Object.fromEntries(
      Object.entries(session.spaces).filter(([, review]) => review.origin !== origin),
    ),
    notification: undefined,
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
  const scope = reviewFor(session)
  const next = updateAccount(session, { ...current, roles: { ...current.roles, [space]: role } })
  return withReview(
    { ...next, workspace: { ...next.workspace, decisionGrant: 'none', grant: false } },
    {
      cache: scope.cache === 'available' ? 'invalidated' : scope.cache,
    },
  )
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
  if (isActivityPage(page)) return reviewActivity(session, page, state)
  if (isWorkspace(page)) {
    if (state === 'Hosted Personal' || state === 'No second index') return { ...seed, active: home }
    if (state === 'Browser') return { ...seed, accounts: [], active: '', browser: true, browserUsed: true }
    const base =
      session.browser && isSearch(page) ? session : session.browser || !session.active ? seed : session
    if (['Offline', 'Cached', 'Cached summary', 'Lease ended'].includes(state)) {
      // A disconnected review never carries live results, evidence or a pending turn.
      const { index, checkingReceipt, retracted } = base.workspace
      const cleared = { ...base, workspace: { ...emptyWorkspace(), index, checkingReceipt, retracted } }
      if (state === 'Lease ended') return withReview(cleared, { cache: 'expired' })
      if (state === 'Cached' || state === 'Cached summary') return withReview(cleared, { cache: 'available' })
      return cleared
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
  decisionGrant: DecisionGrant
}
export function emptyWorkspace(): WorkspaceData {
  return { index: 'Engineering', query: '', turns: [], grant: false, decisionGrant: 'none' }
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
  | { kind: 'skill' | 'private' }
export type WorkspaceProps = ConnectProps & {
  space: Space
  origin: string
  sheet: (sheet: WorkspaceSheet) => void
}

// Per-account activity lives only in the current gallery session. Changing a
// tab or switching away and back cannot recreate a consumed request.
export type RequestKind = 'draft' | 'shared'
export type DecisionGrant = RequestKind | 'none'
export type Verdict = 'Allowed once' | 'Denied'
export type RequestRecord = {
  phase: 'answered' | 'unknown' | 'expired' | 'changed'
  decision?: Verdict
  completed?: boolean
}
export type InboxFilter = 'All' | 'Decisions' | 'Watchers' | 'Incidents' | 'Sync' | 'Receipts'
export type CacheState = 'off' | 'available' | 'prohibited' | 'cleared' | 'expired' | 'invalidated' | 'empty'
export type SpaceReview = {
  origin: string
  readThrough?: string
  filter: InboxFilter
  request: RequestKind
  requests: Partial<Record<RequestKind, RequestRecord>>
  watcher: 'source' | 'index'
  snapshot: '04' | '05'
  caseAccess?: 'Access lost' | 'Limited excerpts' | 'Fingerprint mismatch' | 'None'
  traceAccess?: 'Redacted' | 'No matches' | 'Revision changed'
  watcherPaused?: boolean
  watcherFilter?: string
  notify: boolean
  cache: CacheState
  minutes: 30 | 60
  cacheUntil?: number
}
export function defaultSettings() {
  return { theme: 'System' as 'System' | 'Light' | 'Dark', enlarged: false, lock: true, required: false }
}
export function reviewFor(session: Session): SpaceReview {
  const saved = session.spaces[selection(session)]
  if (saved?.cacheUntil && Date.now() >= saved.cacheUntil)
    return { ...saved, cache: 'expired', cacheUntil: undefined }
  return (
    saved ?? {
      origin: session.active,
      filter: 'All',
      request: 'draft',
      requests: {},
      watcher: 'source',
      snapshot: '04',
      notify: false,
      cache: 'off',
      minutes: 30,
    }
  )
}
export function withReview(session: Session, change: Partial<SpaceReview>): Session {
  const current = reviewFor(session)
  const next = { ...current, ...change }
  if (next.cache !== 'available') next.cacheUntil = undefined
  else if (!current.cacheUntil || current.minutes !== next.minutes) {
    // The sample was refreshed at 09:38 UTC, three minutes before the phone clock.
    const savedAt = current.cacheUntil ? current.cacheUntil - current.minutes * 60000 : Date.now() - 3 * 60000
    next.cacheUntil = savedAt + next.minutes * 60000
  }
  return { ...session, spaces: { ...session.spaces, [selection(session)]: next } }
}
export function hasCase(space: Space, origin: string) {
  return space === 'Engineering' && (origin === work || origin === work + ':8443')
}
export function requestKinds(space: Space, origin: string): RequestKind[] {
  if (space === 'Personal') return []
  return hasCase(space, origin) ? ['draft', 'shared'] : space === 'Company' ? ['draft'] : []
}
export function pendingRequests(session: Session, space: Space, origin: string) {
  if (Date.now() >= session.decisionDeadline) return []
  const review = reviewFor(session)
  return requestKinds(space, origin).filter((kind) => !review.requests[kind])
}
export function requestInfo(session: Session, space: Space, origin: string, kind: RequestKind) {
  const shared = kind === 'shared',
    team = space === 'Company'
  const id = team ? 'DEMO-EQ-19' : shared ? 'DEMO-SH-23' : 'DEMO-DR-17'
  return {
    id,
    shared,
    kind,
    title: team ? 'Equipment receipt' : shared ? 'Shared seat checklist' : 'Copilot seat reminder',
    text: team
      ? 'Keep the original equipment receipt for the monthly cutoff.'
      : shared
        ? 'Check the existing seat request before submitting a second one.'
        : 'Check the Copilot seat request after manager approval.',
    sessionId: team ? 'DESK-19' : shared ? 'DESK-23' : 'DESK-17',
    digest: team ? 'DEMO-EQ-B2' : shared ? 'DEMO-SH-D4' : 'DEMO-DR-A7',
    revision: shared ? 4 : 2,
    scope: selection(session),
    origin,
    space,
  }
}
export type RequestInfo = ReturnType<typeof requestInfo>
export function canAnswer(session: Session, request: RequestInfo) {
  const current = session.accounts.find((account) => account.origin === session.active)
  return (
    !!current &&
    current.space === request.space &&
    !!current.roles[request.space] &&
    request.origin === session.active &&
    request.scope === selection(session) &&
    !session.blocked &&
    !session.browser &&
    !session.locked &&
    request.kind === session.workspace.decisionGrant &&
    (!request.shared || isPermittedAdmin(session)) &&
    pendingRequests(session, request.space, request.origin).includes(request.kind)
  )
}
export function hasSummary(session: Session, page: AppPage) {
  return (
    ['app-home', 'app-history', 'app-memory', 'app-sync', 'app-activity', 'app-watchers'].includes(page) &&
    !session.browser &&
    reviewFor(session).cache === 'available'
  )
}
export function cacheDeadline(minutes: 30 | 60) {
  return minutes === 30 ? '10:08 UTC' : '10:38 UTC'
}
export type ActivitySheet =
  { kind: 'decision'; request: RequestInfo; verdict: Verdict } | { kind: 'clear' | 'about' | 'desktop' }
export type ActivityProps = Omit<WorkspaceProps, 'sheet'> & {
  present: (sheet: ActivitySheet) => void
}

function reviewActivity(session: Session, page: ActivityPage, state: Variant): Session {
  const data = reviewFor(session)
  const preferences = session.settings
  const base = { ...session, locked: undefined, notification: undefined }
  if (state === 'Offline' || state === 'Cached summary') {
    const { checkingReceipt, retracted } = base.workspace
    const cleared = { ...base, workspace: { ...emptyWorkspace(), checkingReceipt, retracted } }
    return state === 'Cached summary' ? withReview(cleared, { cache: 'available' }) : cleared
  }
  if (page === 'app-request') {
    // Only Reset creates a fresh copy of an answered request.
    const previous = data.requests[data.request]
    if (previous) return base
    const demoDecision = data.request === 'shared' && !isPermittedAdmin(session) ? 'Denied' : 'Allowed once'
    const record: RequestRecord | undefined =
      state === 'Expired'
        ? { phase: 'expired' }
        : state === 'Changed'
          ? { phase: 'changed' }
          : state === 'Unknown outcome'
            ? { phase: 'unknown', decision: demoDecision }
            : state === 'Already answered'
              ? { phase: 'answered', decision: 'Denied' }
              : state === 'Receipt'
                ? { phase: 'answered', decision: demoDecision }
                : undefined
    if (record) return withReview(base, { requests: { ...data.requests, [data.request]: record } })
  }
  if (page === 'app-settings') {
    if (state === 'Locked' || state === 'Cancelled unlock') return { ...base, locked: state }
    if (state === 'Required lock')
      return { ...base, settings: { ...preferences, required: true, lock: true } }
    if (state === 'Dark' || state === 'Light' || state === 'System')
      return { ...base, settings: { ...preferences, theme: state } }
    if (state === 'Enlarged') return { ...base, settings: { ...preferences, enlarged: true } }
  }
  if (page === 'app-notify' && state !== 'Saving' && state !== 'Failed')
    return withReview(base, { notify: state === 'Permitted' || state === 'Restored' })
  if (page === 'app-cache') {
    const cache: Partial<Record<Variant, CacheState>> = {
      'Default off': 'off',
      Prohibited: 'prohibited',
      Empty: 'empty',
      'Available until': 'available',
      Expired: 'expired',
      Cleared: 'cleared',
      Invalidated: 'invalidated',
    }
    return withReview(base, { cache: cache[state] ?? data.cache })
  }
  if (page === 'app-incidents') {
    if (
      state === 'Access lost' ||
      state === 'Fingerprint mismatch' ||
      state === 'Limited excerpts' ||
      state === 'None'
    )
      return withReview(base, { caseAccess: state })
    if (state === 'Frozen' || state === 'Newer snapshot') return withReview(base, { caseAccess: undefined })
  }
  if (page === 'app-trace') {
    if (state === 'Redacted' || state === 'No matches' || state === 'Revision changed')
      return withReview(base, { traceAccess: state })
    if (state === 'Shared trace' || state === 'Time only' || state === 'Uncertain clock' || state === 'Gap')
      return withReview(base, { traceAccess: undefined })
  }
  if (page === 'app-watchers' && (state === 'Disabled' || state === 'Enabled'))
    return withReview(base, { watcherPaused: state === 'Disabled' })
  if (page === 'app-activity')
    return withReview(base, { filter: 'All', watcherFilter: undefined, readThrough: undefined })
  return base
}
