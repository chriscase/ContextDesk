import { useState } from 'react'
import {
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  CircleUser,
  Clock3,
  Fingerprint,
  Layers,
  LayoutDashboard,
  LockKeyhole,
  Plus,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react'
import type { ScreenProps } from './model'
import { Modal } from './ui'
import './styles/team.css'

const sections = [
  ['Overview', LayoutDashboard],
  ['Entities', Boxes],
  ['Attribution', Fingerprint],
  ['People & access', Users],
] as const
type Section = (typeof sections)[number][0]

const permissions = {
  Viewer: 'Read investigations available to the group.',
  Contributor: 'Add evidence, notes, imports and discussion.',
  'Case lead': 'Lead runs, record decisions, export and manage source labels.',
  Administrator: 'Manage workspace group permissions in addition to case lead actions.',
  Unmapped: 'This group grants no workspace access.',
}
type Role = keyof typeof permissions
type Group = { name: string; role: Role; people: string[] }
const me = 'Chris Case'
let groups: Group[] = [
  { name: 'workspace-admins', role: 'Administrator', people: [me] },
  { name: 'incident-leads', role: 'Case lead', people: ['Maya Chen', 'Tess Walker'] },
  { name: 'platform-engineering', role: 'Contributor', people: ['Sam Rivera', 'Noah Park'] },
  { name: 'support-team', role: 'Viewer', people: ['Ari Blake'] },
  { name: 'release-engineering', role: 'Unmapped', people: ['Alex Singh'] },
]

// Minutes since 13:50 UTC. Each dot is an actual entry in the sample feed.
type Entry = [minute: number, actor: string, action: string]
type Investigation = {
  id: number
  title: string
  entity: string
  source: string
  lead?: string
  stage: 'Situation' | 'Capture' | 'Analyze' | 'Compare' | 'Decide'
  question: string
  history: Entry[]
}

const entities = ['Checkout API', 'Catalog service', 'Mobile storefront', 'Order sync', 'Payments']
let investigations: Investigation[] = [
  {
    id: 248,
    title: 'Checkout latency',
    entity: entities[0],
    source: 'Payments monitor',
    lead: me,
    stage: 'Analyze',
    question: 'Why did checkout start timing out at 14:32 UTC?',
    history: [
      [43, me, 'opened the investigation'],
      [51, 'Maya Chen', 'added the release record'],
      [54, 'Sam Rivera', 'linked trace 8fa21d'],
      [57, me, 'froze snapshot 04'],
    ],
  },
  {
    id: 247,
    title: 'Stale product prices',
    entity: entities[1],
    source: 'Support desk',
    lead: 'Maya Chen',
    stage: 'Compare',
    question: 'Which storefront responses still show the prior price?',
    history: [
      [29, 'Maya Chen', 'opened the investigation'],
      [32, 'Sam Rivera', 'attached a price history'],
      [37, 'Sam Rivera', 'added a cache trace'],
      [49, 'Maya Chen', 'froze snapshot 02'],
      [56, 'Maya Chen', 'compared two analyses'],
    ],
  },
  {
    id: 246,
    title: 'Sign-in loop on iOS',
    entity: entities[2],
    source: 'Support desk',
    stage: 'Capture',
    question: 'Can we reproduce the loop on a clean installation?',
    history: [
      [22, 'Tess Walker', 'opened the investigation'],
      [47, 'Sam Rivera', 'added a screen recording'],
      [52, 'Noah Park', 'attached device logs'],
    ],
  },
  {
    id: 245,
    title: 'Delayed order updates',
    entity: entities[3],
    source: 'Queue monitor',
    lead: 'Tess Walker',
    stage: 'Decide',
    question: 'Should we replay the delayed orders or wait for the next sync?',
    history: [
      [10, 'Tess Walker', 'opened the investigation'],
      [13, 'Noah Park', 'recorded the queue depth'],
      [18, 'Tess Walker', 'ran a timeline analysis'],
      [27, 'Noah Park', 'added a consumer trace'],
      [46, 'Tess Walker', 'requested a decision'],
    ],
  },
  {
    id: 244,
    title: 'Refund retries',
    entity: entities[4],
    source: 'Payments monitor',
    lead: me,
    stage: 'Analyze',
    question: 'Were the repeated refund requests acknowledged?',
    history: [
      [5, me, 'opened the investigation'],
      [14, 'Sam Rivera', 'imported a retry log'],
      [31, me, 'froze snapshot 01'],
      [41, me, 'started a timeline analysis'],
    ],
  },
  {
    id: 243,
    title: 'Cart totals differ',
    entity: entities[0],
    source: 'Maya Chen',
    stage: 'Situation',
    question: 'Which tax regions show inconsistent totals?',
    history: [
      [2, 'Maya Chen', 'opened the investigation'],
      [34, 'Maya Chen', 'updated the affected regions'],
    ],
  },
]

function clock(minute: number) {
  return minute < 10 ? '13:' + (50 + minute) : '14:' + String(minute - 10).padStart(2, '0')
}

function Avatar({ name }: { name?: string }) {
  if (!name)
    return (
      <span className="tm-avatar">
        <CircleUser />
      </span>
    )
  return (
    <span className="tm-avatar" data-person={name[0]}>
      {name
        .split(' ')
        .map((part) => part[0])
        .join('')}
    </span>
  )
}

function ActivityLine({ history }: Pick<Investigation, 'history'>) {
  const x = (minute: number) => `${(minute / 60) * 100}%`
  const first = x(history[0][0])
  const end = x(history[history.length - 1][0])
  return (
    <svg className="tm-plot" aria-hidden="true">
      {[0, 15, 30, 45, 60].map((n) => (
        <line key={n} x1={x(n)} x2={x(n)} y2="36" stroke="var(--border)" strokeDasharray="2 3" />
      ))}
      <line x2="100%" y1="18" y2="18" stroke="var(--border)" />
      <line
        x1={first}
        x2={end}
        y1="18"
        y2="18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="8"
        opacity=".16"
      />
      <line x1={first} x2={end} y1="18" y2="18" stroke="currentColor" strokeWidth="1.5" />
      {history.map(([minute, actor, action]) => (
        <circle key={minute} cx={x(minute)} cy="18" r="3.5" fill="currentColor">
          <title>
            {clock(minute)} UTC · {actor} {action}
          </title>
        </circle>
      ))}
      <circle cx={end} cy="18" r="7" fill="currentColor" opacity=".22" />
    </svg>
  )
}

type Open = (item: Investigation) => void
function Overview({ cases, open }: { cases: Investigation[]; open: Open }) {
  const [filter, setFilter] = useState('All visible')
  const [query, setQuery] = useState('')
  const views: Record<string, Investigation[]> = {
    'All visible': cases,
    Mine: cases.filter((c) => c.lead === me),
    Unassigned: cases.filter((c) => !c.lead),
  }
  const filtered = views[filter].filter((c) => {
    const terms = query.toLowerCase().trim().split(/\s+/)
    const fields = [`INC-${c.id}`, c.title, c.entity, c.lead, c.stage].join(' ').toLowerCase()
    return terms.every((term) => fields.includes(term))
  })
  const feed = cases
    .flatMap((item) => item.history.map(([minute, actor, action]) => ({ item, minute, actor, action })))
    .sort((a, b) => b.minute - a.minute)
    .slice(0, 6)
  return (
    <div className="tm-grid">
      <section className="panel tm-queue">
        <div className="tm-controls between">
          <h2>Investigations</h2>
          <label className="field row">
            <Search />
            <input
              type="search"
              placeholder="Search cases…"
              aria-label="Search cases"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="tm-filters row">
          {Object.entries(views).map(([label, items]) => (
            <button key={label} aria-pressed={label === filter} onClick={() => setFilter(label)}>
              {label} <b>{items.length}</b>
            </button>
          ))}
        </div>
        <div className="tm-head tm-columns">
          <span>Case</span>
          <span className="between">
            <span>13:50</span>
            <span>Activity · UTC</span>
            <span>14:50</span>
          </span>
          <span>Lead</span>
        </div>
        {filtered.map((item) => (
          <button
            className="tm-case tm-columns"
            data-stage={item.stage}
            key={item.id}
            onClick={() => open(item)}
          >
            <span>
              <strong>{item.title}</strong>
              <span className="row">
                <code>INC-{item.id}</code>
                <span className="tm-stage">{item.stage}</span>
              </span>
            </span>
            <ActivityLine history={item.history} />
            <span title={item.lead ?? 'Unassigned'} aria-label={item.lead ?? 'Unassigned'}>
              <Avatar name={item.lead} />
            </span>
            <ChevronRight />
          </button>
        ))}
        {!filtered.length && (
          <div className="tm-pad stack">
            No matching investigations.
            <button
              className="btn"
              onClick={() => {
                setQuery('')
                setFilter('All visible')
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
      <aside className="panel tm-feed">
        <div className="between">
          <h2>Recent activity</h2>
          <span className="row">
            <Clock3 />
            UTC
          </span>
        </div>
        {feed.map(({ item, minute, actor, action }) => (
          <button key={`${item.id}-${minute}`} onClick={() => open(item)}>
            <Avatar name={actor} />
            <span>
              <span className="between">
                <strong>{actor}</strong>
                <time>{clock(minute)}</time>
              </span>
              <span>{action}</span>
              <small>
                INC-{item.id} · {item.title}
              </small>
            </span>
          </button>
        ))}
      </aside>
    </div>
  )
}

function Catalog({ cases, open, entity }: { cases: Investigation[]; open: Open; entity: boolean }) {
  const key = entity ? 'entity' : 'source'
  const labels = Array.from(new Set(cases.map((item) => item[key])))
  const [label, setLabel] = useState(labels[0])
  return (
    <div className="tm-grid tm-labels">
      <section className="panel tm-pad stack">
        <h2>{entity ? 'What is affected?' : 'Who supplied the evidence?'}</h2>
        <p>
          {entity
            ? 'Find related cases by the service or product involved.'
            : 'These labels describe origins. Files and notes stay inside each investigation.'}
        </p>
        {labels.map((name) => (
          <button key={name} className="between" aria-pressed={label === name} onClick={() => setLabel(name)}>
            <span className="row">
              {entity ? <Boxes /> : <Fingerprint />}
              {name}
            </span>
            <span className="pill">{cases.filter((item) => item[key] === name).length}</span>
          </button>
        ))}
      </section>
      <aside className="panel tm-pad stack">
        <span className="eyebrow">Linked investigations</span>
        <h2>{label}</h2>
        {cases
          .filter((item) => item[key] === label)
          .map((item) => (
            <button key={item.id} className="between" onClick={() => open(item)}>
              <span>
                <small>INC-{item.id}</small>
                <strong>{item.title}</strong>
              </span>
              <ArrowUpRight />
            </button>
          ))}
      </aside>
    </div>
  )
}

function Access() {
  const [directory, setDirectory] = useState(groups)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Group>()
  const [role, setRole] = useState<Role>('Viewer')
  const [message, setMessage] = useState('')
  const matches = directory.filter((g) =>
    [g.name, ...g.people].join(' ').toLowerCase().includes(search.toLowerCase().trim()),
  )
  return (
    <div className="tm-grid tm-access">
      <section className="panel">
        <div className="tm-controls between">
          <h2>Directory groups</h2>
          <label className="field row">
            <Search />
            <input
              type="search"
              aria-label="Find a person or group"
              placeholder="Person or group…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        {matches.map((g) => (
          <div className="between tm-group" key={g.name}>
            <div className="row">
              <div className="tm-faces">
                {g.people.map((name) => (
                  <Avatar key={name} name={name} />
                ))}
              </div>
              <div>
                <strong>{g.name}</strong>
                <p>{g.people.join(' · ')}</p>
              </div>
            </div>
            <button
              className="btn small"
              disabled={g.people.includes(me)}
              title={
                g.people.includes(me) ? 'Your administrator group is locked in this preview.' : undefined
              }
              onClick={() => {
                setEditing(g)
                setRole(g.role)
              }}
            >
              {g.role}
              {g.people.includes(me) ? <LockKeyhole /> : <ChevronRight />}
            </button>
          </div>
        ))}
        {!matches.length && <p className="tm-pad">No people or groups match this search.</p>}
        {message && (
          <div className="tm-pad row" role="status">
            <Check />
            {message}
          </div>
        )}
      </section>
      <aside className="panel tm-pad stack">
        <h2 className="row">
          <ShieldCheck />
          Workspace access
        </h2>
        <p>Editing a role affects everyone in the group. Directory memberships stay unchanged.</p>
        {Object.entries(permissions)
          .slice(0, 4)
          .map(([label, description]) => (
            <div key={label}>
              <strong>{label}</strong>
              <p>{description}</p>
            </div>
          ))}
        <small>Sample administrator · Chris Case</small>
      </aside>
      {editing && (
        <Modal title="Review workspace access" onClose={() => setEditing(undefined)}>
          <div className="stack tm-dialog">
            <p>
              <strong>{editing.name}</strong> currently maps to {editing.role}. This change applies to{' '}
              {editing.people.join(' and ')} in the Engineering sample workspace.
            </p>
            <label>
              Workspace role
              <select className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {Object.keys(permissions).map((name) => (
                  <option key={name} value={name}>
                    {name === 'Unmapped' ? 'Revoke mapping' : name}
                  </option>
                ))}
              </select>
            </label>
            <p>{permissions[role]}</p>
            <div className="between">
              <button className="btn" onClick={() => setEditing(undefined)}>
                Cancel
              </button>
              <button
                className="btn primary"
                disabled={role === editing.role}
                onClick={() => {
                  groups = directory.map((g) => (g === editing ? { ...g, role } : g))
                  setDirectory(groups)
                  setMessage(`${editing.name} · ${role} in this preview`)
                  setEditing(undefined)
                }}
              >
                {role === 'Unmapped' ? 'Confirm revocation' : 'Confirm role change'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function Team({ go }: ScreenProps) {
  const [tab, setTab] = useState<Section>('Overview')
  const [cases, setCases] = useState(investigations)
  const [detail, setDetail] = useState<Investigation>()
  const [create, setCreate] = useState(false)
  const open: Open = (item) => (item.id === 248 ? go('war') : setDetail(item))
  return (
    <div className="screen tm">
      <header className="between">
        <div>
          <h1>War Room</h1>
          <p>Engineering · {cases.length} active investigations</p>
        </div>
        <button className="btn primary" onClick={() => setCreate(true)}>
          <Plus />
          New investigation
        </button>
      </header>
      <nav className="tm-tabs" aria-label="War Room sections">
        {sections.map(([name, Icon]) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
            <Icon />
            {name}
          </button>
        ))}
      </nav>
      {tab === 'Overview' ? (
        <Overview key={cases.length} cases={cases} open={open} />
      ) : tab === 'People & access' ? (
        <Access />
      ) : (
        <Catalog key={tab} entity={tab === 'Entities'} cases={cases} open={open} />
      )}
      {detail && (
        <Modal title={detail.title} onClose={() => setDetail(undefined)}>
          <div className="tm-dialog stack">
            <div className="row">
              <span className="pill">INC-{detail.id}</span>
              {detail.stage} · {detail.lead ?? 'Unassigned'}
            </div>
            <p>{detail.question}</p>
            <div className="row">
              <Layers /> {detail.entity}
            </div>
            <div className="row">
              <Fingerprint /> {detail.source}
            </div>
            <h3>Activity · UTC</h3>
            {detail.history.map(([minute, actor, action]) => (
              <p key={minute} className="row">
                <code>{clock(minute)}</code>
                {actor} {action}
              </p>
            ))}
          </div>
        </Modal>
      )}
      {create && (
        <Modal title="New investigation" onClose={() => setCreate(false)}>
          <form
            className="stack tm-dialog"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              const title = String(form.get('title')).trim()
              const question = String(form.get('question')).trim()
              const draft: Investigation = {
                id: cases[0].id + 1,
                title,
                entity: String(form.get('entity')),
                lead: me,
                question,
                source: me,
                stage: 'Situation',
                history: [[59, me, 'opened the investigation']],
              }
              investigations = [draft, ...cases]
              setCases(investigations)
              setTab('Overview')
              setCreate(false)
            }}
          >
            <label>
              Title
              <input
                className="field"
                name="title"
                required
                pattern=".*\S.*"
                maxLength={60}
                placeholder="What happened?"
              />
            </label>
            <label>
              Affected entity
              <select name="entity" className="field">
                {entities.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              Open question
              <textarea
                className="field"
                name="question"
                rows={3}
                required
                maxLength={240}
                onChange={(e) => e.target.setCustomValidity(e.target.value.trim() ? '' : 'Add a question.')}
                placeholder="What needs to be established?"
              />
            </label>
            <p>Chris Case will lead this sample investigation. Changes reset on reload.</p>
            <div className="between">
              <button type="button" className="btn" onClick={() => setCreate(false)}>
                Cancel
              </button>
              <button className="btn primary">Confirm creation</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
