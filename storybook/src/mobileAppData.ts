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
    states: ['Several', 'None', 'One', 'Changed role', 'Removed space', 'Hosted Personal', 'Home', ...signed],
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
    if (state === 'Several' || state === 'Home') return seed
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
  if (page === 'app-browser') return { ...session, browserUsed: state !== 'Code required' }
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
