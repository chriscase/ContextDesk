import { useId, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Cloud,
  CloudOff,
  FileText,
  Globe,
  HardDrive,
  KeyRound,
  Laptop,
  LockKeyhole,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  UserPlus,
  UserRound,
  Users,
  WifiOff,
} from 'lucide-react'
import type { Page, ScreenProps, Source } from './model'
import { Mark, Modal, SourceIcon } from './ui'
import { brand } from './brand'
import { evidence } from './knowledge'
import { fixture } from './Agents'
import './styles/spaces.css'

export const useSpace = fixture('Engineering')

type Nav = Pick<ScreenProps, 'go'>
type SpaceId = 'engineering' | 'company' | 'personal' | 'local'
const spaces = {
  engineering: {
    name: 'Engineering',
    kind: 'Team',
    host: 'work-01',
    icon: Users,
    role: 'Admin',
    description: 'Checkout services, incidents and team runbooks.',
    color: 'accent',
  },
  company: {
    name: 'Company',
    kind: 'Organization',
    host: 'work-01',
    icon: Building2,
    role: 'Reader',
    description: 'People, IT support and software access.',
    color: 'blue',
  },
  personal: {
    name: 'Personal',
    kind: 'Private',
    host: 'studio-01',
    icon: UserRound,
    role: 'Owner',
    description: 'Your private library on your own server.',
    color: 'amber',
  },
  local: {
    name: 'Local lab',
    kind: 'Local only',
    host: 'This device',
    icon: HardDrive,
    role: 'Owner',
    description: 'Personal memory, files and offline experiments.',
    color: 'green',
  },
}
const ids = Object.keys(spaces) as SpaceId[]

function Panorama({ space }: { space: SpaceId }) {
  const id = useId()
  const tones = {
    engineering: ['#1b1842', '#7456e0', '#d7acff'],
    company: ['#112258', '#2878cf', '#8be7ff'],
    personal: ['#42316e', '#cc7198', '#ffdd90'],
    local: ['#052936', '#108388', '#5df1c4'],
  }[space]
  return (
    <svg aria-hidden="true" className="sp-art" viewBox="0 0 310 108" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2=".66">
          <stop stopColor={tones[0]} />
          <stop offset=".68" stopColor={tones[1]} />
          <stop offset="1" stopColor={tones[2]} />
        </linearGradient>
      </defs>
      <rect width="310" height="108" fill={'url(#' + id + ')'} />
      {Array.from({ length: 48 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 47) % 310}
          cy={(i * 23) % 97}
          r={i % 3 ? 0.65 : 1.2}
          fill="white"
          opacity=".4"
        />
      ))}
      {space === 'engineering' &&
        Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            d={`M-20 ${65 + i * 2}Q40 ${102 - i * 2} 110 ${58 + i * 0.7}T220 ${36 + i * 2.2}T330 ${15 + i * 3.1}`}
            fill="none"
            stroke={i % 4 ? tones[2] : '#fff'}
            strokeWidth=".75"
            opacity=".62"
          />
        ))}
      {space === 'company' &&
        Array.from({ length: 18 }, (_, i) => (
          <g
            transform={`translate(${18 * i} ${25 + Math.cos(i * 2) * 17 + Math.sin(i * 3) * 9 + 25})`}
            key={i}
          >
            <path d="M0 0l14 -6 10 5v96H0Z" fill={tones[0]} opacity=".75" />
            <path d="M0 0l14 -6v95H0Z" fill={tones[1]} opacity=".65" />
            <path d="M4 6v72m5 -76v76" stroke={tones[2]} strokeWidth="2" strokeDasharray="3 4" opacity=".6" />
          </g>
        ))}
      {space === 'personal' && (
        <>
          <circle cx="218" cy="45" r="24" fill={tones[2]} />
          <path d="M0 83L86 54L140 69L188 52L215 62L255 44L310 56V108H0Z" fill="#92547a" />
          <path d="M0 77Q60 37 156 76T310 55V108H0Z" fill="#65406e" />
          <path d="M0 86Q84 112 173 84T310 79V108H0Z" fill={tones[0]} />
        </>
      )}
      {space === 'local' &&
        Array.from({ length: 22 }, (_, i) => (
          <ellipse
            key={i}
            cx={174 + i * 2.4}
            cy="64"
            rx="68"
            ry="28"
            transform={'rotate(' + i * 7 + ' 200 56)'}
            fill="none"
            stroke={tones[2]}
            strokeWidth=".8"
            opacity=".65"
          />
        ))}
    </svg>
  )
}

function SpaceIcon({ id }: { id: SpaceId }) {
  const { icon: Icon, color } = spaces[id]
  return (
    <span className={'sp-icon sp-' + color}>
      <Icon size={18} />
    </span>
  )
}

function useActiveSpace() {
  const [name, setName] = useSpace()
  const current = ids.find((id) => spaces[id].name === name) ?? 'engineering'
  return [current, (id: SpaceId) => setName(spaces[id].name)] as const
}

type Role = 'Admin' | 'Contributor' | 'Reader'
type Roster = Record<string, Role>
const owner = 'Chris Case'
const useMembers = fixture<Roster>({
  [owner]: 'Admin',
  'Maya Chen': 'Contributor',
  'Sam Rivera': 'Contributor',
  'Ari Blake': 'Reader',
})
const usePolicy = fixture({
  access: 'Restricted',
  retention: '90 days',
  invite: 'Admins',
  agent: 'No access',
})
const useCreated = fixture<string[]>([])
const useOffline = fixture(false)
const useConflict = fixture('')

function SpaceNav({ page, go }: ScreenProps) {
  const links: [Page, string][] = [
    ['spaces', 'My spaces'],
    ['scope', 'Search'],
    ['members', 'Access'],
    ['sync', 'Devices'],
    ['web', 'Web app'],
  ]
  return (
    <nav aria-label="Space navigation" className="sp-nav">
      {links.map(([id, name]) => (
        <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
          {name}
        </button>
      ))}
    </nav>
  )
}

function Dashboard({ go }: Nav) {
  const [active, setActive] = useActiveSpace()
  const [created] = useCreated()
  const [policy] = usePolicy()
  const [offline] = useOffline()
  const [conflict] = useConflict()
  const selected = spaces[active]
  const [inspect, setInspect] = useState('')
  const open = () => {
    if (active === 'engineering') go('home')
    else if (active === 'local') go('personal')
    else go('scope')
  }
  return (
    <>
      <header className="sp-head between">
        <div>
          <h1>My spaces</h1>
          <p>Choose where to work and which information to use.</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go('join')}>
            Join a space
          </button>
          <button className="btn primary" onClick={() => go('setup')}>
            <Plus />
            Add server
          </button>
        </div>
      </header>
      <div className="sp-deck">
        {ids.map((id) => {
          const item = spaces[id]
          const selected = active === id
          return (
            <button key={id} className="panel sp-card" aria-pressed={selected} onClick={() => setActive(id)}>
              <Panorama space={id} />
              <span className="sp-card-inner">
                <span className="between">
                  <span className="row">
                    <SpaceIcon id={id} />
                    <strong>{item.name}</strong>
                  </span>
                  {selected && <Check />}
                </span>
                <span>{item.description}</span>
                <small>
                  {item.kind} · {item.host}
                </small>
              </span>
            </button>
          )
        })}
      </div>
      <div className="panel sp-current between">
        <div className="row">
          <SpaceIcon id={active} />
          <div>
            <h3>
              {selected.name} · {selected.role}
            </h3>
            <small>
              {active === 'engineering'
                ? policy.access + ' · ' + policy.retention + ' retention'
                : active === 'company'
                  ? 'Available to employees'
                  : active === 'local'
                    ? 'Never synced to a host'
                    : 'Private server · Only you'}
            </small>
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go('scope')}>
            <Search />
            Search
          </button>
          <button className="btn primary" onClick={open}>
            Open {selected.name}
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="sp-two">
        <section className="panel sp-list">
          <h2>Connected servers</h2>
          {(['engineering', 'personal'] as const).map((id) => (
            <button
              key={id}
              onClick={() => {
                setActive(id)
                go('server')
              }}
            >
              <span className="sp-icon">
                <Server />
              </span>
              <span>
                <strong>{spaces[id].host}</strong>
                <small>
                  {id === 'personal' ? 'Private host · Personal' : 'Organization · Engineering, Company'}
                </small>
              </span>
              <span className={offline ? 'sp-warning' : 'sp-good'}>{offline ? 'Offline' : 'Online'}</span>
              <ChevronRight />
            </button>
          ))}
          <button onClick={() => go('sync')}>
            <span className="sp-icon">
              <Laptop />
            </span>
            <span>
              <strong>Devices and offline data</strong>
              <small>{conflict ? 'Conflict resolved' : '1 version conflict in Engineering'}</small>
            </span>
            <ChevronRight />
          </button>
        </section>
        <section className="panel sp-list">
          <h2>Space management</h2>
          <button onClick={() => go('members')}>
            <span className="sp-icon">
              <Users />
            </span>
            <span>
              <strong>Engineering access</strong>
              <small>Members, policies and agents</small>
            </span>
            <ChevronRight />
          </button>
          {created.map((name) => (
            <button onClick={() => setInspect(name)} key={name}>
              <span className="sp-icon">
                <LockKeyhole />
              </span>
              <span>
                <strong>{name}</strong>
                <small>Restricted · Created in this preview</small>
              </span>
              <ChevronRight />
            </button>
          ))}
          <button
            onClick={() => {
              if (active === 'local') setActive('engineering')
              go('web')
            }}
          >
            <span className="sp-icon">
              <Globe />
            </span>
            <span>
              <strong>Open in browser</strong>
              <small>{active === 'local' ? 'Engineering' : selected.name} · Hosted features only</small>
            </span>
            <ArrowUpRight />
          </button>
          <button onClick={() => go('setup')}>
            <span className="sp-icon">
              <Plus />
            </span>
            <span>
              <strong>Set up a workspace</strong>
              <small>On this device or a server you control</small>
            </span>
            <ArrowRight />
          </button>
        </section>
      </div>
      {inspect && (
        <Modal title={inspect} onClose={() => setInspect('')}>
          <div className="stack">
            <p>
              work-01 · Restricted · Chris Case is the only member. This sample space has no sources, agents
              or shared conversations.
            </p>
            <button className="btn" onClick={() => setInspect('')}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

type Citation = { space: SpaceId; source: Source; path: string; title: string; excerpt: string }
type Passage = { question: string; answer: string; cite: Citation }
const answers: Record<SpaceId, Passage> = {
  engineering: {
    question: 'How do I get GitHub Copilot?',
    answer:
      'Once approved, sign in to your editor with your company GitHub account and authorize the organization using SSO.',
    cite: { space: 'engineering', ...evidence[1] },
  },
  company: {
    question: 'How do I get GitHub Copilot?',
    answer:
      'In the IT service catalog, choose Engineering Tools → GitHub Copilot. Enter your handle and team, then wait for manager approval.',
    cite: { space: 'company', ...evidence[0] },
  },
  personal: {
    question: 'Where is my weekend reservation?',
    answer:
      'Your outbound ticket is in the Travel folder. The northbound express leaves Union Station at 8:40 AM on Friday.',
    cite: {
      space: 'personal',
      source: 'Memory',
      title: 'Weekend reservation',
      path: 'Travel / Reservations',
      excerpt: 'Friday, northbound express. Boarding at Union Station for an 8:40 AM departure.',
    },
  },
  local: {
    question: 'What travel reminders did I save?',
    answer: 'Leave a 20-minute buffer at the station and download the return ticket before leaving home.',
    cite: {
      space: 'local',
      source: 'Local files',
      title: 'Packing list',
      path: 'Notes / Weekend.md',
      excerpt: 'Allow 20 minutes at the station. Download the return ticket before leaving home.',
    },
  },
}
const hostedQuestions: Record<Exclude<SpaceId, 'local'>, Passage> = {
  engineering: {
    question: 'Who owns checkout-api?',
    answer:
      'Payments owns checkout-api. Include the trace ID, affected service and UTC time window in an on-call request.',
    cite: { space: 'engineering', ...evidence[6] },
  },
  company: {
    question: 'Where do I change my benefits?',
    answer:
      'Sign in to the People portal with your work account, then open Benefits and choose Manage elections.',
    cite: { space: 'company', ...evidence[4] },
  },
  personal: {
    question: 'What is on my reading list?',
    answer: 'You saved a field guide to night photography for the weekend.',
    cite: {
      space: 'personal',
      source: 'Memory',
      title: 'Weekend reading',
      path: 'Library / Saved titles',
      excerpt: 'Take the night photography field guide on the train.',
    },
  },
}
function Answer({ selection, model, extra }: { selection: SpaceId[]; model: string; extra?: Passage }) {
  const [cite, setCite] = useState<Citation>()
  const sorted = (['company', 'engineering', 'personal', 'local'] as const).filter((id) =>
    selection.includes(id),
  )
  const passages = extra ? [extra] : sorted.map((id) => answers[id])
  const missing =
    !extra &&
    sorted.length === 1 &&
    {
      engineering: 'For seat requests, include Company in your search.',
      company: 'For editor setup, include Engineering in your search.',
      personal: '',
      local: '',
    }[sorted[0]]
  return (
    <div className="stack sp-answer">
      <div className="row">
        <Mark size={22} />
        <strong>{brand}</strong>
        <small>{model}</small>
      </div>
      {passages.map(({ answer, cite }, i) => (
        <p key={cite.space}>
          {answer}{' '}
          <button onClick={() => setCite(cite)} className="sp-cite" aria-label={'Show source ' + (i + 1)}>
            {i + 1}
          </button>
        </p>
      ))}
      {missing && <p className="sp-warning">{missing}</p>}
      <div className="sp-references">
        {passages.map(({ cite: c }, i) => {
          const id = c.space
          return (
            <button key={id} onClick={() => setCite(c)}>
              <span>{i + 1}</span>
              <SourceIcon source={c.source} size={18} />
              <span>
                {c.title}
                <small>
                  {spaces[id].name} · {spaces[id].host}
                </small>
              </span>
              <ChevronRight />
            </button>
          )
        })}
      </div>
      {cite && (
        <Modal title={cite.title} onClose={() => setCite(undefined)}>
          <div className="stack">
            <div className="row">
              <SourceIcon source={cite.source} size={18} />
              {cite.source} · {spaces[cite.space].name}
            </div>
            <p>{cite.path}</p>
            <blockquote>{cite.excerpt}</blockquote>
            <small>{spaces[cite.space].host} · Read access checked</small>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Scope() {
  const [active, setActive] = useActiveSpace()
  const [selection, setSelection] = useState<SpaceId[]>([active])
  const [submitted, setSubmitted] = useState(true)
  const [model, setModel] = useState('Qwen 3')
  const work = active === 'engineering' || active === 'company'
  const eligible: SpaceId[] = work ? ['engineering', 'company'] : [active]
  function switchTo(id: SpaceId) {
    setActive(id)
    setSelection([id])
    setSubmitted(false)
    setModel('Qwen 3')
  }
  return (
    <>
      <header className="sp-head">
        <h1>Search across spaces</h1>
        <p>Search one space or combine approved sources on the same host.</p>
      </header>
      <div className="sp-split">
        <section className="panel sp-box stack">
          <label className="stack">
            <strong>Search location</strong>
            <select
              className="field"
              value={work ? 'engineering' : active}
              onChange={(e) => switchTo(e.target.value as SpaceId)}
            >
              <option value="engineering">work-01 · Organization</option>
              <option value="personal">studio-01 · Private server</option>
              <option value="local">This device · Local lab</option>
            </select>
          </label>
          <span className="eyebrow">Authorized spaces</span>
          {eligible.map((id) => (
            <label key={id} className="sp-choice row">
              <SpaceIcon id={id} />
              <span>
                <strong>{spaces[id].name}</strong>
                <small>
                  {answers[id].cite.source} · {answers[id].cite.path}
                </small>
              </span>
              <input
                type="checkbox"
                checked={selection.includes(id)}
                onChange={(e) => {
                  const next = e.target.checked
                    ? [...selection, id]
                    : selection.filter((value) => value !== id)
                  setSelection(next)
                  setSubmitted(false)
                  if (next.length) setActive(next[0])
                }}
              />
            </label>
          ))}
          <label className="stack">
            <strong>Approved model</strong>
            <select
              className="field"
              value={model}
              onChange={(e) => {
                setModel(e.target.value)
                setSubmitted(false)
              }}
            >
              <option value="Qwen 3">
                Qwen 3 · {active === 'local' ? 'Ollama on device' : spaces[active].host}
              </option>
              {work && <option value="Work gateway">Work gateway · work-01</option>}
            </select>
          </label>
          <div className="row sp-note">
            <LockKeyhole />
            <p>
              {work
                ? 'Personal and device-only data stay out of work requests.'
                : 'Work sources and conversations are excluded.'}
            </p>
          </div>
        </section>
        <section className="panel sp-box stack">
          <div className="between">
            <span className="eyebrow">Sample question</span>
            <span className="pill">{selection.length} selected</span>
          </div>
          <h2>{answers[active].question}</h2>
          <div className="between sp-toolbar">
            <span className="row">
              {selection.map((id) => (
                <span className="pill" key={id}>
                  {spaces[id].name}
                </span>
              ))}
            </span>
            <button
              className="btn primary"
              disabled={!selection.length}
              onClick={() => setSubmitted(!submitted)}
            >
              <Search />
              {submitted ? 'Clear answer' : 'Search selected'}
            </button>
          </div>
          {submitted ? (
            <Answer selection={selection} model={model} />
          ) : (
            <div className="sp-empty stack">
              <Search size={28} />
              <h3>{selection.length ? 'Ready to search' : 'Choose a space'}</h3>
              <p>Only your selected sources will be searched. Access is checked for every source.</p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

const roles: Record<Role, string> = {
  Admin: 'Manage membership, access policies and shared memory.',
  Contributor: 'Read shared sources and propose changes for review.',
  Reader: 'Read shared sources and published notes.',
}
const useInvites = fixture<Roster>({})
const memberOptions = ['Tess Walker', 'Noah Park', 'Alex Singh']
const settings = [
  {
    key: 'access',
    label: 'Space visibility',
    options: ['Restricted', 'Organization directory'],
    hint: 'Directory listings show a name and owner. Membership is still required to read sources.',
  },
  {
    key: 'invite',
    label: 'Who can invite',
    options: ['Admins', 'Admins and contributors'],
    hint: 'Recipients must sign in with their work account.',
  },
  {
    key: 'retention',
    label: 'Shared history retention',
    options: ['30 days', '90 days', '1 year'],
    hint: 'Applies to shared answers and citations. Private histories stay with their authors.',
  },
  {
    key: 'agent',
    label: 'GrokPtah agent access',
    options: ['No access', 'Read approved runbooks'],
    hint: 'Atlas can only use approved runbooks. No credentials, private chats or write privileges.',
  },
] as const
function Members() {
  const [members, setMembers] = useMembers()
  const [invites, setInvites] = useInvites()
  const [policy, setPolicy] = usePolicy()
  const [created, setCreated] = useCreated()
  const [draft, setDraft] = useState(policy)
  const [dialog, setDialog] = useState<'invite' | 'role' | 'create' | 'policy'>()
  const [person, setPerson] = useState('')
  const [role, setRole] = useState<Role>('Reader')
  const [newName, setName] = useState('')
  const [receipt, setReceipt] = useState('')
  const [profile, setProfile] = useState(owner)
  const admin = members[profile] === 'Admin'
  const own = profile === owner
  const candidates = memberOptions.filter((n) => !invites[n] && !members[n])
  const valid =
    newName.trim() &&
    ![...created, ...ids.map((id) => spaces[id].name)].some(
      (name) => name.toLowerCase() === newName.trim().toLowerCase(),
    )
  function confirm() {
    if (dialog === 'invite') {
      setInvites({ ...invites, [person]: role })
      setReceipt('Sample invitation prepared for ' + person + '. Access begins after acceptance.')
    }
    if (dialog === 'role') {
      setMembers({ ...members, [person]: role })
      setReceipt('Updated role for ' + person + ' · ' + role)
    }
    if (dialog === 'policy') {
      setPolicy(draft)
      setReceipt('Engineering policies updated in this preview.')
    }
    if (dialog === 'create') {
      setCreated([...created, newName.trim()])
      setReceipt(newName.trim() + ' created in My spaces. Only you have access.')
    }
    setDialog(undefined)
  }
  return (
    <>
      <header className="sp-head between">
        <div>
          <h1>Engineering access</h1>
          <p>Team space · work-01 · {policy.access}</p>
        </div>
        <div className="row">
          <button
            className="btn"
            disabled={!own}
            onClick={() => {
              setName('')
              setDialog('create')
            }}
          >
            <Plus />
            Create space
          </button>
          <button
            className="btn primary"
            disabled={!own || !candidates.length}
            onClick={() => {
              setRole('Reader')
              setPerson(candidates[0])
              setDialog('invite')
            }}
          >
            <UserPlus />
            Invite member
          </button>
        </div>
      </header>
      <div className="sp-strip panel between">
        <label className="row">
          Preview access
          <select
            className="field"
            value={profile}
            onChange={(e) => {
              setProfile(e.target.value)
              setDraft(policy)
              setReceipt('')
            }}
          >
            {Object.keys(members).map((n) => (
              <option value={n} key={n}>
                {n} · {members[n]}
              </option>
            ))}
          </select>
        </label>
        <span>
          <LockKeyhole /> Private chats and personal data are hidden from other members.
        </span>
      </div>
      {receipt && (
        <p className="sp-good row" role="status">
          <Check />
          {receipt}
        </p>
      )}
      <div className="sp-two">
        <section className="panel sp-list">
          <h2>Members · {Object.keys(members).length}</h2>
          {Object.entries(members).map(([name, current]) => (
            <div key={name} className="sp-person">
              <span className={'sp-icon ' + (name === owner ? 'sp-accent' : 'sp-blue')}>
                {name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </span>
              <span>
                <strong>{name}</strong>
                <small>{name === profile ? 'Current preview' : 'Work account'}</small>
              </span>
              {own && name !== owner ? (
                <button
                  className="btn small"
                  aria-label={'Change role for ' + name}
                  onClick={() => {
                    setPerson(name)
                    setRole(current)
                    setDialog('role')
                  }}
                >
                  {current}
                  <ChevronRight />
                </button>
              ) : (
                <span className="pill">{current}</span>
              )}
            </div>
          ))}
          {admin &&
            Object.entries(invites).map(([name, r]) => (
              <div className="sp-person" key={name}>
                <span className="sp-icon">
                  <Clock3 />
                </span>
                <span>
                  <strong>{name}</strong>
                  <small>{r} · Invitation pending</small>
                </span>
                {own && (
                  <button
                    className="btn small"
                    onClick={() => {
                      const remaining = { ...invites }
                      delete remaining[name]
                      setInvites(remaining)
                      setReceipt('Sample invitation withdrawn.')
                    }}
                  >
                    Withdraw
                  </button>
                )}
              </div>
            ))}
          <div className="sp-role">
            <h3>{members[profile]} access</h3>
            <p>{roles[members[profile]]}</p>
            <small>Each source still checks individual permissions.</small>
          </div>
        </section>
        <section className="panel sp-box stack">
          <h2>Space policies</h2>
          {settings.map((s) => (
            <div className="sp-policy" key={s.key}>
              <label className="between">
                <strong>{s.label}</strong>
                <select
                  className="field"
                  disabled={!own}
                  value={draft[s.key]}
                  onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })}
                >
                  {s.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <small>{s.hint}</small>
            </div>
          ))}
          {own ? (
            <button
              className="btn"
              disabled={settings.every((s) => draft[s.key] === policy[s.key])}
              onClick={() => setDialog('policy')}
            >
              Review changes
            </button>
          ) : (
            <p className="row">
              <LockKeyhole />
              Read-only preview
            </p>
          )}
        </section>
      </div>
      {dialog && (
        <Modal
          title={
            {
              invite: 'Invite member',
              role: 'Change role',
              create: 'Create a space',
              policy: 'Review changes',
            }[dialog]
          }
          onClose={() => setDialog(undefined)}
        >
          <div className="stack">
            {dialog === 'create' ? (
              <>
                <label className="stack">
                  Space name
                  <input
                    className="field"
                    value={newName}
                    placeholder="Release planning"
                    maxLength={35}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                {newName.trim() && !valid && <p className="sp-warning">This space name is already in use.</p>}
                <p>
                  work-01 · Restricted · Chris Case only. Access starts empty for all other people and agents.
                </p>
              </>
            ) : dialog === 'policy' ? (
              <>
                {settings
                  .filter((s) => draft[s.key] !== policy[s.key])
                  .map((s) => (
                    <div key={s.key}>
                      <strong>{s.label}</strong>
                      <p>
                        {policy[s.key]} → {draft[s.key]}
                      </p>
                    </div>
                  ))}
                <small>This changes Engineering on work-01 only. Source permissions still apply.</small>
              </>
            ) : (
              <>
                {dialog === 'invite' ? (
                  <label className="stack">
                    Work directory
                    <select className="field" value={person} onChange={(e) => setPerson(e.target.value)}>
                      {candidates.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <h3>
                    {person} · {members[person]}
                  </h3>
                )}
                <label className="stack">
                  Engineering role
                  <select className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                    {Object.keys(roles).map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <p>{roles[role]}</p>
                <small>This demo never contacts a real person or changes external access.</small>
              </>
            )}
            <div className="between">
              <button className="btn" onClick={() => setDialog(undefined)}>
                Cancel
              </button>
              <button
                className="btn primary"
                disabled={dialog === 'create' ? !valid : dialog === 'role' && role === members[person]}
                onClick={confirm}
              >
                {
                  {
                    invite: 'Prepare invitation',
                    role: 'Apply role',
                    policy: 'Apply policy',
                    create: 'Create space',
                  }[dialog]
                }
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const remoteDevices = [
  { name: 'Chris’s phone', icon: Smartphone, scope: 'Engineering', age: '12 min ago' },
  { name: 'Office desktop', icon: Monitor, scope: 'Company, Engineering', age: 'Yesterday' },
  { name: 'Home tablet', icon: Smartphone, scope: 'Personal', age: '3 days ago' },
]
const useRevoked = fixture<string[]>([])
const useCache = fixture<Record<string, boolean>>({ 'work-01': true, 'studio-01': false })
function Sync({ go }: Nav) {
  const [offline, setOffline] = useOffline()
  const [resolved, setResolved] = useConflict()
  const [revoked, setRevoked] = useRevoked()
  const [cache, setCache] = useCache()
  const [name] = useSpace()
  const [host, setHost] = useState(name === 'Personal' ? 'studio-01' : 'work-01')
  const [device, setDevice] = useState('')
  const [dialog, setDialog] = useState<'revoke' | 'review' | 'cache'>()
  const work = host === 'work-01'
  const pending = work && !resolved
  const [choice, setChoice] = useState('Keep both versions')
  const [message, setMessage] = useState('')
  const disabled = offline || Boolean(pending && cache[host])
  return (
    <>
      <header className="sp-head between">
        <div>
          <h1>Devices and sync</h1>
          <p>Each host keeps its own shared history. Local memory stays on this device.</p>
        </div>
        <div className="row">
          <button
            className="btn"
            onClick={() => {
              setOffline(!offline)
              setMessage('')
            }}
          >
            {offline ? (
              <>
                <RefreshCw />
                Reconnect
              </>
            ) : (
              <>
                <WifiOff />
                Go offline
              </>
            )}
          </button>
          <button className="btn primary" disabled={offline} onClick={() => go('join')}>
            <Plus />
            Link device
          </button>
        </div>
      </header>
      <div className="sp-hosts">
        {['work-01', 'studio-01'].map((name, i) => (
          <button
            className="panel"
            key={name}
            aria-pressed={host === name}
            onClick={() => {
              setHost(name)
              setMessage('')
            }}
          >
            <span className="sp-icon">
              <Server />
            </span>
            <span>
              <strong>{name}</strong>
              <small>{i ? 'Personal' : 'Engineering · Company'}</small>
            </span>
            <span className={offline ? 'sp-warning' : 'sp-good'}>
              {offline ? 'Offline' : i || resolved ? 'Synced' : 'Online'}
            </span>
          </button>
        ))}
      </div>
      <div className="sp-two">
        <section className="panel sp-list">
          <h2>Paired with {host}</h2>
          <div className="sp-person">
            <span className="sp-icon sp-accent">
              <Laptop />
            </span>
            <span>
              <strong>Chris’s laptop</strong>
              <small>{offline ? 'Offline now' : 'Connected now'}</small>
            </span>
            <span className="pill">This device</span>
          </div>
          {remoteDevices
            .filter((d) => work === (d.scope !== 'Personal'))
            .map((d) => (
              <div key={d.name} className="sp-person">
                <span className="sp-icon">
                  <d.icon />
                </span>
                <span>
                  <strong>{d.name}</strong>
                  <small>
                    {d.scope} · {d.age}
                  </small>
                </span>
                {revoked.includes(d.name) ? (
                  <span className="pill">Revoked</span>
                ) : (
                  <button
                    className="btn small"
                    disabled={offline}
                    aria-label={'Revoke ' + d.name}
                    onClick={() => {
                      setDevice(d.name)
                      setDialog('revoke')
                    }}
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          <div className="sp-role">
            <h3 className="row">
              <KeyRound />
              Device keys
            </h3>
            <p>
              Each host uses a separate key in this device’s secure storage. Access expires when the offline
              lease ends.
            </p>
          </div>
        </section>
        <div className="stack">
          <section className="panel sp-box stack">
            <div className="between">
              <h2 className="row">
                <LockKeyhole />
                Encrypted cache
              </h2>
              <span className="pill">{cache[host] ? 'On' : 'Off'}</span>
            </div>
            <p>
              {cache[host]
                ? 'Approved workspace notes are available offline for up to 24 hours. Raw logs and credentials stay out of the cache.'
                : 'This host requires a connection to read workspace data on this device.'}
            </p>
            {offline && (
              <small className="row sp-warning">
                <CloudOff />
                {cache[host] ? 'Offline · 6 hours of read access left' : 'Offline · Access unavailable'}
              </small>
            )}
            <button className="btn" disabled={disabled} onClick={() => setDialog('cache')}>
              {pending
                ? 'Resolve conflict before clearing'
                : cache[host]
                  ? 'Clear cached notes'
                  : 'Enable offline reading'}
            </button>
          </section>
          <section className="panel sp-box stack">
            <h2 className="row">
              {pending ? (
                <>
                  <CircleAlert className="sp-warning" />
                  Version conflict
                </>
              ) : (
                <>
                  <ShieldCheck className="sp-good" />
                  Sync status
                </>
              )}
            </h2>
            {pending ? (
              <>
                <p>Engineering · Checkout handoff</p>
                <small>
                  The server changed while your note was offline. No version has been overwritten.
                </small>
                <button className="btn primary" disabled={offline} onClick={() => setDialog('review')}>
                  {offline ? 'Reconnect to compare' : 'Review versions'}
                </button>
              </>
            ) : (
              <p>
                {offline
                  ? 'Waiting for this device to reconnect.'
                  : work
                    ? 'Resolved · ' + resolved + '. Revision history retained.'
                    : 'No pending updates.'}
              </p>
            )}
          </section>
          {message && (
            <p role="status" className="sp-good">
              {message}
            </p>
          )}
        </div>
      </div>
      {dialog && (
        <Modal
          title={
            dialog === 'revoke'
              ? 'Revoke ' + device + '?'
              : dialog === 'cache'
                ? 'Offline access'
                : 'Checkout handoff'
          }
          onClose={() => setDialog(undefined)}
        >
          <div className="stack">
            {dialog === 'review' ? (
              <>
                <div>
                  <h3>Server · Revision 8 · Maya Chen</h3>
                  <p>Add the 14:32 UTC pool saturation to our handoff. Root cause is unconfirmed.</p>
                </div>
                <div>
                  <h3>Offline draft · Based on revision 7</h3>
                  <p>Capture trace 8fa21d from both gateway and payments logs before handoff.</p>
                </div>
                <label className="stack">
                  Resolution
                  <select value={choice} className="field" onChange={(e) => setChoice(e.target.value)}>
                    <option>Keep both versions</option>
                    <option>Keep server version</option>
                    <option>Propose draft as new revision</option>
                  </select>
                </label>
                <small>
                  work-01 checks your membership and the latest revision again before applying a change. The
                  originals remain in history.
                </small>
              </>
            ) : dialog === 'revoke' ? (
              <p>
                Stop future requests from this device to {host}. An offline copy may remain readable until its
                lease expires. Remote erasure cannot be guaranteed.
              </p>
            ) : (
              <p>
                {cache[host]
                  ? 'Remove ' +
                    host +
                    ' notes from this device and disable offline access. Server copies stay available.'
                  : 'Cache approved notes from ' +
                    host +
                    ' for up to 24 hours with a device-bound encryption key.'}
              </p>
            )}
            <div className="between">
              <button className="btn" onClick={() => setDialog(undefined)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  if (dialog === 'review') setResolved(choice)
                  if (dialog === 'revoke') {
                    setRevoked([...revoked, device])
                    setMessage('Access revoked for ' + device + '.')
                  }
                  if (dialog === 'cache') {
                    setCache({ ...cache, [host]: !cache[host] })
                    setMessage(cache[host] ? 'Cached notes cleared.' : 'Encrypted cache enabled.')
                  }
                  setDialog(undefined)
                }}
              >
                {dialog === 'review'
                  ? 'Confirm resolution'
                  : dialog === 'revoke'
                    ? 'Revoke access'
                    : cache[host]
                      ? 'Clear cache'
                      : 'Enable cache'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

function Hosted({ go }: Nav) {
  const [active, setActive] = useActiveSpace()
  const [offline, setOffline] = useOffline()
  const [policy] = usePolicy()
  const [tab, setTab] = useState('Ask')
  const [signedIn, setSignedIn] = useState(true)
  const [pair, setPair] = useState(false)
  const [another, setAnother] = useState(false)
  const personal = active === 'personal'
  const item = spaces[active]
  if (active === 'local' || !signedIn || offline)
    return (
      <div className="panel stack sp-empty">
        {offline ? <CloudOff size={30} /> : <LockKeyhole size={30} />}
        <h2>{offline ? 'Host unavailable' : signedIn ? 'Local lab is device-only' : 'Signed out'}</h2>
        <p>
          {offline
            ? 'A web session needs a live server connection.'
            : signedIn
              ? 'Choose a hosted space to open the browser experience.'
              : 'The browser preview has cleared this session.'}
        </p>
        <button className="btn primary" onClick={() => (offline ? setOffline(false) : go('join'))}>
          {offline ? 'Reconnect' : 'Connect to a server'}
        </button>
      </div>
    )
  const sample = another ? hostedQuestions[active] : answers[active]
  const selection: SpaceId[] = pair && !personal && !another ? ['engineering', 'company'] : [active]
  return (
    <div className="panel sp-browser">
      <div className="row sp-address">
        <span>
          <i />
          <i />
          <i />
        </span>
        <code>
          <LockKeyhole size={13} />
          {personal ? 'studio-01' : 'work'}.example.org
        </code>
      </div>
      <header className="between sp-web-bar">
        <span className="row">
          <Mark size={25} />
          <h2>{brand}</h2>
          <span className="pill">Web</span>
        </span>
        <div className="row">
          {personal ? (
            <span className="pill">Personal</span>
          ) : (
            <select
              className="field"
              aria-label="Hosted space"
              value={active}
              onChange={(e) => {
                setActive(e.target.value as SpaceId)
                setPair(false)
                setAnother(false)
                setTab('Ask')
              }}
            >
              <option value="engineering">Engineering</option>
              <option value="company">Company</option>
            </select>
          )}
          <button className="btn ghost" onClick={() => setSignedIn(false)}>
            Sign out
          </button>
        </div>
      </header>
      <div className="sp-web-body">
        <div className="stack">
          <div className="sp-tabs row">
            {['Ask', 'Sources', 'Activity'].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          {tab === 'Ask' ? (
            <>
              <select
                aria-label="Sample question"
                value={another ? 'second' : 'first'}
                className="field"
                onChange={(e) => {
                  setAnother(e.target.value === 'second')
                  setPair(false)
                }}
              >
                <option value="first">{answers[active].question}</option>
                <option value="second">{hostedQuestions[active].question}</option>
              </select>
              {!personal && !another && (
                <label className="row">
                  <input type="checkbox" checked={pair} onChange={(e) => setPair(e.target.checked)} />
                  Include {active === 'engineering' ? 'Company' : 'Engineering'} in this sample answer
                </label>
              )}
              <Answer
                selection={selection}
                key={sample.question + selection.join()}
                extra={another ? sample : undefined}
                model={'Qwen 3 · ' + item.host}
              />
            </>
          ) : tab === 'Sources' ? (
            <>
              <h2>Available from {item.name}</h2>
              <div className="row">
                <SourceIcon source={sample.cite.source} />
                {sample.cite.path}
              </div>
              <blockquote>{sample.cite.excerpt}</blockquote>
              <button className="btn" onClick={() => setTab('Ask')}>
                View answer
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <h2>Hosted activity</h2>
              <div className="row">
                <FileText />
                {sample.cite.title} · Read
              </div>
              {active === 'engineering' && (
                <>
                  <div className="row">
                    <Bot />
                    Atlas · {policy.agent}
                  </div>
                  <button className="btn" onClick={() => go('war')}>
                    Open War Room · INC-248
                    <ArrowUpRight />
                  </button>
                </>
              )}
            </>
          )}
        </div>
        <aside className="stack sp-box panel">
          <h3 className="row">
            <Cloud />
            {item.host}
          </h3>
          <p>
            {item.kind} · {item.name}
          </p>
          <small>Signed in as Chris Case · {item.role}</small>
          <div className="sp-note">
            <h3 className="row">
              <Globe />
              Browser session
            </h3>
            <p>
              Search, citations and shared notes come from this host. Local folders, device keys and offline
              copies are unavailable.
            </p>
          </div>
          <button className="btn" onClick={() => go('sync')}>
            <Laptop />
            Manage devices
          </button>
        </aside>
      </div>
    </div>
  )
}

export function Spaces({ page, go }: ScreenProps) {
  const [active] = useActiveSpace()
  const [offline] = useOffline()
  return (
    <div className="screen sp stack">
      <SpaceNav page={page} go={go} />
      {offline && (page === 'members' || (page === 'scope' && active !== 'local')) ? (
        <div className="sp-empty stack panel">
          <CloudOff size={28} />
          <h2>Offline</h2>
          <p>Reconnect to check membership and source access.</p>
          <button className="btn" onClick={() => go('sync')}>
            Review connection
          </button>
        </div>
      ) : page === 'spaces' ? (
        <Dashboard go={go} />
      ) : page === 'members' ? (
        <Members />
      ) : page === 'sync' ? (
        <Sync go={go} />
      ) : page === 'scope' ? (
        <Scope />
      ) : (
        <Hosted go={go} />
      )}
    </div>
  )
}
