import { Fragment, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock3,
  Fingerprint,
  Globe,
  House,
  Info,
  KeyRound,
  Layers3,
  LockKeyhole,
  LogOut,
  Monitor,
  Plus,
  QrCode,
  ScanLine,
  Server,
  ShieldCheck,
  Smartphone,
  Tablet,
  UserRound,
  Users,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { Mark } from './ui'
import { brand } from './brand'
import {
  account,
  browserCode,
  checkAddress,
  home,
  isPermittedAdmin,
  reference,
  removeAccount,
  updateAccount,
  work,
  type Account,
  type ConnectProps,
  type Space,
  type Variant,
} from './mobileAppData'

type Signed = ConnectProps & { current: Account }

export function Heading({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <div className="ma-heading">
      <div className="ma-kicker">{label}</div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  )
}

export function Message({
  id,
  icon: Icon = Info,
  children,
  warn = false,
}: {
  id?: string
  icon?: LucideIcon
  children: ReactNode
  warn?: boolean
}) {
  return (
    <div id={id} role="status" className={warn ? 'ma-note ma-warn' : 'ma-note'}>
      <Icon />
      <span>{children}</span>
    </div>
  )
}

// Let enlarged addresses break on domain boundaries before splitting a label.
export function Origin({ value }: { value: string }) {
  if (!value.startsWith('https://')) return value
  return value.split(/(?<=\/\/|\.)/).map((piece, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {piece}
    </Fragment>
  ))
}

export function Line({
  icon: Icon,
  title,
  detail,
  children,
}: {
  icon: LucideIcon
  title: string
  detail?: string
  children?: ReactNode
}) {
  return (
    <div className="ma-line">
      <Icon />
      <span>
        <b>
          <Origin value={title} />
        </b>
        {detail && (
          <small>
            <Origin value={detail} />
          </small>
        )}
      </span>
      {children}
    </div>
  )
}

export type MenuItem = {
  icon: LucideIcon
  title: string
  detail?: string
  run: () => void
  badge?: string
}

// Workspace lists distinguish similar titles by including the detail in the
// name. In the inbox the title identifies the event and the detail can change.
export function Row({
  icon,
  title,
  detail,
  run,
  badge,
  describeDetail,
}: MenuItem & { describeDetail?: boolean }) {
  return (
    <button
      className="ma-menu mw-row"
      aria-label={describeDetail ? title : undefined}
      aria-description={describeDetail ? [detail, badge].filter(Boolean).join(' ') || undefined : undefined}
      onClick={run}
    >
      <Line icon={icon} title={title} detail={detail}>
        {badge && <span className="ma-badge">{badge}</span>}
        <ChevronRight />
      </Line>
    </button>
  )
}

export function Outcome({
  title,
  children,
  action,
  next,
  icon: Icon = CircleAlert,
  success = false,
}: {
  title: string
  children: ReactNode
  action: string
  next: () => void
  icon?: LucideIcon
  success?: boolean
}) {
  return (
    <div className="ma-outcome">
      <div className={'ma-stamp ' + (success ? 'ma-good' : 'ma-warning')}>
        <Icon />
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      <button className="ma-primary" onClick={next}>
        {action}
        <ArrowRight />
      </button>
    </div>
  )
}

function Welcome({ open, show, state, session, save }: ConnectProps) {
  const returning = state === 'Returning' || (state === 'Cancelled setup' && session.accounts.length > 0)
  function begin(browser: boolean) {
    save({
      ...session,
      adding: returning && !browser,
      invitation: undefined,
      ...(state === 'First launch' ? { accounts: [], active: '' } : {}),
    })
    open(browser ? 'app-browser' : 'app-add-server')
  }
  return (
    <div className="ma-welcome">
      <div className="ma-constellation" aria-hidden="true">
        <svg viewBox="0 0 320 184" fill="none" stroke="currentColor">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <ellipse
              key={i}
              cx="160"
              cy="92"
              rx={98 + i * 6}
              ry={62 - i * 4}
              transform={'rotate(' + (-36 + i * 12) + ' 160 92)'}
            />
          ))}
          <circle cx="160" cy="92" r="80" strokeDasharray="2 7" />
        </svg>
        <span>
          <Mark />
        </span>
        <span>
          <Server />
        </span>
        <span>
          <BookOpen />
        </span>
        <span>
          <ShieldCheck />
        </span>
      </div>
      <Heading label={returning ? 'Welcome back' : 'Welcome'} title="Your workspace on the go">
        Connect to your {brand} server to find answers and check the sources behind them.
      </Heading>
      {state === 'Cancelled setup' && <Message>Setup cancelled. Your connections are unchanged.</Message>}
      {state === 'Offline' && (
        <Message icon={WifiOff} warn>
          Connect to the internet to add a server.
        </Message>
      )}
      <div className="ma-actions">
        <button className="ma-primary" disabled={state === 'Offline'} onClick={() => begin(false)}>
          <Plus />
          Add a server
        </button>
        {state === 'Offline' && (
          <button className="ma-secondary" onClick={() => show('First launch')}>
            Retry
          </button>
        )}
        {returning && (
          <button className="ma-secondary" onClick={() => open('app-accounts')}>
            View accounts
          </button>
        )}
        <button className="ma-link" disabled={state === 'Offline'} onClick={() => begin(true)}>
          <Globe />
          Use browser search
        </button>
      </div>
      <small>
        <LockKeyhole />
        Your server controls access.
      </small>
    </div>
  )
}

const invalidAddresses: Partial<Record<Variant, string>> = {
  Malformed: 'desk.example.com',
  'HTTP refused': 'http://desk.test',
  'Loopback refused': 'https://localhost',
}

function AddServer({ session, state, save, open, show, cancel }: ConnectProps) {
  const example = invalidAddresses[state]
  const [input, setInput] = useState(example ?? '')
  const [error, setError] = useState(example ? String(checkAddress(example)) : '')
  const scan = state === 'QR'
  const connected = new Set(session.adding ? session.accounts.map((item) => item.origin) : [])
  let nextHost = !connected.has(work) ? work : !connected.has(home) ? home : 'https://studio.test'
  for (let n = 2; connected.has(nextHost); n++) nextHost = 'https://studio' + n + '.test'
  function verify(origin: string, manual: boolean) {
    if (connected.has(origin)) {
      setError('This server is already connected. Choose it in Servers and accounts.')
      return
    }
    save({ ...session, invitationUsed: false, invitation: { origin, manual, verified: false } })
    open('app-verify')
  }
  return (
    <>
      <Heading label="Connect · 1 of 3" title="Add a server">
        {scan
          ? 'Ask the server owner for an invitation. Use its QR code or enter the address.'
          : 'Enter the address provided by the server owner.'}
      </Heading>
      {scan ? (
        <>
          <div className="ma-viewfinder" aria-label="Simulated camera view" role="img">
            <div>
              <ScanLine />
              <QrCode />
            </div>
            <span>Sample invitation</span>
          </div>
          <button className="ma-primary" onClick={() => verify(nextHost, false)}>
            <ScanLine />
            Scan sample QR
          </button>
          <button className="ma-link" onClick={() => show('Manual')}>
            Type an address
          </button>
          <button className="ma-link" onClick={() => show('Camera denied')}>
            Decline camera access
          </button>
        </>
      ) : (
        <form
          className="ma-stack"
          onSubmit={(e) => {
            e.preventDefault()
            const result = checkAddress(input)
            if (typeof result === 'string') setError(result)
            else verify(result.origin, true)
          }}
        >
          {state === 'Camera denied' && <Message>Camera access declined. Enter the address instead.</Message>}
          <label>
            HTTPS address
            <input
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={nextHost}
              value={input}
              aria-invalid={!!error}
              aria-describedby={error ? 'ma-address-error ma-address-help' : 'ma-address-help'}
              onChange={(e) => {
                setInput(e.target.value)
                setError('')
              }}
            />
          </label>
          <small id="ma-address-help">
            Use <Origin value={nextHost} /> for this example.
          </small>
          {error && (
            <Message id="ma-address-error" warn>
              {error}
            </Message>
          )}
          <button className="ma-primary" disabled={!input.trim()}>
            Check server
            <ArrowRight />
          </button>
          <button type="button" className="ma-link" onClick={() => show('QR')}>
            Use a QR code
          </button>
        </form>
      )}
      <button className="ma-link" onClick={cancel}>
        Cancel
      </button>
    </>
  )
}

const hostErrors: Partial<Record<Variant, [string, string]>> = {
  Unreachable: ['Server unreachable', 'Check your connection and try the address again.'],
  'Incompatible version': [
    'Incompatible version',
    'This server does not support cd.v1. Ask the owner about an update.',
  ],
  'Wrong product': ['Not a ' + brand + ' server', 'The product did not match. Check the owner’s address.'],
  'Access check failed': [
    'Access check failed',
    'The server did not require sign-in as expected. Contact the owner.',
  ],
  'Redirect refused': [
    'Redirect refused',
    'We stayed at the original address. Ask the owner for the final HTTPS address.',
  ],
  'Untrusted connection': [
    'Untrusted connection',
    'The secure connection could not be verified. Check with the owner.',
  ],
  'Fingerprint absent': [
    'Identity unavailable',
    'This server has no installation fingerprint. Ask the owner about browser search.',
  ],
  'Fingerprint changed': [
    'Server identity changed',
    'The fingerprint has changed. Check with the owner and request a new invitation.',
  ],
}

function Verify({ state, session, save, open, show, cancel }: ConnectProps) {
  const [matched, match] = useState(false)
  const invitation = session.invitation ?? { origin: work, manual: false, verified: false }
  const error = hostErrors[state]
  if (error)
    return (
      <>
        <Outcome
          title={error[0]}
          action={state === 'Unreachable' ? 'Try again' : 'Edit address'}
          next={() => {
            if (state === 'Unreachable') show('Match')
            else {
              save({ ...session, invitation: undefined })
              open('app-add-server', 'Manual')
            }
          }}
        >
          {invitation.origin} · {error[1]}
        </Outcome>
        {state === 'Fingerprint absent' && (
          <button
            className="ma-link"
            onClick={() => {
              save({ ...session, invitation: undefined })
              open('app-browser')
            }}
          >
            Use private browser search
          </button>
        )}
        <button className="ma-link" onClick={cancel}>
          Cancel
        </button>
      </>
    )
  if (state === 'Checking')
    return (
      <Outcome icon={Clock3} title="Checking server" action="Show result" next={() => show('Match')}>
        Checking product and access at {invitation.origin}. No credentials sent.
      </Outcome>
    )
  return (
    <>
      <Heading label="Connect · 2 of 3" title="Verify this server">
        Compare the address and fingerprint with the ones on your trusted desktop.
      </Heading>
      <div className="ma-identity">
        <Fingerprint />
        <strong>
          <Origin value={invitation.origin} />
        </strong>
        <small>Installation fingerprint</small>
        <code>{invitation.origin === home ? 'DEMO · 30AE C731' : 'DEMO · C4D7 8A21'}</code>
      </div>
      <div className="ma-card">
        <Line icon={Server} title={brand} detail="Sample version 1.0 · cd.v1">
          <Check />
        </Line>
        <Line icon={LockKeyhole} title="Sign-in required">
          <Check />
        </Line>
      </div>
      <button className="ma-check" role="checkbox" aria-checked={matched} onClick={() => match(!matched)}>
        <span>{matched && <Check />}</span>Address and fingerprint match
      </button>
      <button
        className="ma-primary"
        disabled={!matched}
        onClick={() => {
          save({ ...session, invitation: { ...invitation, verified: true } })
          open('app-sign-in', invitation.manual ? 'Manual reference' : 'Invitation')
        }}
      >
        Confirm server
        <ArrowRight />
      </button>
      <button className="ma-link" onClick={cancel}>
        Cancel
      </button>
    </>
  )
}

const invitationErrors: Partial<Record<Variant, string>> = {
  'Expired invitation': 'Invitation expired',
  'Already used': 'Invitation already used',
  'Mismatched invitation': 'Invitation does not match',
  'Revoked invitation': 'Invitation revoked',
}
function SignIn({ state, session, save, show, open, cancel }: ConnectProps) {
  const [input, setInput] = useState('')
  const pending = session.invitation
  const invited = account(pending?.origin ?? work)
  const failure =
    invitationErrors[state] ??
    (!pending && session.invitationUsed ? invitationErrors['Already used'] : undefined)
  if (failure || (pending && !pending.verified))
    return (
      <>
        <Outcome
          title={failure ?? 'Verify the server first'}
          action="Start again"
          next={() => {
            save({ ...session, invitation: undefined })
            open('app-add-server')
          }}
        >
          No new access was granted. Ask the owner for a fresh invitation.
        </Outcome>
        <button className="ma-link" onClick={cancel}>
          Cancel
        </button>
      </>
    )
  function finish() {
    const accounts = [...session.accounts.filter((item) => item.origin !== invited.origin), invited]
    save({
      ...session,
      accounts,
      active: invited.origin,
      invitation: undefined,
      invitationUsed: true,
      adding: false,
    })
    open('app-spaces', invited.origin === home ? 'Hosted Personal' : 'Several')
  }
  if (state === 'Approved')
    return (
      <Outcome icon={CircleCheck} success title="Device approved" action="Choose workspace" next={finish}>
        {invited.name} can now use this phone on {invited.origin}.
      </Outcome>
    )
  return (
    <>
      {state === 'Manual reference' ? (
        <>
          <Heading label="Connect · 3 of 3" title="Enter invitation">
            Use the invitation for {invited.origin}.
          </Heading>
          <form
            className="ma-stack"
            onSubmit={(e) => {
              e.preventDefault()
              show(input.trim() === reference ? 'Invitation' : 'Mismatched invitation')
            }}
          >
            <label>
              Invitation reference
              <input
                value={input}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setInput(e.target.value)}
              />
            </label>
            <small>Sample reference · {reference}</small>
            <button className="ma-primary" disabled={!input.trim()}>
              Review invitation
              <ArrowRight />
            </button>
          </form>
        </>
      ) : state === 'Waiting' ? (
        <>
          <Heading label="Connect · 3 of 3" title="Waiting for approval">
            Match these words on your trusted desktop, then approve the request there.
          </Heading>
          <div className="ma-identity">
            <Clock3 />
            <code>DEMO · MINT SKY</code>
            <small>{invited.origin}</small>
          </div>
          <Message>Only approve a request for this phone. The invitation expires in 5 minutes.</Message>
          <button className="ma-primary" onClick={() => show('Approved')}>
            Check approval
          </button>
        </>
      ) : (
        <>
          <Heading label="Connect · 3 of 3" title="Review invitation">
            Check the account and what this phone will be able to do.
          </Heading>
          <div className="ma-card">
            <Line icon={UserRound} title={invited.name} detail={invited.origin} />
            {Object.entries(invited.roles).map(([space, role]) => (
              <Line key={space} icon={Layers3} title={space}>
                <span className="ma-badge">{role}</span>
              </Line>
            ))}
          </div>
          <Message icon={ShieldCheck}>
            Read and search only on this device. Even an admin needs separate permission for changes.
          </Message>
          <Line icon={Clock3} title="Single use" detail="Expires in 5 minutes" />
          <button className="ma-primary" onClick={() => show('Waiting')}>
            Request access
            <ArrowRight />
          </button>
        </>
      )}
      <button className="ma-link" onClick={cancel}>
        Cancel
      </button>
    </>
  )
}

function BrowserAccess({ state, session, save, show, cancel, open }: ConnectProps) {
  const [input, setInput] = useState('')
  const [bad, invalid] = useState(false)
  const messages: Partial<Record<Variant, string>> = {
    Consumed: 'This code was used. Get a new one from the private terminal.',
    Replaced: 'Another session replaced this one. This view has been cleared.',
    Expired: 'Your 30-minute session expired. The results are cleared.',
    'Signed out': 'Signed out across the shared browser tabs.',
    'Logout unconfirmed':
      'This view is clear. Close the browser and revoke the session from the private terminal.',
  }
  const inBrowser = state === 'Active' || state === 'No indexes'
  return (
    <>
      <Heading label="Private browser" title={inBrowser ? 'Browser connected' : 'Browser search'}>
        {inBrowser
          ? 'Read-only keyword search for one operator.'
          : 'Use the private gateway on your browser. This will not enroll your phone.'}
      </Heading>
      {inBrowser ? (
        <>
          <div className="ma-card">
            <Line icon={Globe} title="Index host" detail={work} />
            {state === 'Active' ? (
              <Line icon={Layers3} title="Engineering">
                <span className="ma-badge">Member</span>
              </Line>
            ) : (
              <Message warn>No indexes are available. Ask the server owner about access.</Message>
            )}
          </div>
          <Message icon={Clock3}>
            This browser session ends in 30 minutes and cannot renew. Signing out affects all shared tabs.
          </Message>
          {state === 'Active' && (
            <button className="ma-primary" onClick={() => open('app-search', 'Browser')}>
              Search indexes
              <ArrowRight />
            </button>
          )}
          <button
            className="ma-secondary"
            onClick={() => {
              save({ ...session, browser: false })
              show('Signed out')
            }}
          >
            Sign out of browser
          </button>
        </>
      ) : messages[state] ? (
        <>
          <Message warn={state !== 'Signed out'}>{messages[state]}</Message>
          <button
            className="ma-secondary"
            onClick={() => {
              save({ ...session, browserUsed: false })
              show('Code required')
            }}
          >
            Use a new sample code
          </button>
        </>
      ) : (
        <form
          className="ma-stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (input.trim() !== browserCode) {
              invalid(true)
              return
            }
            if (session.browserUsed) return show('Consumed')
            save({ ...session, browserUsed: true, browser: true })
            show('Active')
          }}
        >
          <label>
            One-use browser code
            <input
              autoComplete="off"
              spellCheck={false}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                invalid(false)
              }}
            />
          </label>
          <small>Enter the 24-character code from the private terminal within five minutes.</small>
          {bad && <Message warn>Use the sample code for this preview.</Message>}
          <button
            type="button"
            className="ma-secondary"
            onClick={() => {
              setInput(browserCode)
              invalid(false)
            }}
          >
            <KeyRound />
            Fill sample code
          </button>
          <button className="ma-primary" disabled={!input.trim()}>
            Start browser session
          </button>
        </form>
      )}
      <button className="ma-link" onClick={cancel}>
        Back to welcome
      </button>
    </>
  )
}

const spaceIcons = { Engineering: Layers3, Company: Building2, Personal: House }
function Spaces({ state, session, current, save, open }: Signed) {
  const [selected, select] = useState<Space | undefined>(current.space)
  const names = Object.keys(current.roles) as Space[]
  return (
    <>
      <Heading label="Workspaces" title="Choose workspace">
        {!current.space && (
          <>
            {current.name} · <Origin value={current.origin} />
          </>
        )}
      </Heading>
      {state === 'Changed role' && (
        <Message>Your role in Company changed to Member. Previous permissions are cleared.</Message>
      )}
      {state === 'Removed space' && (
        <Message>Your previous workspace is no longer available. Its local data was removed.</Message>
      )}
      {names.length ? (
        <>
          <div className="ma-stack" role="group" aria-label="Available workspaces">
            {names.map((name) => (
              <button
                key={name}
                className="ma-option"
                aria-pressed={selected === name}
                onClick={() => select(name)}
              >
                <Line
                  icon={spaceIcons[name]}
                  title={name}
                  detail={
                    name === 'Personal'
                      ? 'Private server'
                      : name === 'Company'
                        ? 'Organization'
                        : 'Team workspace'
                  }
                >
                  <span className="ma-badge">{current.roles[name]}</span>
                  {selected === name && <CircleCheck />}
                </Line>
              </button>
            ))}
          </div>
          <Message icon={LockKeyhole}>
            {selected === 'Personal'
              ? 'This hosted space excludes device-only notes.'
              : 'Changing workspace clears the previous view and its drafts.'}
          </Message>
          <button
            className="ma-primary"
            disabled={!selected}
            onClick={() => {
              if (!selected || !current.roles[selected]) return
              save(updateAccount(session, { ...current, space: selected }))
              open('app-home')
            }}
          >
            {selected ? 'Open ' + selected : 'Choose a workspace'}
            <ArrowRight />
          </button>
          {current.space && (
            <button className="ma-link" onClick={() => open('app-access')}>
              Workspace access
            </button>
          )}
        </>
      ) : (
        <>
          <Message warn>No workspaces available. Ask the owner about membership.</Message>
          <button
            className="ma-primary"
            onClick={() => {
              save(updateAccount(session, account(current.origin)))
              open('app-spaces')
            }}
          >
            Refresh membership
          </button>
          <button className="ma-link" onClick={() => open('app-sign-out')}>
            Sign out
          </button>
        </>
      )}
      <button className="ma-link" onClick={() => open('app-accounts')}>
        Switch server
      </button>
    </>
  )
}

function Accounts({ state, session, save, open, show, current }: ConnectProps) {
  return (
    <>
      <Heading label="Connections" title="Servers and accounts">
        Each server has its own sign-in and workspace access.
      </Heading>
      {session.accounts.length === 0 && (
        <Message>No servers on this phone. Add one with a new invitation.</Message>
      )}
      {session.accounts.map((item) => {
        const active = item.origin === session.active
        const down = !active && state === 'One unreachable'
        const renewal = active && state === 'Renewal due'
        return (
          <div className="ma-card" key={item.origin}>
            <button
              className="ma-menu"
              disabled={down || renewal}
              aria-current={active ? 'true' : undefined}
              onClick={() => {
                save({ ...session, active: item.origin, remove: undefined, invitation: undefined })
                open('app-spaces', item.origin === home ? 'Hosted Personal' : 'Several')
              }}
            >
              <Line
                icon={Server}
                title={item.origin}
                detail={[item.name, item.space].filter(Boolean).join(' · ')}
              >
                <ChevronRight />
              </Line>
            </button>
            <div className="ma-row">
              <span className="ma-badge">
                {down ? 'Unreachable' : renewal ? 'Renewal due' : active ? 'Active' : 'Signed in'}
              </span>
              {down || renewal ? (
                <button className="ma-link" onClick={() => show('Multiple hosts')}>
                  {down ? 'Retry' : 'Renew access'}
                </button>
              ) : (
                <button
                  className="ma-link"
                  aria-label={'Remove ' + item.origin}
                  onClick={() => {
                    save({ ...session, remove: item.origin })
                    open('app-sign-out')
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        )
      })}
      <button
        className={current ? 'ma-secondary' : 'ma-primary'}
        onClick={() => {
          save({ ...session, adding: true, invitation: undefined })
          open('app-add-server')
        }}
      >
        <Plus />
        Add a server
      </button>
      {current && (
        <>
          <button className="ma-menu" onClick={() => open('app-devices')}>
            <Smartphone />
            Devices
            <ChevronRight />
          </button>
          <button className="ma-menu" onClick={() => open('app-sign-out')}>
            <LogOut />
            Sign out
            <ChevronRight />
          </button>
        </>
      )}
    </>
  )
}

export function DeviceDetail({
  current,
  state,
  show,
  desktop,
  close,
}: Pick<Signed, 'current' | 'state' | 'show'> & { desktop: () => void; close: () => void }) {
  return (
    <div className="ma-stack">
      <h3 id="mp-caption">Travel tablet</h3>
      <p>
        {current.name} · <Origin value={current.origin} />
      </p>
      <div className="ma-card">
        <Line icon={Clock3} title="Last used" detail="Yesterday · 17:12 UTC" />
        <Line icon={ShieldCheck} title="Read-only access" detail="No permission to publish" />
      </div>
      {state === 'Lost' ? (
        <>
          <Message icon={Monitor}>
            On a trusted desktop or server, match the label and last use, revoke this device and check the
            receipt. Repeat for every server.
          </Message>
          <button className="ma-secondary" onClick={desktop}>
            <Monitor />
            Preview desktop step
          </button>
        </>
      ) : (
        <button className="ma-secondary" onClick={() => show('Lost')}>
          Lost this device?
        </button>
      )}
      <button className="ma-link" onClick={close}>
        Back to devices
      </button>
    </div>
  )
}

function Devices({ current, open, show, session }: Signed) {
  const revoked = current.otherDevice === 'revoked'
  return (
    <>
      <Heading label="Account" title="Devices">
        {!current.space && (
          <>
            {current.name} · <Origin value={current.origin} />
          </>
        )}
      </Heading>
      <div className="ma-card">
        <Line icon={Smartphone} title="This phone" detail="Last used now">
          <span className="ma-badge">Active</span>
        </Line>
        <Line
          icon={ShieldCheck}
          title={isPermittedAdmin(session) ? 'Shared publication permitted' : 'Read-only access'}
          detail="Renewal requires this device"
        />
      </div>
      <h3>Other devices</h3>
      {revoked ? (
        <Message icon={CheckCircle2}>
          Travel tablet revoked on the trusted desktop. Receipt DEMO-04 · 17:24 UTC. Offline copies expire
          with their lease.
        </Message>
      ) : current.otherDevice === 'none' ? (
        <Message>No other devices are connected.</Message>
      ) : (
        <button className="ma-option" aria-haspopup="dialog" onClick={() => show('Other device detail')}>
          <Line icon={Tablet} title="Travel tablet" detail="Last used yesterday · 17:12 UTC">
            <ChevronRight />
          </Line>
        </button>
      )}
      <button className="ma-secondary" onClick={() => open('app-sign-out')}>
        <LogOut />
        Sign out here
      </button>
      <button className="ma-link" onClick={() => open('app-accounts')}>
        Servers and accounts
      </button>
    </>
  )
}

function Access({ current, state, open, session }: Signed) {
  const role = current.space && current.roles[current.space]
  const limited = state === 'Restricted grant'
  const unknown = state === 'Policy unavailable'
  return (
    <>
      <Heading label="Workspace access" title={current.space ?? 'Choose a workspace'}>
        Roles apply to a single workspace. This device can have fewer permissions.
      </Heading>
      {state === 'Role reduced' && (
        <Message warn>Role reduced to Member. The roster and pending decisions are cleared.</Message>
      )}
      <div className="ma-card">
        <Line icon={UserRound} title={current.name} detail="Your role">
          <span className="ma-badge">{role}</span>
        </Line>
        <Line
          icon={ShieldCheck}
          title="This phone"
          detail={
            unknown
              ? 'Policy unavailable'
              : limited
                ? 'Read summaries only'
                : isPermittedAdmin(session)
                  ? 'Read, search and review shared publication'
                  : 'Read and search · no publishing'
          }
        />
      </div>
      {unknown ? (
        <Message warn>Check the server policy before continuing. Protected actions are unavailable.</Message>
      ) : role === 'Admin' && !limited ? (
        <>
          <h3>Permitted members</h3>
          <div className="ma-card">
            <Line icon={Users} title="Sol Example" detail="Member" />
            <Line icon={Users} title="Kit Sample" detail="Member" />
          </div>
          <small>Manage roles on the trusted desktop.</small>
        </>
      ) : (
        <Message icon={LockKeyhole}>Only your own role is available here.</Message>
      )}
      <button className="ma-secondary" onClick={() => open('app-spaces')}>
        Choose workspace
      </button>
    </>
  )
}

function SignOut({ session, save, state, show, open, cancel }: ConnectProps) {
  const item = session.accounts.find((a) => a.origin === (session.remove ?? session.active))
  const offline = state === 'Offline'
  const unconfirmed = state === 'Lost reply'
  if (unconfirmed || state === 'Acknowledged' || state === 'Other accounts remain')
    return (
      <Outcome
        title={unconfirmed ? 'Cleared on this phone' : 'Signed out'}
        success={!unconfirmed}
        icon={unconfirmed ? WifiOff : CircleCheck}
        action={session.accounts.length ? 'View remaining accounts' : 'Back to welcome'}
        next={() => open(session.accounts.length ? 'app-accounts' : 'app-welcome')}
      >
        {unconfirmed
          ? 'Remote revocation is unconfirmed. Revoke this phone on the trusted desktop or server.'
          : 'The server confirmed revocation. Local copies are cleared.'}
      </Outcome>
    )
  if (!item)
    return (
      <Outcome title="Already signed out" action="View accounts" next={() => open('app-accounts')}>
        This connection is no longer available.
      </Outcome>
    )
  return (
    <>
      <Heading label="This phone" title="Sign out?">
        Remove the selected account and its workspace data from this phone.
      </Heading>
      <div className="ma-card">
        <Line icon={Server} title={item.origin} detail={item.name} />
      </div>
      <Message icon={offline ? WifiOff : LockKeyhole} warn={offline}>
        {offline
          ? 'Offline. You can clear this phone now. Confirm revocation separately on the trusted host.'
          : 'Clear local access, drafts, notifications and cached summaries. ' +
            (session.accounts.length > 1 ? 'Other accounts stay signed in.' : 'This is your last account.')}
      </Message>
      <button
        className="ma-primary"
        onClick={() => {
          save(removeAccount(session, item.origin))
          show(offline ? 'Lost reply' : 'Acknowledged')
        }}
      >
        <LogOut />
        {offline ? 'Clear this phone' : 'Confirm sign out'}
      </button>
      <button className="ma-link" onClick={cancel}>
        Cancel
      </button>
    </>
  )
}

export function Connect(props: ConnectProps) {
  const { page, session, current, state, save, open, cancel } = props
  if (session.blocked) {
    const expired = state === 'Session expired'
    const denied = state === 'Permission denied'
    const incompatible = state === 'Server incompatible'
    return (
      <Outcome
        icon={LockKeyhole}
        title={denied ? 'Outside this scope' : state}
        action={
          denied
            ? 'Switch server'
            : expired
              ? 'Sign in again'
              : incompatible
                ? 'Check a new address'
                : 'Add a server'
        }
        next={() => {
          save({ ...session, blocked: undefined, adding: session.accounts.length > 0 })
          open(denied ? 'app-accounts' : 'app-add-server')
        }}
      >
        {expired
          ? 'Your session ended. Verify the server and sign in with a new invitation.'
          : denied
            ? 'This workspace is no longer available. Switch connections or pair with an invitation.'
            : incompatible
              ? 'The compatibility check failed. Verify the address with the owner.'
              : 'Access for this phone was revoked. Ask the owner for a new invitation.'}
      </Outcome>
    )
  }
  if (state === 'Loading')
    return (
      <Outcome icon={Clock3} title="Checking access" action="Show result" next={() => open(page)}>
        Waiting for the server before displaying details.
      </Outcome>
    )
  if (state === 'Offline' && page !== 'app-sign-out' && page !== 'app-welcome')
    return (
      <Outcome icon={WifiOff} title="Offline" action="Retry" next={() => open(page)}>
        Reconnect to check access. No changes are queued.
      </Outcome>
    )
  if (state === 'Cancel')
    return (
      <Outcome title="Cancelled" action="Go back" next={cancel}>
        No changes were made to this account.
      </Outcome>
    )
  switch (page) {
    case 'app-welcome':
      return <Welcome {...props} />
    case 'app-add-server':
      return <AddServer {...props} />
    case 'app-verify':
      return <Verify {...props} />
    case 'app-sign-in':
      return <SignIn {...props} />
    case 'app-browser':
      return <BrowserAccess {...props} />
    case 'app-sign-out':
      return <SignOut {...props} />
    case 'app-accounts':
      return <Accounts {...props} />
  }
  if (!current || (!current.space && page === 'app-access'))
    return (
      <Outcome title="Outside this scope" action="View accounts" next={() => open('app-accounts')}>
        Choose a connected server and workspace first.
      </Outcome>
    )
  if (page === 'app-spaces') return <Spaces {...props} current={current} />
  if (page === 'app-devices') return <Devices {...props} current={current} />
  if (page === 'app-access') return <Access {...props} current={current} />
}
