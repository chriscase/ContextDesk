import { useId, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Clock3,
  FileText,
  FileCode2,
  Fingerprint,
  GitBranch,
  GitCompareArrows,
  History,
  Laptop,
  LockKeyhole,
  Monitor,
  Network,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  ShieldQuestion,
  Smartphone,
  SquareTerminal,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react'
import { brand } from './brand'
import type { ScreenProps } from './model'
import { Modal } from './ui'
import './styles/agents.css'

type Go = ScreenProps['go']
type Decision = 'pending' | 'approved' | 'denied'

// The two review screens represent the same request. A reload resets this fixture.
let decision: Decision = 'pending'
const subscribers = new Set<() => void>()
function subscribe(listener: () => void) {
  subscribers.add(listener)
  return () => {
    subscribers.delete(listener)
  }
}
function decide(next: Decision) {
  decision = next
  subscribers.forEach((listener) => listener())
}
export function useApproval() {
  return [useSyncExternalStore(subscribe, () => decision), decide] as const
}

const command = 'npm test -- checkout'
const host = 'studio-01'
const project = 'checkout-api'
const palette = ['accent', 'green', 'blue', 'amber', 'red'] as const
type Agent = {
  name: string
  job: string
  workspace: string
  cadence: string
  state: 'Running' | 'Scheduled' | 'Paused' | 'Ready'
  last: string
  activity: number[]
}
const roster: Agent[] = [
  {
    name: 'Atlas',
    job: 'Checkout regression tests',
    workspace: project,
    cadence: 'On demand',
    state: 'Running',
    last: 'Now',
    activity: [0, 0, 1, 2, 0, 0, 2, 2, 4, 1, 0, 1, 2, 1, 1, 3, 4, 5],
  },
  {
    name: 'Vega',
    job: 'Review open pull requests',
    workspace: project,
    cadence: 'Every hour',
    state: 'Running',
    last: 'Now',
    activity: [2, 3, 1, 4, 1, 2, 3, 2, 1, 2, 4, 2, 1, 4, 1, 3, 5, 3],
  },
  {
    name: 'Iris',
    job: 'Summarize incident reports',
    workspace: 'runbooks',
    cadence: 'Every 4 hours',
    state: 'Scheduled',
    last: '18m ago',
    activity: [1, 2, 1, 0, 3, 5, 2, 0, 0, 0, 1, 2, 0, 0, 0, 3, 2, 0],
  },
  {
    name: 'Quill',
    job: 'Refresh API references',
    workspace: 'docs',
    cadence: 'Daily · 09:00',
    state: 'Scheduled',
    last: '5h ago',
    activity: [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 5, 2, 2, 0, 0, 0, 0],
  },
  {
    name: 'Echo',
    job: 'Audit dependency changes',
    workspace: project,
    cadence: 'Daily · 06:00',
    state: 'Paused',
    last: '2d ago',
    activity: [],
  },
]

function Signature({ index }: { index: number }) {
  const n = index % palette.length
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true" className={`gp-signature gp-${palette[n]}`}>
      <circle cx="22" cy="22" r="22" fill="currentColor" opacity=".09" />
      {Array.from({ length: 10 + n * 2 }, (_, i) => (
        <ellipse
          key={i}
          cx="22"
          cy={n % 2 ? 17 : 22}
          rx={15 - (n % 2) * 5}
          ry={5 + n * 0.75}
          transform={`rotate(${(i * (n % 2 ? 360 : 180)) / (10 + n * 2)} 22 22)`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          opacity=".86"
        />
      ))}
    </svg>
  )
}

function Sparkline({ values }: { values: number[] }) {
  return (
    <svg className="gp-spark" viewBox="0 0 100 26" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => {
        const height = (values[i] || 0) * 4 + 3
        return (
          <rect
            x={i * 5.5}
            width="3.5"
            y={25 - height}
            height={height}
            rx="1.5"
            fill="currentColor"
            key={i}
            opacity={height > 3 ? 0.85 : 0.25}
          />
        )
      })}
    </svg>
  )
}

// Isometric three-layer host with four individually routed circuit traces.
function HostIllustration() {
  const id = useId()
  return (
    <svg className="gp-host-art" viewBox="0 0 320 148" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="1" y2=".4">
          <stop stopColor="var(--blue)" />
          <stop offset=".56" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--primary)" />
        </linearGradient>
        <pattern id={id + '-grid'} width="42" height="21" patternUnits="userSpaceOnUse">
          <path d="M0 0L42 21 M0 21L42 0" fill="none" stroke="currentColor" strokeWidth=".65" />
        </pattern>
      </defs>
      <rect width="320" height="148" fill={`url(#${id}-grid)`} opacity=".23" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(320) scale(-1 1)' : ''} fill="none" stroke={`url(#${id})`}>
          <path d="M160 81L55 28H16 M160 81L55 134H27 M160 90L55 38H0 M160 72L53 125H0" strokeWidth="1" />
          <circle cx="55" cy="28.5" r="3" fill="var(--panel)" />
          <circle cx="55" cy="134" r="3" fill="var(--panel)" />
          <path d="M95 48L78 39 M64 129L80 121" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      {[34, 17, 0].map((y) => (
        <g key={y} transform={`translate(160 ${53 + y})`} stroke={`url(#${id})`} strokeLinejoin="round">
          <path d="M-61 0V11L0 42L61 11V0Z" fill="var(--raised)" />
          <path d="M-61 0L0 -31L61 0L0 31Z" fill="var(--panel)" />
          <path d="M-61 0L0 -31L61 0L0 31Z" fill={`url(#${id})`} fillOpacity={y === 0 ? 0.5 : 0.18} />
          <path
            d="M-49 11l9 4.5M-35 18l3 1.5M-27 22l3 1.5"
            stroke="var(--green)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M0 31v11" />
        </g>
      ))}
      <g transform="translate(160 53) scale(1 .5) rotate(-45)" fill="none" stroke="#fff" strokeWidth="2.5">
        <rect x="-15" y="-15" width="30" height="30" rx="5" />
        <rect x="-8" y="-8" width="16" height="16" rx="2" />
        {[0, 90, 180, 270].map((n) => (
          <path key={n} transform={`rotate(${n})`} d="M-8 15v6M0 15v6M8 15v6" />
        ))}
      </g>
    </svg>
  )
}

const activity = {
  '24h': [5, 3, 6, 7, 4, 3, 3, 6, 5, 3, 2, 1, 2, 3, 7, 6, 9, 8, 6, 10, 5, 6, 3, 8],
  '7d': [82, 66, 40, 115, 90, 74, 121],
}

function RunChart() {
  const [range, setRange] = useState<keyof typeof activity>('24h')
  const [hover, setHover] = useState<number>()
  const id = useId()
  const data = activity[range]
  const labels =
    range === '7d'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['15:00', '19:00', '23:00', '03:00', '07:00', '11:00', 'Now']
  const x = (i: number) => (i * 660) / (data.length - 1)
  const y = (v: number) => 108 - (v * 102) / Math.max(...data)
  const path = data.reduce((d, v, i) => {
    const mid = x(i - 0.5)
    return i ? d + ` C${mid} ${y(data[i - 1])} ${mid} ${y(v)} ${x(i)} ${y(v)}` : `M0 ${y(v)}`
  }, '')
  const sum = data.reduce((a, b) => a + b, 0)
  const label =
    hover == null ? '' : range === '7d' ? labels[hover] : String((15 + hover) % 24).padStart(2, '0') + ':00'
  return (
    <section className="gp-chart panel">
      <div className="between">
        <h3>Run activity</h3>
        <div className="gp-segment">
          {(['24h', '7d'] as const).map((key) => (
            <button
              key={key}
              aria-pressed={key === range}
              onClick={() => {
                setHover(undefined)
                setRange(key)
              }}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
      <div className="gp-chart-total">
        <strong>{hover == null ? sum : data[hover]}</strong> runs {hover == null ? 'started' : '· ' + label}
      </div>
      <svg
        viewBox="0 0 660 114"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${sum} runs in the last ${range}, by ${range === '7d' ? 'day' : 'hour'} from ${labels[0]} UTC. ${data.join(', ')}`}
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect()
          const index = Math.round(((e.clientX - bounds.left) / bounds.width) * (data.length - 1))
          setHover(Math.min(Math.max(index, 0), data.length - 1))
        }}
        onPointerLeave={() => setHover(undefined)}
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="var(--accent)" stopOpacity=".38" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {[10, 42, 74, 106].map((v) => (
          <path d={`M0 ${v}H660`} key={v} stroke="var(--border)" strokeDasharray="4 4" />
        ))}
        <path d={path + ' V114 H0 Z'} fill={`url(#${id})`} />
        <path
          d={path}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.3"
          vectorEffect="non-scaling-stroke"
        />
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1="0" y2="114" stroke="var(--dim)" strokeDasharray="4 3" />
        )}
        <circle
          cx={x(hover ?? data.length - 1)}
          cy={y(data[hover ?? data.length - 1])}
          r="4"
          fill="var(--panel)"
          stroke="var(--accent)"
          strokeWidth="2.5"
        />
      </svg>
      <div className="between gp-axis">
        {labels.map((v) => (
          <span key={v}>{v}</span>
        ))}
      </div>
    </section>
  )
}

function NewAgent({
  close,
  add,
  agents,
}: {
  close: () => void
  add: (agent: Agent) => void
  agents: Agent[]
}) {
  const [name, setName] = useState('')
  const [job, setJob] = useState('')
  const [workspace, setWorkspace] = useState(project)
  const [cadence, setCadence] = useState('On demand')
  const duplicate = agents.some((a) => a.name.toLowerCase() === name.trim().toLowerCase())
  return (
    <Modal title="New agent" onClose={close}>
      <form
        className="gp-form stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!duplicate && name.trim() && job.trim())
            add({
              name: name.trim(),
              job: job.trim(),
              workspace,
              cadence,
              state: cadence === 'On demand' ? 'Ready' : 'Scheduled',
              last: 'Never',
              activity: [],
            })
        }}
      >
        <label>
          Name
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rhea"
            maxLength={24}
            required
          />
        </label>
        {duplicate && (
          <p role="alert" className="gp-red">
            Choose a unique name for this host.
          </p>
        )}
        <label>
          Objective
          <textarea
            className="field"
            value={job}
            onChange={(e) => setJob(e.target.value)}
            placeholder="Find flaky tests and summarize recurring failures."
            maxLength={160}
            required
          />
        </label>
        <label>
          Workspace
          <select className="field" value={workspace} onChange={(e) => setWorkspace(e.target.value)}>
            {[project, 'runbooks', 'docs'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Routine
          <select className="field" value={cadence} onChange={(e) => setCadence(e.target.value)}>
            {['On demand', 'Every hour', 'Every 4 hours', 'Daily · 09:00'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <p className="muted">
          Read only on {host} · 20k tokens per run. The host schedules routines in UTC. Creating the agent
          won’t start a run.
        </p>
        <div className="between">
          <button className="btn" type="button" onClick={close}>
            Cancel
          </button>
          <button disabled={duplicate || !name.trim() || !job.trim()} className="btn primary">
            Create agent
          </button>
        </div>
      </form>
    </Modal>
  )
}

type RosterProps = { go: Go; agents: Agent[]; update: (agents: Agent[]) => void }
function Roster({ go, agents, update }: RosterProps) {
  const [status] = useApproval()
  const [filter, setFilter] = useState('All agents')
  const [creating, setCreating] = useState(false)
  const [selected, select] = useState<number>()
  const picked = selected == null ? null : agents[selected]
  const atlas = status === 'pending' ? 'Needs approval' : status === 'approved' ? 'Running' : 'Blocked'
  const rows = agents.map((agent, i) => ({ ...agent, state: i === 0 ? atlas : agent.state, index: i }))
  const filtered = rows.filter((a) => filter === 'All agents' || a.state === filter)
  const slots = rows.filter((a) => a.index === 0 || a.state === 'Running').length
  function changeAgent(state: Agent['state']) {
    update(
      agents.map((a) => (a === picked ? { ...a, state, last: state === 'Running' ? 'Now' : a.last } : a)),
    )
    setFilter('All agents')
  }
  return (
    <>
      <div className="between gp-heading">
        <h1>Agents</h1>
        <button className="btn primary" onClick={() => setCreating(true)}>
          <Plus />
          New agent
        </button>
      </div>
      <div className="gp-overview">
        <button className="panel gp-host" onClick={() => go('service')}>
          <span className="between">
            <b className="row">
              <Server />
              {host}
            </b>
            <span className="gp-state gp-green">Online</span>
          </span>
          <HostIllustration />
          <span className="between">
            <span>Private service · {slots}/4 slots in use</span>
            <ArrowRight />
          </span>
        </button>
        <RunChart />
      </div>
      <section className="gp-fleet">
        <div className="between">
          <h2>
            Agent roster <span className="gp-count">{rows.length}</span>
          </h2>
          <select
            className="field"
            aria-label="Filter agents by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {['All agents', ...new Set(rows.map((a) => a.state))].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <div className="panel gp-table">
          <div aria-hidden="true" className="gp-columns gp-legend">
            <span>Agent</span>
            <span>Status</span>
            <span>Workspace</span>
            <span>Routine · UTC</span>
            <span>Activity · 24h</span>
          </div>
          {filtered.map(({ name, job, workspace, cadence, state, activity, index }) => (
            <button
              key={name}
              className="gp-columns gp-record"
              onClick={() => (index === 0 ? go('run') : select(index))}
            >
              <span className="gp-identity">
                <Signature index={index} />
                <span>
                  <b>{name}</b>
                  <small>{job}</small>
                </span>
              </span>
              <span
                className={`gp-state gp-${state === 'Needs approval' ? 'amber' : state === 'Blocked' ? 'red' : state === 'Scheduled' ? 'blue' : state === 'Paused' ? 'muted' : 'green'}`}
              >
                {state}
              </span>
              <span className="row">
                <GitBranch />
                {workspace}
              </span>
              <span>{cadence}</span>
              <span className={`gp-${palette[index % palette.length]}`}>
                <Sparkline values={activity} />
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
      </section>
      {creating && (
        <NewAgent
          agents={agents}
          close={() => setCreating(false)}
          add={(a) => {
            update([...agents, a])
            setCreating(false)
            setFilter('All agents')
            select(agents.length)
          }}
        />
      )}
      {picked && selected != null && (
        <Modal title={picked.name} onClose={() => select(undefined)}>
          <div className="stack gp-agent">
            <div className="row">
              <Signature index={selected} />
              <strong>{picked.job}</strong>
            </div>
            <dl className="gp-list">
              <div>
                <dt>Workspace</dt>
                <dd>{picked.workspace}</dd>
              </div>
              <div>
                <dt>Last active</dt>
                <dd>{picked.last}</dd>
              </div>
              <div>
                <dt>Routine · UTC</dt>
                <dd>{picked.cadence}</dd>
              </div>
              <div>
                <dt>State</dt>
                <dd role="status">{picked.state}</dd>
              </div>
              <div>
                <dt>Scope</dt>
                <dd>Read only · 20k tokens</dd>
              </div>
            </dl>
            <div className="between gp-controls">
              {picked.state === 'Running' ? (
                <button className="btn" onClick={() => go('service')}>
                  <Server />
                  View {host}
                </button>
              ) : (
                <>
                  {picked.cadence !== 'On demand' && (
                    <button
                      className="btn"
                      onClick={() => changeAgent(picked.state === 'Paused' ? 'Scheduled' : 'Paused')}
                    >
                      {picked.state === 'Paused' ? (
                        <>
                          <Play />
                          Enable routine
                        </>
                      ) : (
                        <>
                          <CirclePause />
                          Pause routine
                        </>
                      )}
                    </button>
                  )}
                  {picked.state !== 'Paused' && (
                    <button
                      className="btn primary"
                      disabled={slots >= 4}
                      onClick={() => changeAgent('Running')}
                    >
                      <Play />
                      {slots >= 4 ? 'Host at capacity' : 'Start read-only run'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const runStatus = {
  pending: { color: 'amber', label: 'Needs approval', action: 'Review request' },
  approved: { color: 'green', label: 'Running tests', action: 'View receipt' },
  denied: { color: 'red', label: 'Paused', action: 'View receipt' },
}

function Run({ go }: { go: Go }) {
  const [status] = useApproval()
  const [confirm, setConfirm] = useState(false)
  const { color, label } = runStatus[status]
  const pending = status === 'pending'
  const approved = status === 'approved'
  return (
    <>
      <div className="between gp-heading">
        <div className="row">
          <Signature index={0} />
          <h1>
            Atlas <span className="gp-muted">/</span> Run #184
          </h1>
        </div>
        <button className="btn" onClick={() => go('build')}>
          <GitCompareArrows />
          View build
        </button>
      </div>
      <div className="gp-split">
        <section className="panel gp-box">
          <div className="between">
            <h2>Checkout regression test</h2>
            <span className={`gp-state gp-${color}`}>{label}</span>
          </div>
          <div className="gp-runmeta row">
            <Clock3 />
            14:48 UTC <span>·</span> Attempt 1 <span>·</span> 2 of 4 steps complete
          </div>
          <ol className="gp-timeline">
            <li>
              <CircleCheck />
              <h3>Read incident evidence</h3>
              <p>Payments reported a full pool 377 ms before the gateway timeout. The cause is still open.</p>
              <button onClick={() => go('review')}>
                <Radio />
                INC-248 · Evidence #04
                <ChevronRight />
              </button>
            </li>
            <li>
              <CircleCheck />
              <h3>Prepare regression test</h3>
              <p>Created a test for checkout when the connection pool is full, in an isolated worktree.</p>
              <button onClick={() => go('build')}>
                <FileCode2 />
                checkout.test.ts<span className="gp-green">+7</span>
                <ChevronRight />
              </button>
            </li>
            <li className={`gp-current gp-${color}`}>
              {pending ? <ShieldQuestion /> : approved ? <Play /> : <CirclePause />}
              <h3>
                {pending
                  ? 'Allow Atlas to run the test?'
                  : approved
                    ? 'Running the approved test'
                    : 'Request denied'}
              </h3>
              <div className="gp-request">
                <code>
                  <SquareTerminal />
                  {command}
                </code>
                {pending ? (
                  <>
                    <p>
                      This script can execute repository code and write inside the isolated worktree. The
                      grant expires after one invocation.
                    </p>
                    <div className="row gp-actions">
                      <button className="btn" onClick={() => decide('denied')}>
                        Deny
                      </button>
                      <button className="btn primary" onClick={() => setConfirm(true)}>
                        <ShieldCheck />
                        Allow once
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p role="status">
                      Chris Case {status} the request for run #184.{' '}
                      {approved ? 'Report pending.' : 'No command ran.'}
                    </p>
                    <button className="btn small" onClick={() => decide('pending')}>
                      <RefreshCw />
                      Reset demo
                    </button>
                  </>
                )}
              </div>
            </li>
            <li>
              <FileText />
              <h3>Report results</h3>
            </li>
          </ol>
        </section>
        <aside className="gp-aside stack">
          <div className="gp-box panel">
            <h3 className="row">
              <Fingerprint />
              Run identity
            </h3>
            <dl className="gp-list">
              <div>
                <dt>Owner</dt>
                <dd>Chris Case</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd>
                  <button onClick={() => go('service')}>
                    {host}
                    <ChevronRight />
                  </button>
                </dd>
              </div>
              <div>
                <dt>Workspace</dt>
                <dd>{project}</dd>
              </div>
              <div>
                <dt>Work item</dt>
                <dd className="mono">W-048</dd>
              </div>
              <div>
                <dt>Lane</dt>
                <dd className="mono">checkout-tests</dd>
              </div>
            </dl>
            <div className="between gp-usage">
              <span>Token budget</span>
              <span>8,460 / 20,000</span>
            </div>
            <progress value={8460} max={20000} aria-label="Run token budget" />
          </div>
          <div className="gp-box panel">
            <h3 className="row">
              <LockKeyhole />
              Command limits
            </h3>
            <ul className="gp-limits">
              <li>
                <Check />
                Isolated worktree
              </li>
              <li>
                <Check />
                Two-minute timeout
              </li>
              <li>
                <Check />
                No network or push
              </li>
              <li>
                <Check />
                No automatic promotion
              </li>
            </ul>
            <button className="btn" onClick={() => go('approval')}>
              <Smartphone />
              View on mobile
              <ArrowRight />
            </button>
          </div>
        </aside>
      </div>
      {confirm && (
        <Modal title="Approve one test run?" onClose={() => setConfirm(false)}>
          <div className="stack gp-form">
            <p>
              Allow Atlas to run <code>{command}</code> in the isolated {project} worktree on {host} for up to
              two minutes. No network access or push.
            </p>
            <div className="between">
              <button className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  decide('approved')
                  setConfirm(false)
                }}
              >
                Confirm once
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const diff = [
  '   expect(response.status).toBe(200)',
  ' })',
  '+',
  "+it('returns 503 for a full pool', async () => {",
  '+  const pool = fakePool({ busy: 40, max: 40 })',
  '+  const api = createApi({ pool })',
  "+  const res = await api.post('/checkout')",
  '+  expect(res.status).toBe(503)',
  '+})',
]

function Build({ go, queued, queue }: { go: Go; queued: string[]; queue: (messages: string[]) => void }) {
  const [status] = useApproval()
  const [tab, setTab] = useState('Diff')
  const [draft, setDraft] = useState('')
  const inspector = useRef<HTMLElement>(null)
  const { label, action, color } = runStatus[status]
  return (
    <>
      <div className="between gp-heading">
        <h1>Checkout regression test</h1>
        <button className="btn" onClick={() => go('run')}>
          <History />
          Run #184
          <ChevronRight />
        </button>
      </div>
      <div className="gp-build">
        <section className="panel gp-chat">
          <header className="between">
            <b className="row">
              <Signature index={0} />
              Atlas
            </b>
            <span className={`gp-state gp-${color}`}>{label}</span>
          </header>
          <div className="stack gp-thread">
            <button onClick={() => go('review')} className="gp-brief">
              <span className="row">
                <Radio />
                {brand} handoff · INC-248
                <ChevronRight />
              </span>
              <span>
                Write a regression test for checkout under pool saturation. Keep the patch isolated.
              </span>
            </button>
            <details>
              <summary>Read snapshot #04 and two files</summary>
              <p>
                Trace 8fa21d · payments at 40/40, gateway 504 after 377 ms. Inspected checkout.ts and
                checkout.test.ts.
              </p>
            </details>
            <p>
              I added a test for an exhausted pool. It checks for a controlled 503 response instead of a
              gateway timeout. Passing this test alone won’t establish what caused the incident.
            </p>
            <button
              className="gp-file between"
              onClick={() => {
                setTab('Diff')
                inspector.current?.scrollIntoView({ block: 'nearest' })
              }}
            >
              <FileCode2 />
              checkout.test.ts <span className="gp-green">+7</span>
              <ChevronRight />
            </button>
            <div className="gp-request">
              <code>
                <SquareTerminal />
                {command}
              </code>
              <button className="btn small" onClick={() => go('run')}>
                {action}
                <ArrowRight />
              </button>
            </div>
            {queued.map((text, i) => (
              <div key={i} className="between gp-queued">
                <span>Queued · {text}</span>
                <button
                  className="icon-btn"
                  aria-label="Remove queued follow-up"
                  onClick={() => queue(queued.filter((_, j) => i !== j))}
                >
                  <X />
                </button>
              </div>
            ))}
          </div>
          <form
            className="gp-follow"
            onSubmit={(e) => {
              e.preventDefault()
              if (draft.trim()) {
                queue([...queued, draft.trim()])
                setDraft('')
              }
            }}
          >
            <input
              placeholder="Queue a follow-up…"
              aria-label="Follow-up"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button disabled={!draft.trim()} className="btn small">
              Queue
            </button>
          </form>
        </section>
        <section ref={inspector} className="panel gp-inspector">
          <header className="between">
            <b className="row">
              <GitBranch />
              {project}
            </b>
            <span className="row">
              <LockKeyhole />
              Isolated
            </span>
          </header>
          <nav className="row" aria-label="Build inspector">
            {['Diff', 'Terminal', 'Worktree'].map((k) => (
              <button key={k} aria-pressed={k === tab} onClick={() => setTab(k)}>
                {k}
              </button>
            ))}
          </nav>
          {tab === 'Diff' ? (
            <>
              <div className="between gp-diff-name">
                <span className="row">
                  <FileCode2 />
                  tests/checkout.test.ts
                </span>
                <span className="gp-green">+7</span>
              </div>
              <pre className="gp-diff">
                <code>
                  {diff.map((line, i) => (
                    <span key={i} className={i > 1 ? 'gp-added' : ''}>
                      <i>{i + 26}</i>
                      {line}
                    </span>
                  ))}
                </code>
              </pre>
              <div className="gp-note row">
                <LockKeyhole />
                Promotion requires a completed run and a separate review.
              </div>
            </>
          ) : tab === 'Terminal' ? (
            <div className="gp-terminal">
              <div className="row">
                <SquareTerminal />
                {host} · Run #184 · Read only
              </div>
              <code>
                {status === 'approved'
                  ? '$ ' + command + '\n\n> vitest run checkout\n\nRunning tests/checkout.test.ts …'
                  : status === 'pending'
                    ? 'Waiting for permission to start the test.'
                    : 'Permission denied. No process started.'}
              </code>
            </div>
          ) : (
            <dl className="gp-list">
              <div>
                <dt>Source</dt>
                <dd>main · 42b978a</dd>
              </div>
              <div>
                <dt>Worktree</dt>
                <dd>Detached · Run #184</dd>
              </div>
              <div>
                <dt>Changes</dt>
                <dd>1 test file</dd>
              </div>
              <div>
                <dt>Owner</dt>
                <dd>Atlas on {host}</dd>
              </div>
              <div>
                <dt>Promotion</dt>
                <dd>Awaiting review</dd>
              </div>
            </dl>
          )}
        </section>
      </div>
    </>
  )
}

type Device = { name: string; access: string }
function Service({ go, devices, update }: { go: Go; devices: Device[]; update: (next: Device[]) => void }) {
  const [offline, setOffline] = useState(false)
  const [pairing, pair] = useState(false)
  const [name, setName] = useState('')
  const [access, setAccess] = useState('View progress')
  const [selected, select] = useState<Device>()
  const valid = name.trim() && !devices.some((d) => d.name.toLowerCase() === name.trim().toLowerCase())
  return (
    <>
      <div className="between gp-heading">
        <h1>Service home</h1>
        <button className="btn" onClick={() => go('agents')}>
          View agents
          <ArrowRight />
        </button>
      </div>
      <div className="gp-split">
        <div className="stack">
          <section className="panel gp-box gp-service">
            <HostIllustration />
            <div className="stack">
              <h2>{host}</h2>
              <span className={`gp-state ${offline ? 'gp-amber' : 'gp-green'}`}>
                {offline ? 'Connection lost' : 'Connected'}
              </span>
              <p>
                {offline
                  ? 'Showing the last known state. Reconnect to check for new events.'
                  : 'This private host keeps agents and their history available when your desktop is offline.'}
              </p>
              <button className="btn small" onClick={() => setOffline(!offline)}>
                {offline ? (
                  <>
                    <RefreshCw />
                    Reconnect
                  </>
                ) : (
                  <>
                    <WifiOff />
                    Simulate disconnect
                  </>
                )}
              </button>
            </div>
          </section>
          <section className="panel gp-box">
            <div className="between">
              <h2>Paired devices</h2>
              <button disabled={offline} className="btn small" onClick={() => pair(true)}>
                <Plus />
                Pair device
              </button>
            </div>
            {devices.map((d, i) => (
              <div className="gp-device" key={d.name}>
                {i === 0 ? <Laptop /> : <Smartphone />}
                <div>
                  <b>{d.name}</b>
                  <small>{d.access}</small>
                </div>
                {i === 0 ? (
                  <span className="gp-muted">This device</span>
                ) : (
                  <button
                    className="icon-btn"
                    disabled={offline}
                    aria-label={`Revoke ${d.name}`}
                    onClick={() => select(d)}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            ))}
            <p className="gp-concept">
              Pairing concept · Limited phone permissions would need new server support. Today, every service
              credential has operator access.
            </p>
          </section>
        </div>
        <aside className="gp-aside stack">
          <section className="panel gp-box">
            <h3 className="row">
              <Network />
              Runtime
            </h3>
            <dl className="gp-list">
              <div>
                <dt>Owner</dt>
                <dd>Chris Case</dd>
              </div>
              <div>
                <dt>Host</dt>
                <dd>Private VM</dd>
              </div>
              <div>
                <dt>Transport</dt>
                <dd>MCP over HTTPS</dd>
              </div>
              <div>
                <dt>Max runs</dt>
                <dd>4 concurrent</dd>
              </div>
              <div>
                <dt>Event cursor</dt>
                <dd className="mono">#4,172</dd>
              </div>
            </dl>
            <p className="gp-note">
              Reconnecting replays missed events. Interrupted agents need an explicit resume.
            </p>
          </section>
          <section className="panel gp-box">
            <h3 className="row">
              <Monitor />
              Allowed workspaces
            </h3>
            <ul className="gp-limits">
              {[project, 'runbooks', 'docs'].map((w) => (
                <li key={w}>
                  <GitBranch />
                  {w}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      {pairing && (
        <Modal title="Pair a phone" onClose={() => pair(false)}>
          <form
            className="stack gp-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (valid) {
                update([...devices, { name: name.trim(), access }])
                pair(false)
                setName('')
              }
            }}
          >
            <p>
              Simulate an owner-approved device for {project} on {host}.
            </p>
            <label>
              Device name
              <input
                className="field"
                placeholder="Work phone"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={28}
                required
              />
            </label>
            {name.trim() && !valid && <p className="gp-red">Choose a unique device name.</p>}
            <label>
              Proposed access
              <select className="field" value={access} onChange={(e) => setAccess(e.target.value)}>
                <option>View progress</option>
                <option>View progress and review test requests</option>
              </select>
            </label>
            <p className="muted">
              No credentials, file access or promotion permissions are issued by this preview.
            </p>
            <div className="between">
              <button type="button" className="btn" onClick={() => pair(false)}>
                Cancel
              </button>
              <button className="btn primary" disabled={!valid}>
                Simulate pairing
              </button>
            </div>
          </form>
        </Modal>
      )}
      {selected && (
        <Modal title="Revoke device access?" onClose={() => select(undefined)}>
          <div className="stack gp-form">
            <p>
              Remove {selected.name} from this pairing preview. Any work already running on {host} will
              continue.
            </p>
            <div className="between">
              <button className="btn" onClick={() => select(undefined)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  update(devices.filter((d) => d !== selected))
                  select(undefined)
                }}
              >
                Revoke access
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

export function Agents({ page, go }: ScreenProps) {
  const [agents, update] = useState(roster)
  const [queued, queue] = useState<string[]>([])
  const [devices, setDevices] = useState<Device[]>([
    { name: 'Studio laptop', access: 'Operator' },
    { name: 'Personal phone', access: 'View progress and review test requests' },
  ])
  return (
    <div className="screen gp">
      {page === 'agents' && <Roster agents={agents} update={update} go={go} />}
      {page === 'run' && <Run go={go} />}
      {page === 'build' && <Build go={go} queued={queued} queue={queue} />}
      {page === 'service' && <Service go={go} devices={devices} update={setDevices} />}
    </div>
  )
}
