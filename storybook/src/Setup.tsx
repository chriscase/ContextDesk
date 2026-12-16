import { useId, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  FlaskConical,
  Globe,
  House,
  Laptop,
  Link2,
  LockKeyhole,
  Server,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { brand } from './brand'
import { useSpace } from './Spaces'
import { Mark } from './ui'
import { PtahMark } from './PtahMark'
import type { ScreenProps } from './model'
import './styles/setup.css'

type Navigation = Pick<ScreenProps, 'go'>

const hosts = [
  {
    space: 'Personal',
    id: 'studio-01',
    address: 'studio-01.example.org',
    role: 'Owner',
    name: 'Private server',
  },
  {
    space: 'Engineering',
    id: 'work-01',
    address: 'work.example.org',
    role: 'Admin',
    name: 'Organization server',
  },
] as const
type Host = (typeof hosts)[number]
const clients = ['Desktop', 'Browser'] as const
type Client = (typeof clients)[number]

// Each invitation and grant belongs to one mock host. Reset by reloading the gallery.
type Invitation = { host: Host; state: 'Open' | 'Used' | 'Revoked' | 'Expired' }
let invitation: Invitation = { host: hosts[1], state: 'Open' }
const clientNames = { Desktop: 'Chris’s laptop', Browser: 'This browser' }

function Orbit({ agent = false }: { agent?: boolean }) {
  const id = useId()
  const colors = agent ? ['#3bd5be', '#27a8c0', '#e0fff6'] : ['#a57cff', '#6553f9', '#9feaff']
  return (
    <svg viewBox="0 0 420 320" aria-hidden="true" className="su-orbit">
      <defs>
        <radialGradient id={id}>
          <stop stopColor={colors[1]} stopOpacity=".55" />
          <stop offset="1" stopColor={colors[1]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + '-line'} x1="0" y1=".2" x2="1" y2=".7">
          <stop stopColor={colors[2]} />
          <stop offset=".42" stopColor={colors[0]} />
          <stop offset=".8" stopColor={colors[1]} />
          <stop offset="1" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      <circle cx="210" cy="160" r="155" fill={'url(#' + id + ')'} />
      {Array.from({ length: 78 }, (_, i) => (
        <circle
          key={i}
          cx={((i * 77) % 401) + 10}
          cy={Math.sin(i * 4) * 138 + 160}
          r={i % 4 ? 0.65 : 1.15}
          fill={colors[2]}
          opacity={i % 5 === 0 ? 0.85 : 0.42}
        />
      ))}
      {Array.from({ length: 29 }, (_, i) => (
        <ellipse
          key={i}
          cx="210"
          cy="160"
          rx={181 - i * 1.72}
          ry={62 + i * 1.15}
          fill="none"
          transform={'rotate(' + (i * 5 - 27) + ' 210 160)'}
          stroke={'url(#' + id + '-line)'}
          strokeWidth={i % 7 === 0 ? 1.5 : 0.75}
          opacity={i % 7 === 0 ? 0.85 : 0.39}
        />
      ))}
      <circle cx="210" cy="160" r="66" fill="#10152e" stroke={'url(#' + id + '-line)'} strokeWidth="1.5" />
      <circle cx="210" cy="160" r="61" fill={'url(#' + id + ')'} opacity=".58" />
      <g transform="translate(172 122)">{agent ? <PtahMark size={76} /> : <Mark size={76} />}</g>
      {[
        [58, 214, Laptop],
        [342, 65, Server],
        [289, 282, Smartphone],
      ].map(([x, y, Icon]) => {
        const Glyph = Icon as typeof Server
        return (
          <g key={String(x)} transform={`translate(${x} ${y})`}>
            <circle r="23" fill="#141b38" stroke={colors[0]} />
            <Glyph size={20} x={-10} y={-10} color="#e4edff" />
          </g>
        )
      })}
    </svg>
  )
}

function Landing({
  go,
  agent,
  setAgent,
}: Navigation & { agent: boolean; setAgent: (next: boolean) => void }) {
  const paths = [
    {
      title: 'Start on this computer',
      body: agent
        ? 'Choose a local project and create your first agent.'
        : 'Pick folders and a model. No server or account needed.',
      Icon: Laptop,
      action: () => go(agent ? 'command' : 'welcome'),
    },
    {
      title: 'Connect to a server',
      body: agent
        ? 'Reconnect to an existing agent service.'
        : 'Join an invited space or sign in to a private host.',
      Icon: Link2,
      action: () => go(agent ? 'service' : 'join'),
    },
    {
      title: 'Set up a new server',
      body: agent
        ? 'Keep agents running while your laptop is away.'
        : 'Host a private space or a shared team workspace.',
      Icon: Server,
      action: () => go(agent ? 'service' : 'server'),
    },
    {
      title: 'Try sample data',
      body: agent
        ? 'Review a practice run and a pending action.'
        : 'Follow a checkout investigation with sample logs.',
      Icon: FlaskConical,
      action: () => go(agent ? 'run' : 'logs'),
    },
  ]
  return (
    <div className="su-start">
      <section className="su-art">
        <Orbit agent={agent} />
        <h1>{agent ? 'Where will your agents run?' : 'Where will you work?'}</h1>
        <p>
          {agent
            ? 'Build and supervise agents on your own hardware.'
            : 'Keep a private desk, join a team, or use both side by side.'}
        </p>
      </section>
      <section className="stack su-options">
        <div className="su-switch" role="group" aria-label="Choose product">
          <button aria-pressed={!agent} onClick={() => setAgent(false)}>
            <Mark size={20} />
            {brand}
          </button>
          <button aria-pressed={agent} onClick={() => setAgent(true)}>
            <PtahMark size={20} />
            GrokPtah
          </button>
        </div>
        {paths.map(({ title, body, Icon, action }) => (
          <button key={title} className="su-choice" onClick={action}>
            <span className="su-icon">
              <Icon size={20} />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{body}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
        <p className="su-note row">
          <LockKeyhole />
          Each product works independently.
        </p>
      </section>
    </div>
  )
}

function Report({ checks }: { checks: [string, string, boolean?][] }) {
  return (
    <div className="su-report">
      {checks.map(([title, detail, failed]) => (
        <div key={title} className={failed ? 'su-fail' : ''}>
          {failed ? <CircleAlert /> : <CircleCheck />}
          <strong>{title}</strong>
          <span>{detail}</span>
        </div>
      ))}
    </div>
  )
}

function Steps({ index, labels, host }: { index: number; labels: string[]; host: Host }) {
  return (
    <aside className="su-steps">
      <span className="row">
        <Server />
        {host.id}
      </span>
      <ol>
        {labels.map((label, i) => (
          <li
            key={label}
            aria-current={i === index ? 'step' : undefined}
            className={i < index ? 'su-done' : ''}
          >
            <span>{i < index ? <CircleCheck /> : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div>
        <ShieldCheck />
        <p>Offline preview</p>
        <small>All checks use sample data. No network requests or credentials.</small>
      </div>
    </aside>
  )
}

function Install({ go }: Navigation) {
  const [space, selectSpace] = useSpace()
  const [host, setHost] = useState<Host>(space === 'Personal' || space === 'Local lab' ? hosts[0] : hosts[1])
  const org = host === hosts[1]
  const [step, setStep] = useState(0)
  const [delivery, setDelivery] = useState('Container stack')
  const [database, setDatabase] = useState(org ? 'PostgreSQL' : 'SQLite')
  const [identity, setIdentity] = useState(org ? 'LDAP over TLS' : 'Local accounts')
  const [evidence, setEvidence] = useState('Server disk')
  const [block, setBlock] = useState('None')
  const [invite, setInvite] = useState<Invitation['state']>()
  const steps = ['Host', 'Storage & sign-in', 'Review', 'Launch', 'Invitation']
  const blocked = block !== 'None'
  function move(next: number) {
    setStep(next)
    window.scrollTo(0, 0)
  }
  function issue(state: Invitation['state']) {
    invitation = { host, state }
    setInvite(state)
  }
  return (
    <>
      <Steps index={step} labels={steps} host={host} />
      <section className="su-body stack">
        {step === 0 && (
          <>
            <h1>Choose a deployment</h1>
            <p>
              Start with a server you control. You can keep working locally even if this host goes offline.
            </p>
            {hosts.map((choice, i) => {
              const Icon = i ? Building2 : House
              return (
                <button
                  key={choice.id}
                  className="su-choice"
                  aria-pressed={choice === host}
                  onClick={() => {
                    setHost(choice)
                    setDatabase(i ? 'PostgreSQL' : 'SQLite')
                    setIdentity(i ? 'LDAP over TLS' : 'Local accounts')
                    setBlock('None')
                  }}
                >
                  <span className="su-icon">
                    <Icon size={22} />
                  </span>
                  <span>
                    <strong>{choice.name}</strong>
                    <small>
                      {i
                        ? 'Shared team spaces, group access and a central War Room.'
                        : 'One computer for your own space and trusted devices.'}
                    </small>
                  </span>
                  <CircleCheck />
                </button>
              )
            })}
            <label>
              Install method
              <select className="field" value={delivery} onChange={(e) => setDelivery(e.target.value)}>
                <option>Container stack</option>
                <option>Native Linux services</option>
              </select>
            </label>
            <div className="su-summary">
              <Globe />
              <span>
                Sample HTTPS address<code>https://{host.address}</code>
              </span>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Storage and sign-in</h1>
            <p>
              Workspace memory stays in a separate SQLite database for each space. Choose where to keep War
              Room records and files.
            </p>
            <label>
              War Room database
              <select className="field" value={database} onChange={(e) => setDatabase(e.target.value)}>
                {!org && <option>SQLite</option>}
                <option>PostgreSQL</option>
              </select>
              <small>
                {database === 'SQLite'
                  ? 'One host, one local file.'
                  : 'Separate migration and application accounts on the host.'}
              </small>
            </label>
            <label>
              Evidence files
              <select className="field" value={evidence} onChange={(e) => setEvidence(e.target.value)}>
                <option>Server disk</option>
                <option>S3-compatible storage</option>
              </select>
              <small>
                {evidence === 'Server disk'
                  ? 'Dedicated directory on the server.'
                  : 'A new bucket for new uploads. Existing evidence stays in place.'}
              </small>
            </label>
            <label>
              Sign-in method
              <select className="field" value={identity} onChange={(e) => setIdentity(e.target.value)}>
                <option>Local accounts</option>
                <option>LDAP over TLS</option>
              </select>
              <small>
                {identity === 'Local accounts'
                  ? 'Start with the owner account. Approve each new device.'
                  : 'Check directory trust and map the platform group to Engineering.'}
              </small>
            </label>
            <p className="su-note row">
              <LockKeyhole />
              The host supplies secret references. No passwords here.
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Review before installing</h1>
            <p>
              {delivery} at <strong>{host.address}</strong>. Approving this plan would claim the installation,
              prepare the schema and start the services.
            </p>
            <Report
              checks={[
                ['Owner', 'Chris Case · ' + host.space],
                ['Transport', 'HTTPS proxy · secure cookies'],
                ['War Room', database + ' · ' + evidence],
                ['Identity', identity],
                ['Migration plan', 'Initialize a new database'],
              ]}
            />
            <label>
              Preview a startup problem
              <select className="field" value={block} onChange={(e) => setBlock(e.target.value)}>
                <option>None</option>
                <option>Migration failed</option>
                <option>Evidence unavailable</option>
                <option>Sign-in unavailable</option>
              </select>
            </label>
            <p className="su-note row">
              <ShieldCheck />
              Local files and personal memory stay on this device.
            </p>
          </>
        )}
        {step === 3 && (
          <>
            <h1>{blocked ? 'Launch blocked' : 'Server ready'}</h1>
            <p>
              {blocked
                ? 'Invitations remain disabled until every required service is ready.'
                : 'The sample host passed startup and readiness checks.'}
            </p>
            <Report
              checks={
                block === 'Migration failed'
                  ? [['Schema migration', 'Access denied', true]]
                  : [
                      ['Schema migration', 'Applied once'],
                      ['Service health', 'Running'],
                      [
                        'Storage readiness',
                        block === 'Evidence unavailable'
                          ? 'Evidence store offline'
                          : 'Database and files available',
                        block === 'Evidence unavailable',
                      ],
                      [
                        'Sign-in check',
                        block === 'Sign-in unavailable' ? 'Identity unavailable' : identity + ' verified',
                        block === 'Sign-in unavailable',
                      ],
                    ]
              }
            />
            {blocked ? (
              <div role="alert" className="su-summary su-fail">
                <CircleAlert />
                {block === 'Migration failed'
                  ? 'Verify the migration account can initialize the schema. The application stays stopped.'
                  : block === 'Evidence unavailable'
                    ? 'Restore access to the evidence store, then retry the readiness check.'
                    : 'Check account configuration and group access before enabling sign-in.'}
              </div>
            ) : (
              <div className="su-summary">
                <Globe />
                <span>
                  {host.space} · {host.id}
                  <code>https://{host.address}</code>
                </span>
              </div>
            )}
          </>
        )}
        {step === 4 && (
          <>
            <h1>{org ? 'Invite a team device' : 'Connect another device'}</h1>
            <p>
              {host.space} is ready.{' '}
              {org
                ? 'Sign in to your team account and approve each device. Invite others from Space settings.'
                : 'Your devices can request access with a single-use invitation.'}
            </p>
            <div className="su-summary">
              <Link2 />
              <span>
                {org ? 'Engineering · Chris Case' : 'Personal · Chris Case'}
                <code>{host.address}</code>
              </span>
            </div>
            <p role="status">
              {invite === 'Open'
                ? 'Sample invitation active for 10 minutes. Nothing has been sent.'
                : invite === 'Revoked'
                  ? 'Invitation revoked. It can no longer be used.'
                  : 'Create an invitation to preview the recipient experience.'}
            </p>
            {invite === 'Open' ? (
              <div className="between">
                <button className="btn" onClick={() => issue('Revoked')}>
                  Revoke invitation
                </button>
                <button className="btn primary" onClick={() => go('join')}>
                  Preview invitation <ArrowRight />
                </button>
              </div>
            ) : (
              <button className="btn primary" onClick={() => issue('Open')}>
                Create sample invitation <Link2 />
              </button>
            )}
            <button className="su-choice" onClick={() => go('service')}>
              <span className="su-icon">
                <Bot size={20} />
              </span>
              <span>
                <strong>Set up GrokPtah separately</strong>
                <small>Optional agent service with its own identity and permissions.</small>
              </span>
              <ChevronRight />
            </button>
          </>
        )}
        <div className="between su-actions">
          {step < 3 ? (
            <button className="btn ghost" onClick={() => (step === 0 ? go('setup') : move(step - 1))}>
              <ArrowLeft /> Back
            </button>
          ) : (
            <button className="btn ghost" onClick={() => go('spaces')}>
              View spaces
            </button>
          )}
          {step === 3 && blocked ? (
            <button className="btn primary" onClick={() => setBlock('None')}>
              Simulate repair and retry
            </button>
          ) : step < 4 ? (
            <button className="btn primary" onClick={() => move(step + 1)}>
              {['Continue', 'Check configuration', 'Approve simulated install', 'Set up access'][step]}
              <ArrowRight />
            </button>
          ) : (
            <button
              className="btn"
              onClick={() => {
                selectSpace(host.space)
                go('sync')
              }}
            >
              Manage devices
            </button>
          )}
        </div>
      </section>
    </>
  )
}

function Join({ go }: Navigation) {
  const [, selectSpace] = useSpace()
  const [invited, setInvited] = useState(invitation.state === 'Open')
  const [inviteState, setInviteState] = useState(invitation.state)
  const [existing, setExisting] = useState<Host>(hosts[0])
  const [client, setClient] = useState<Client>('Desktop')
  const [step, setStep] = useState(0)
  const [reviewing, setReviewing] = useState(false)
  const [verdict, setVerdict] = useState<'Approved' | 'Declined' | 'Revoked'>()
  const [confirm, setConfirm] = useState(false)
  const host = invited ? invitation.host : existing
  const browser = client === 'Browser'
  const name = clientNames[client]
  const unavailable = invited && inviteState !== 'Open'
  const steps = ['Server', 'Sign-in', 'Device approval', 'Access']
  function move(next: number) {
    setStep(next)
    window.scrollTo(0, 0)
  }
  function decide(choice: 'Approved' | 'Declined') {
    if (invited) {
      invitation.state = 'Used'
      setInviteState('Used')
    }
    setVerdict(choice)
    move(3)
  }
  return (
    <>
      <Steps index={step} labels={steps} host={host} />
      <section className="su-body stack">
        {step === 0 && (
          <>
            <h1>Join a server</h1>
            <p>Check the address and the name of the space before you sign in.</p>
            <div className="su-switch" role="group" aria-label="Connection method">
              <button aria-pressed={invited} onClick={() => setInvited(true)}>
                Invitation
              </button>
              <button aria-pressed={!invited} onClick={() => setInvited(false)}>
                Server address
              </button>
            </div>
            {!invited && (
              <label>
                Sample server address
                <select
                  className="field"
                  value={existing.id}
                  onChange={(e) => setExisting(hosts.find((h) => h.id === e.target.value)!)}
                >
                  {hosts.map((h) => (
                    <option key={h.id} value={h.id}>
                      https://{h.address}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="su-summary">
              <Link2 />
              <span>
                {host.space} · {host.id}
                <code>https://{host.address}</code>
              </span>
            </div>
            {unavailable ? (
              <p role="alert" className="su-fail">
                This invitation is {inviteState.toLowerCase()}. Request a new one or use an existing account.
              </p>
            ) : (
              invited && (
                <div className="between">
                  <small>Single use · 10-minute invitation</small>
                  <button
                    className="btn small ghost"
                    onClick={() => {
                      invitation.state = 'Expired'
                      setInviteState('Expired')
                    }}
                  >
                    Simulate expiry
                  </button>
                </div>
              )
            )}
            <h3>How will you connect?</h3>
            <div className="su-switch" role="group" aria-label="Client">
              {clients.map((type) => (
                <button key={type} aria-pressed={client === type} onClick={() => setClient(type)}>
                  {type === 'Desktop' ? <Laptop /> : <Globe />}
                  {type}
                </button>
              ))}
            </div>
            <p>
              {browser
                ? 'Use the hosted workspace for this session. Local files stay out of reach.'
                : 'Remember this computer in the OS keychain. Sync only the spaces you select.'}
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Confirm your account</h1>
            <p>The host checks your membership independently of the invitation.</p>
            <div className="su-summary">
              <ShieldCheck />
              <span>
                Chris Case<code>{host === hosts[0] ? 'Private host account' : 'Organization directory'}</code>
              </span>
            </div>
            <Report
              checks={[
                ['Server', host.address],
                ['Space', host.space + ' · ' + host.role],
                ['Client', name],
              ]}
            />
            <small>Preview a successful sign-in. No password or device key is collected.</small>
          </>
        )}
        {step === 2 && (
          <>
            <h1>{reviewing ? 'Review a device request' : 'Waiting for approval'}</h1>
            <p>
              {reviewing
                ? 'Trusted host view. Only approve a request you recognize. Match this phrase with the device requesting access.'
                : 'Open the trusted server console. Check that the phrase below matches before approving the request.'}
            </p>
            <div className="su-phrase">
              <small>Sample verification phrase</small>
              <strong>Orbit · Fern · 29</strong>
            </div>
            <div className="su-summary">
              <ShieldCheck />
              <span>
                Chris Case · {name}
                <code>
                  {host.space} on {host.address}
                </code>
              </span>
            </div>
            <p>
              {browser
                ? 'Access ends when you sign out.'
                : 'This device can reconnect until its grant expires or is revoked.'}
            </p>
          </>
        )}
        {step === 3 && (
          <>
            <h1>{verdict === 'Approved' ? 'Access approved' : 'Access ' + verdict?.toLowerCase()}</h1>
            <p role="status">
              {verdict === 'Approved'
                ? name +
                  ' can now open ' +
                  host.space +
                  '. Local personal memory stays on the original device.'
                : 'This request no longer grants access. Sign in again to start a new approval.'}
            </p>
            <div className="su-summary">
              <Server />
              <span>
                {host.space} · {name}
                <code>https://{host.address}</code>
              </span>
            </div>
            {verdict === 'Approved' && (
              <div className="stack">
                {confirm ? (
                  <>
                    <p>
                      End access for {name} on {host.id}? This leaves your other devices connected.
                    </p>
                    <div className="between">
                      <button className="btn" onClick={() => setConfirm(false)}>
                        Keep access
                      </button>
                      <button
                        className="btn primary"
                        onClick={() => {
                          setVerdict('Revoked')
                          setConfirm(false)
                        }}
                      >
                        Confirm revocation
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      className="btn primary"
                      onClick={() => {
                        selectSpace(host.space)
                        go(browser ? 'web' : 'spaces')
                      }}
                    >
                      {browser ? 'Open browser workspace' : 'Open spaces'}
                      <ArrowRight />
                    </button>
                    <button className="btn" onClick={() => setConfirm(true)}>
                      Revoke {browser ? 'session' : 'device'}
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
        <div className="between su-actions">
          {step < 2 ? (
            <button className="btn ghost" onClick={() => (step === 0 ? go('setup') : move(0))}>
              <ArrowLeft /> Back
            </button>
          ) : step === 2 ? (
            <button className="btn" onClick={() => decide('Declined')}>
              {reviewing ? 'Deny' : 'Cancel request'}
            </button>
          ) : (
            <button
              className="btn ghost"
              onClick={() => {
                setInvited(false)
                setReviewing(false)
                setConfirm(false)
                setVerdict(undefined)
                move(0)
              }}
            >
              Start again
            </button>
          )}
          {step < 2 ? (
            <button className="btn primary" disabled={unavailable} onClick={() => move(step + 1)}>
              {step === 0 ? 'Continue' : 'Sign in and request access'}
              <ArrowRight />
            </button>
          ) : step === 2 ? (
            <button
              className="btn primary"
              onClick={() => (reviewing ? decide('Approved') : setReviewing(true))}
            >
              {reviewing ? 'Approve access' : 'Preview trusted host'}
              <ArrowRight />
            </button>
          ) : (
            <button className="btn ghost" onClick={() => go('setup')}>
              Back to setup
            </button>
          )}
        </div>
      </section>
    </>
  )
}

export function Setup({ page, go }: ScreenProps) {
  const [agent, setAgent] = useState(false)
  const ptah = page === 'setup' && agent
  return (
    <div className={'su' + (ptah ? ' su-ptah' : '')}>
      <header className="between">
        <button className="su-brand" onClick={() => go('setup')}>
          {ptah ? <PtahMark /> : <Mark size={32} />}
          {ptah ? 'GrokPtah' : brand}
        </button>
        <div className="row">
          <button className="btn ghost" onClick={() => go('catalog')}>
            <BookOpen />
            Storybook
          </button>
          <button className="btn" onClick={() => go(ptah ? 'command' : 'home')}>
            Open workspace
            <ArrowRight />
          </button>
        </div>
      </header>
      <main className={page === 'setup' ? 'su-entry' : 'su-flow panel'}>
        {page === 'server' ? (
          <Install go={go} />
        ) : page === 'join' ? (
          <Join go={go} />
        ) : (
          <Landing go={go} agent={agent} setAgent={setAgent} />
        )}
      </main>
    </div>
  )
}
