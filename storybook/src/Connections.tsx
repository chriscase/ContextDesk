import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Cloud,
  CloudUpload,
  Database,
  Eye,
  FileCheck2,
  Folder,
  Globe,
  KeyRound,
  LockKeyhole,
  Monitor,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  ShieldQuestion,
  Terminal,
  X,
} from 'lucide-react'
import type { ScreenProps, Source } from './model'
import { Modal, SourceIcon } from './ui'
import './styles/connections.css'

type Nav = Pick<ScreenProps, 'go'>
type Kind = Source | 'SQLite' | 'HTTP'
type Connection = {
  kind: Kind
  name: string
  channel: string
  scope: string[]
  credential: string
  last: string
  reads: number[]
  paused?: boolean
}

const initialSources: Connection[] = [
  {
    kind: 'Confluence',
    name: 'Engineering wiki',
    channel: 'Read-only API',
    scope: ['Engineering', 'IT'],
    credential: 'OS keychain',
    last: '2 min ago',
    reads: [6, 9, 3, 5, 7, 3, 2, 0, 2, 3, 4, 1, 3, 9, 8, 12, 20, 14, 11, 16, 7, 13, 11, 14],
  },
  {
    kind: 'GitHub',
    name: 'checkout-api',
    channel: 'HTTP preset',
    scope: ['Issues', 'Pull requests', 'Releases'],
    credential: 'OS keychain',
    last: '5 min ago',
    reads: [1, 3, 6, 8, 2, 4, 1, 2, 0, 0, 0, 0, 0, 3, 4, 8, 5, 6, 4, 9, 13, 5, 8, 9],
  },
  {
    kind: 'PostgreSQL',
    name: 'orders',
    channel: 'Read-only session',
    scope: ['Order summary', 'Payment attempts'],
    credential: 'OS keychain',
    last: '8 min ago',
    reads: [0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 2, 3, 6, 8, 4, 2, 3, 7, 5, 2, 1, 3, 4, 3],
  },
  {
    kind: 'Local files',
    name: 'Workspace index',
    channel: 'Keyword index',
    scope: ['Runbooks', 'Design notes'],
    credential: 'Allowed folders',
    last: 'Just now',
    reads: [5, 7, 9, 6, 6, 3, 2, 1, 3, 1, 3, 2, 3, 5, 9, 6, 5, 9, 8, 15, 9, 15, 19, 12],
  },
  {
    kind: 'MCP',
    name: 'Service catalog',
    channel: 'Local stdio',
    scope: ['lookup_service', 'list_owners'],
    credential: 'First-use approval',
    last: '12 min ago',
    reads: [0, 1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 2, 3, 2, 0, 1, 3, 6, 7, 2, 0, 2, 1, 1],
  },
  {
    kind: 'Logs',
    name: 'Checkout latency',
    channel: 'Imported batch',
    scope: ['API gateway', 'Payments service'],
    credential: 'On this device',
    last: '15 min ago',
    reads: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 11, 7],
  },
]

const colors: Record<Kind, string> = {
  Confluence: 'blue',
  GitHub: 'accent',
  PostgreSQL: 'blue',
  'Local files': 'amber',
  MCP: 'green',
  Logs: 'green',
  SQLite: 'green',
  HTTP: 'accent',
  Slack: 'blue',
  Jira: 'green',
  Memory: 'amber',
}

function SourceGlyph({ kind }: { kind: Kind }) {
  return (
    <span className="cn-source-icon">
      {kind === 'SQLite' ? (
        <Database />
      ) : kind === 'HTTP' ? (
        <Globe />
      ) : (
        <SourceIcon source={kind} size={22} />
      )}
    </span>
  )
}

function Activity({ source, full = false }: { source: Connection; full?: boolean }) {
  const { reads, paused, kind } = source
  const total = reads.reduce((sum, val) => sum + val, 0)
  const max = Math.max(...reads, 1)
  const color = paused ? 'var(--dim)' : 'var(--' + colors[kind] + ')'
  return (
    <svg
      className={full ? 'cn-activity' : 'cn-trend'}
      viewBox="0 0 240 65"
      preserveAspectRatio="none"
      role="img"
      aria-label={total + ' reads in the past 24 hours'}
    >
      {full &&
        [3, 23, 43, 63].map((y) => (
          <path key={y} d={'M0 ' + y + 'h240'} stroke="var(--border)" strokeDasharray="3 3" />
        ))}
      {reads.map((count, i) => {
        const height = Math.max(2, (count * 60) / max)
        return (
          <rect
            key={i}
            x={i * 10 + 1.5}
            y={64 - height}
            width={7}
            height={height}
            rx={2}
            fill={color}
            opacity={count ? 0.4 + (count / max) * 0.6 : 0.18}
          >
            <title>
              {24 - i}h ago · {count} reads
            </title>
          </rect>
        )
      })}
    </svg>
  )
}

const wikiPages: Record<string, [string, string, string]> = {
  Engineering: [
    'Developer onboarding',
    'Sign into your editor with your company GitHub account and authorize the organization through SSO.',
    'If access is pending, check the seat assignment in the service catalog.',
  ],
  IT: [
    'Software access',
    'Request GitHub Copilot under Engineering Tools in the IT service catalog. Your manager approves the request.',
    'You can track your request under My tickets.',
  ],
  Operations: [
    'Incident response',
    'Record an owner and the affected services when opening an incident.',
    'Include a link to the frozen evidence in the handoff.',
  ],
  People: [
    'Time off',
    'Submit time off through the employee portal.',
    'Check the team calendar before choosing dates.',
  ],
  'Developer tools': [
    'Editor setup',
    'Install the team extension pack from the software catalog.',
    'Restart the editor after setup.',
  ],
  Product: [
    'Roadmap reviews',
    'Review proposed milestones with engineering each month.',
    'Record dependencies in the planning board.',
  ],
}

type HarvestState = Record<string, number>
function Harvest({
  source,
  onClose,
  saved,
  update,
}: {
  source: Connection
  onClose: () => void
  saved: HarvestState
  update: (next: HarvestState) => void
}) {
  const [space, setSpace] = useState(source.scope[0])
  const [preview, setPreview] = useState(false)
  const [title, body, change] = wikiPages[space]
  const version = saved[space]
  const current = version === 5
  return (
    <Modal title="Confluence pages" onClose={onClose}>
      <div className="stack">
        <div className="row cn-chips">
          {source.scope.map((key) => (
            <button
              key={key}
              className={'btn small' + (key === space ? ' primary' : '')}
              aria-pressed={space === key}
              onClick={() => {
                setSpace(key)
                setPreview(false)
              }}
            >
              {key}
            </button>
          ))}
        </div>
        <article className="cn-inset stack">
          <div className="row">
            <SourceGlyph kind="Confluence" />
            <div>
              <h3>{title}</h3>
              <small>
                {source.name} · {space} · v{current || (version && preview) ? 5 : 4}
              </small>
            </div>
          </div>
          <p>{body}</p>
          {current ? <p>{change}</p> : version && preview ? <p className="cn-ok">+ {change}</p> : null}
        </article>
        <div role="status">
          {preview ? (
            <p>
              {version
                ? 'Apply the highlighted addition to your local copy?'
                : 'Save this page and its citation to Engineering memory?'}{' '}
              No changes will be published.
            </p>
          ) : version ? (
            <div className="row cn-ok">
              <CircleCheck />
              Demo memory saved · v{version}
              {current && ' · Up to date'}
            </div>
          ) : (
            <p>
              Save a local copy with a link to its source. Check for revisions whenever you need to refresh
              it.
            </p>
          )}
        </div>
        <div className="row cn-actions">
          <button className="btn" onClick={() => (preview ? setPreview(false) : onClose())}>
            {preview ? 'Discard' : 'Close'}
          </button>
          {!current &&
            (preview ? (
              <button
                className="btn primary"
                onClick={() => {
                  update({ ...saved, [space]: version ? 5 : 4 })
                  setPreview(false)
                }}
              >
                <Check />
                {version ? 'Apply update' : 'Accept'}
              </button>
            ) : (
              <button className="btn primary" onClick={() => setPreview(true)}>
                {version ? (
                  <>
                    <RefreshCw />
                    Check for updates
                  </>
                ) : (
                  'Harvest to memory'
                )}
              </button>
            ))}
        </div>
      </div>
    </Modal>
  )
}

function SourceList({
  sources,
  update,
  go,
}: Nav & { sources: Connection[]; update: (sources: Connection[]) => void }) {
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState(sources[0])
  const [browse, setBrowse] = useState(false)
  const [saved, setSaved] = useState<HarvestState>({})
  const detail = useRef<HTMLElement>(null)
  const filtered = sources.filter((s) =>
    [s.kind, s.name, ...s.scope].join(' ').toLowerCase().includes(filter.trim().toLowerCase()),
  )
  const current = filtered.includes(selected) ? selected : filtered[0]
  const active = sources.filter((s) => !s.paused).length
  function replace(change: Partial<Connection>) {
    const next = { ...current, ...change }
    update(sources.map((s) => (s === current ? next : s)))
    setSelected(next)
  }
  return (
    <>
      <header className="between cn-header">
        <div>
          <h1>Sources</h1>
          <p>
            {active} active · {sources.length - active} paused · Read access only
          </p>
        </div>
        <button className="btn primary" onClick={() => go('connect')}>
          <Plus />
          Add source
        </button>
      </header>
      <div className="cn-split">
        <div className="stack">
          <div className="cn-search row field">
            <Search />
            <input
              placeholder="Search sources and scopes…"
              aria-label="Search sources and scopes"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {filter && (
              <button aria-label="Clear search" onClick={() => setFilter('')}>
                <X />
              </button>
            )}
          </div>
          <div className="panel cn-table">
            <div className="cn-source-row eyebrow">
              <span>Source</span>
              <span>Reads · 24h</span>
              <span>Status</span>
            </div>
            {filtered.map((s) => (
              <button
                key={s.name}
                aria-pressed={s === current}
                onClick={() => {
                  setSelected(s)
                  requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }))
                }}
                className="cn-source-row"
              >
                <span className="row cn-id">
                  <SourceGlyph kind={s.kind} />
                  <span>
                    <strong>{s.kind}</strong>
                    <small>{s.name}</small>
                  </span>
                </span>
                <Activity source={s} />
                <span className="cn-status">
                  {s.paused ? (
                    <>
                      <Pause />
                      Paused
                    </>
                  ) : (
                    <>
                      <i />
                      Active
                    </>
                  )}
                </span>
                <ChevronRight className="cn-chevron" />
              </button>
            ))}
            {!filtered.length && (
              <div className="stack cn-center">
                <h3>No matching sources</h3>
                <button className="btn small" onClick={() => setFilter('')}>
                  Show all sources
                </button>
              </div>
            )}
          </div>
          <button className="cn-link" onClick={() => go('access')}>
            <ShieldCheck />
            Review permissions and audit history
            <ArrowUpRight />
          </button>
        </div>
        {current && (
          <aside className="panel cn-card stack" ref={detail}>
            <div className="row cn-id">
              <SourceGlyph kind={current.kind} />
              <div>
                <h2>{current.kind}</h2>
                <p>{current.name}</p>
              </div>
            </div>
            <div className="cn-inset">
              <div className="between">
                <h2>{current.reads.reduce((a, b) => a + b, 0)} reads</h2>
                <small>Last 24 hours</small>
              </div>
              <Activity source={current} full />
              <div className="between">
                <small>24h ago</small>
                <small>12h ago</small>
                <small>Now</small>
              </div>
            </div>
            <dl className="cn-meta">
              <div>
                <dt>Connection</dt>
                <dd>{current.channel}</dd>
              </div>
              <div>
                <dt>Access</dt>
                <dd>{current.credential}</dd>
              </div>
              <div>
                <dt>Last check</dt>
                <dd role="status">{current.last}</dd>
              </div>
            </dl>
            <div className="cn-lower">
              <h3>Read scope</h3>
              <div className="row cn-chips">
                {current.scope.map((item) => (
                  <span className="pill" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </div>
            {current.paused && <p>New reads are paused. Earlier answers keep their citations.</p>}
            <div className="row cn-actions">
              <button
                className="btn"
                disabled={current.paused}
                onClick={() => replace({ last: 'Passed just now' })}
              >
                <RefreshCw />
                Test access
              </button>
              <button className="btn" onClick={() => replace({ paused: !current.paused })}>
                {current.paused ? (
                  <>
                    <Play />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause />
                    Pause
                  </>
                )}
              </button>
            </div>
            {!current.paused && current.kind === 'Logs' && (
              <button className="cn-link" onClick={() => go('logs')}>
                Open Log Explorer
                <ArrowRight />
              </button>
            )}
            {!current.paused && current.kind === 'Confluence' && (
              <button className="cn-link" onClick={() => setBrowse(true)}>
                Browse pages and harvest
                <ArrowRight />
              </button>
            )}
            {browse && (
              <Harvest source={current} saved={saved} update={setSaved} onClose={() => setBrowse(false)} />
            )}
          </aside>
        )}
      </div>
    </>
  )
}

type Preset = Pick<Connection, 'kind' | 'name' | 'channel' | 'credential' | 'scope'> & {
  description: string
  rule: string
}
const presets: Preset[] = [
  {
    kind: 'Confluence',
    name: 'Operations wiki',
    description: 'Spaces and pages',
    channel: 'Read-only API',
    credential: 'OS keychain',
    scope: ['Operations', 'People', 'Developer tools', 'Product'],
    rule: 'Search selected spaces only. Saving a page to memory needs your approval.',
  },
  {
    kind: 'GitHub',
    name: 'payments',
    description: 'Repository via HTTP preset',
    channel: 'HTTP preset',
    credential: 'OS keychain',
    scope: ['Issues', 'Releases', 'Pull requests'],
    rule: 'GET requests to the selected repository routes only.',
  },
  {
    kind: 'PostgreSQL',
    name: 'analytics',
    description: 'Read-only queries',
    channel: 'Read-only session',
    credential: 'OS keychain',
    scope: ['Service health', 'Response times', 'Queue depth'],
    rule: 'The read role limits visible views. A timeout stops long queries.',
  },
  {
    kind: 'Local files',
    name: 'Team folders',
    description: 'Folders on this device',
    channel: 'Keyword index',
    credential: 'Allowed folders',
    scope: ['Playbooks', 'Decisions', 'Architecture'],
    rule: 'Search includes subfolders. The index skips binaries, oversized files and known credential filenames.',
  },
  {
    kind: 'MCP',
    name: 'Release tracker',
    description: 'Local tools over stdio',
    channel: 'Local stdio',
    credential: 'First-use approval',
    scope: ['list_releases', 'get_build', 'list_changes'],
    rule: 'Each tool needs first-use approval. Unknown tools require write confirmation.',
  },
  {
    kind: 'SQLite',
    name: 'metrics.db',
    description: 'Local database',
    channel: 'Read-only query',
    credential: 'Allowed file',
    scope: ['metrics.db'],
    rule: 'One SELECT statement at a time, with row and time limits.',
  },
  {
    kind: 'HTTP',
    name: 'Status API',
    description: 'Allowlisted GET routes',
    channel: 'HTTP preset',
    credential: 'OS keychain',
    scope: ['/status', '/incidents', '/changes'],
    rule: 'Only the configured base and selected routes can receive requests.',
  },
]

function AddSource({
  go,
  add,
  sources,
}: Nav & { add: (preset: Preset, scope: string[]) => void; sources: Connection[] }) {
  const [stage, setStage] = useState(0)
  const [preset, setPreset] = useState(presets[0])
  const [scope, setScope] = useState<string[]>([])
  const existing = sources.find((s) => s.name === preset.name)
  return (
    <div className="cn-wizard stack">
      <button className="cn-link" onClick={() => go('sources')}>
        <ArrowLeft />
        Sources
      </button>
      <header className="between cn-header">
        <h1>Add a source</h1>
        <ol className="row">
          {['Choose', 'Scope', 'Review'].map((step, i) => (
            <li key={step} className="row" aria-current={i === stage ? 'step' : undefined}>
              <span>{i < stage ? <Check /> : i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </header>
      {stage === 0 ? (
        <div className="cn-presets">
          {presets.map((item) => (
            <button
              key={item.kind}
              className="panel stack"
              onClick={() => {
                setPreset(item)
                setScope(sources.find((s) => s.name === item.name)?.scope ?? item.scope.slice(0, 1))
                setStage(1)
              }}
            >
              <span className="between">
                <SourceGlyph kind={item.kind} />
                <ArrowUpRight />
              </span>
              <span>
                <strong>{item.kind}</strong>
                <small>{item.description}</small>
              </span>
            </button>
          ))}
          <button className="panel stack" onClick={() => go('import')}>
            <span className="between">
              <SourceGlyph kind="Logs" />
              <ArrowUpRight />
            </span>
            <span>
              <strong>Logs</strong>
              <small>Import a snapshot</small>
            </span>
          </button>
        </div>
      ) : (
        <div className="panel cn-card stack">
          <div className="row cn-id">
            <SourceGlyph kind={preset.kind} />
            <div>
              <h2>{preset.name}</h2>
              <p>
                {preset.kind} · {preset.channel}
              </p>
            </div>
          </div>
          <div className="cn-two cn-lower">
            {stage === 1 ? (
              <fieldset className="cn-choices">
                <legend>What can the agent read?</legend>
                {preset.scope.map((item) => (
                  <label className="row" key={item}>
                    <input
                      type="checkbox"
                      checked={scope.includes(item)}
                      onChange={(e) =>
                        setScope(
                          e.target.checked ? [...scope, item] : scope.filter((value) => value !== item),
                        )
                      }
                    />
                    {item}
                  </label>
                ))}
              </fieldset>
            ) : (
              <div className="stack">
                <h2>Confirm read access</h2>
                <p>
                  {existing
                    ? 'Replace the previous scope and enable the following reads in Engineering.'
                    : 'Future questions in Engineering can use this evidence.'}
                </p>
                <div className="row cn-chips">
                  {scope.map((item) => (
                    <span className="pill" key={item}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="stack cn-inset">
              <h3 className="row">
                <ShieldCheck />
                Connection policy
              </h3>
              <p>{preset.rule}</p>
              <div className="row">
                <KeyRound />
                {preset.credential}
              </div>
              {stage === 2 && (
                <div className="row cn-ok">
                  <CircleCheck />
                  Sample preflight passed
                </div>
              )}
            </div>
          </div>
          <div className="between cn-lower">
            <button className="btn" onClick={() => setStage(stage - 1)}>
              <ArrowLeft />
              Back
            </button>
            <button
              className="btn primary"
              disabled={!scope.length}
              onClick={() => (stage === 1 ? setStage(2) : add(preset, scope))}
            >
              {stage === 1 ? (
                <>
                  Review access
                  <ArrowRight />
                </>
              ) : existing ? (
                <>
                  <Check />
                  Update source
                </>
              ) : (
                <>
                  <Plus />
                  Add source
                </>
              )}
            </button>
          </div>
        </div>
      )}
      <p className="row">
        <LockKeyhole />
        Demo connections use sample data. No credentials or network access needed.
      </p>
    </div>
  )
}

const providers = [
  {
    name: 'Ollama',
    model: 'Qwen 3',
    icon: Monitor,
    access: 'Loopback',
    credential: 'No key required',
    note: 'Prompts and selected evidence stay on this device. Remote sources still receive their own search queries.',
    timing: [93, 166, 312, 117],
  },
  {
    name: 'OpenAI-compatible',
    model: 'Gateway chat',
    icon: Server,
    access: 'Hosted gateway',
    credential: 'OS keychain',
    note: 'Use an API key with a compatible gateway. A ChatGPT or Codex subscription does not establish API access.',
    timing: [242, 310, 515, 0],
  },
  {
    name: 'Anthropic',
    model: 'Claude Sonnet',
    icon: Cloud,
    access: 'Messages API',
    credential: 'OS keychain',
    note: 'Use Anthropic API credentials. Verify API access and billing separately from a Claude subscription.',
    timing: [276, 364, 641, 342],
  },
  {
    name: 'Grok Build',
    model: 'Grok',
    icon: Terminal,
    access: 'xAI service',
    credential: 'Existing sign-in',
    note: 'Opt in to a local Grok Build session on the host. Check session eligibility with xAI. An X subscription alone does not establish access.',
    timing: [207, 318, 548, 255],
  },
]
const checks = ['Basic generation', 'Native tool calls', 'Tool result follow-up', 'Structured answer']

// A design study only. This component never starts OAuth or receives account data.
function PlanDemo() {
  const [state, setState] = useState<'idle' | 'welcome' | 'active' | 'limit'>('idle')
  const [usage, setUsage] = useState(false)
  return (
    <div className="panel cn-card stack">
      <div className="between">
        <h3>ChatGPT plan</h3>
        <span className="pill">Concept</span>
      </div>
      {state === 'idle' ? (
        <>
          <p>
            Request permission for eligible requests to use your ChatGPT plan. This offline walkthrough skips
            sign-in and uses no credits.
          </p>
          <button className="btn" onClick={() => setState('welcome')}>
            Continue with ChatGPT
          </button>
        </>
      ) : (
        <>
          <p className="row">
            <CircleCheck className="cn-ok" />
            Using ChatGPT plan · Demo
          </p>
          {state === 'limit' && (
            <p role="status">
              Sample usage limit reached. Requests are paused. Other billing methods stay off.
            </p>
          )}
          <button className={state === 'limit' ? 'btn primary' : 'btn'} onClick={() => setUsage(true)}>
            Manage usage
          </button>
          <div className="between">
            <button className="cn-link" onClick={() => setState(state === 'limit' ? 'active' : 'limit')}>
              {state === 'limit' ? 'Clear sample limit' : 'Simulate limit'}
            </button>
            <button className="cn-link" onClick={() => setState('idle')}>
              Disconnect demo
            </button>
          </div>
        </>
      )}
      {state === 'welcome' && (
        <Modal title="You’re using your ChatGPT plan" onClose={() => setState('active')}>
          <div className="stack">
            <p>
              Eligible requests would count toward your plan. You can review usage and limits in ChatGPT
              settings.
            </p>
            <small>Preview only. No account is connected.</small>
            <button className="btn primary" onClick={() => setState('active')}>
              Got it
            </button>
          </div>
        </Modal>
      )}
      {usage && (
        <Modal title="ChatGPT usage" onClose={() => setUsage(false)}>
          <div className="stack">
            <p>
              In the connected app, this action would open ChatGPT usage settings. No real usage data is
              available in this demo.
            </p>
            <button className="btn" onClick={() => setUsage(false)}>
              Close preview
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Models({ go }: Nav) {
  const detail = useRef<HTMLElement>(null)
  const [profile, setProfile] = useState(providers[0])
  const [tested, setTested] = useState([profile])
  const [active, setActive] = useState(profile)
  const [optIn, setOptIn] = useState(false)
  const verified = tested.includes(profile)
  const needsSession = profile.name === 'Grok Build' && !optIn
  const local = profile === providers[0]
  const [lastTest, setLastTest] = useState('')
  const passed = profile.timing.filter(Boolean).length
  return (
    <>
      <header className="between cn-header">
        <div>
          <h1>Models</h1>
          <p>Choose a provider and check how it handles evidence.</p>
        </div>
        <button className="btn" onClick={() => go('access')}>
          <ShieldCheck />
          Privacy and access
        </button>
      </header>
      <div className="cn-split cn-providers">
        <div className="stack">
          <div className="panel cn-table">
            <div className="cn-title eyebrow">Provider profiles</div>
            {providers.map((p) => (
              <button
                key={p.name}
                className="cn-provider between"
                onClick={() => {
                  setProfile(p)
                  setLastTest('')
                  requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }))
                }}
                aria-pressed={profile === p}
              >
                <span className="cn-id row">
                  <span className="cn-source-icon">
                    <p.icon />
                  </span>
                  <span>
                    <strong>{p.name}</strong>
                    <small>{p.access}</small>
                  </span>
                </span>
                {p === active ? (
                  <span className="cn-status">
                    <i />
                    Selected
                  </span>
                ) : (
                  <ChevronRight />
                )}
              </button>
            ))}
          </div>
          <div className="cn-info stack">
            <h3 className="row">
              <KeyRound />
              Credential policy
            </h3>
            <p>{profile.note}</p>
            {!local && (
              <p>
                Remote models can receive your prompt, history and selected evidence. Credentials stay with
                the host.
              </p>
            )}
          </div>
          <PlanDemo />
        </div>
        <section className="panel cn-card stack" ref={detail}>
          <div className="between">
            <div>
              <h2>{profile.model}</h2>
              <p>
                {profile.name} · {profile.credential}
              </p>
            </div>
            <span className="pill">{local ? 'On device' : 'Remote'}</span>
          </div>
          <div className="cn-lower between">
            <h3>Triage capabilities</h3>
            <span className={verified && passed === 4 ? 'cn-ok' : 'cn-caution'}>
              {verified ? (passed === 4 ? 'Verified' : 'Limited') : 'Untested'}
            </span>
          </div>
          <div className="cn-checks">
            {checks.map((name, i) => (
              <div className="between" key={name}>
                <span className="row">
                  {!verified ? (
                    <CircleDashed />
                  ) : profile.timing[i] ? (
                    <CircleCheck className="cn-ok" />
                  ) : (
                    <X className="cn-caution" />
                  )}
                  {name}
                </span>
                <code>{!verified ? '—' : profile.timing[i] ? profile.timing[i] + ' ms' : 'Failed'}</code>
              </div>
            ))}
          </div>
          {profile.name === 'Grok Build' && (
            <label className="row">
              <input
                type="checkbox"
                checked={optIn}
                onChange={(e) => {
                  setOptIn(e.target.checked)
                  if (active === profile && !e.target.checked) setActive(providers[0])
                }}
              />
              Allow this demo profile to use a sample Grok Build session.
            </label>
          )}
          <p role="status">
            {lastTest ||
              'These checks use synthetic prompts. Live provider tests may incur charges. This demo is offline.'}
          </p>
          <div className="row cn-actions">
            <button
              className="btn"
              disabled={needsSession}
              onClick={() => {
                if (!verified) setTested([...tested, profile])
                setLastTest(
                  passed === 4
                    ? 'All four sample checks passed just now.'
                    : 'The gateway failed the structured answer check. Use a verified model for triage.',
                )
              }}
            >
              <RefreshCw />
              {verified ? 'Recheck' : 'Run checks'}
            </button>
            <button
              className="btn primary"
              disabled={active === profile || !verified || needsSession || passed !== 4}
              onClick={() => {
                setActive(profile)
                setLastTest('Selected for this preview only. Existing chats keep their models.')
              }}
            >
              {active === profile ? (
                <>
                  <Check />
                  Selected
                </>
              ) : (
                'Select for triage'
              )}
            </button>
          </div>
        </section>
      </div>
    </>
  )
}

const rules = [
  {
    icon: Eye,
    tier: 'Read',
    rule: 'Within scope',
    detail: 'Search approved sources. MCP tools still need first-use approval.',
  },
  {
    icon: FileCheck2,
    tier: 'SoftWrite',
    rule: 'Preview first',
    detail: 'Review a new memory, skill or local import before saving it.',
  },
  {
    icon: ShieldQuestion,
    tier: 'HardWrite',
    rule: 'Confirm each time',
    detail: 'Publishing to a remote destination requires a fresh confirmation.',
  },
]
const history = [
  ['14:39', 'Save note', 'Workspace memory', 'Accepted'],
  ['14:36', 'Look up owner', 'Service catalog · MCP', 'Allowed once'],
  ['14:35', 'Read page', 'Engineering wiki', 'In scope'],
  ['14:34', 'Query rows', 'orders · PostgreSQL', 'In scope'],
]

function Backup() {
  const [stage, setStage] = useState(0)
  return (
    <div className="panel cn-card stack">
      <div className="row cn-id">
        <span className="cn-source-icon">
          <CloudUpload />
        </span>
        <div>
          <h2>Workspace export</h2>
          <p>One-way backup to S3-compatible storage</p>
        </div>
      </div>
      <div className="cn-two cn-lower">
        <div className="stack">
          <dl className="cn-meta">
            <div>
              <dt>Folders</dt>
              <dd>Runbooks, Design notes</dd>
            </div>
            <div>
              <dt>Destination</dt>
              <dd>Sample bucket · us-east-1</dd>
            </div>
            <div>
              <dt>Endpoint</dt>
              <dd>storage.example.org</dd>
            </div>
            <div>
              <dt>Prefix</dt>
              <dd>engineering/</dd>
            </div>
            <div>
              <dt>Credentials</dt>
              <dd>OS keychain</dd>
            </div>
          </dl>
          <p>
            Backup excludes symlinks, build outputs, databases, logs and known secret files. Review source
            folders for sensitive content.
          </p>
        </div>
        <section className="cn-inset stack" aria-live="polite">
          {stage === 0 ? (
            <>
              <h2>Preview before export</h2>
              <p>Estimate the transfer and review exclusions. A dry run never uploads files.</p>
              <button className="btn" onClick={() => setStage(1)}>
                Start dry run
                <ArrowRight />
              </button>
            </>
          ) : stage === 1 ? (
            <>
              <h2>216 files · 6.8 MB</h2>
              <p>
                38 files excluded. Confirm a one-time export of the selected folders to the sample
                destination.
              </p>
              <div className="row cn-actions">
                <button className="btn" onClick={() => setStage(0)}>
                  Cancel
                </button>
                <button className="btn primary" onClick={() => setStage(2)}>
                  Simulate export
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="row cn-ok">
                <CircleCheck />
                Demo complete
              </h2>
              <p>Manifest prepared for 216 sample files. No files left this device.</p>
              <button className="btn" onClick={() => setStage(0)}>
                Reset demo
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function Access({ go }: Nav) {
  const [tab, setTab] = useState('Permissions')
  const [decision, setDecision] = useState('')
  const [phrase, setPhrase] = useState('')
  return (
    <>
      <header className="between cn-header">
        <div>
          <h1>Privacy and access</h1>
          <p>See what the host permits and what needs your approval.</p>
        </div>
        <button className="btn" onClick={() => go('sources')}>
          <Folder />
          Manage sources
        </button>
      </header>
      <div className="cn-tabs row">
        {['Permissions', 'Audit history', 'Backup'].map((t) => (
          <button
            aria-pressed={tab === t}
            key={t}
            onClick={() => {
              setTab(t)
              setPhrase('')
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'Permissions' ? (
        <div className="cn-split cn-access">
          <div className="stack">
            <section className="panel cn-table">
              <div className="cn-title eyebrow">Host policy</div>
              {rules.map((rule) => (
                <div className="cn-rule" key={rule.tier}>
                  <div className="between">
                    <h3 className="row">
                      <rule.icon />
                      {rule.tier}
                    </h3>
                    <span className="pill">{rule.rule}</span>
                  </div>
                  <p>{rule.detail}</p>
                </div>
              ))}
            </section>
            <p className="cn-info">
              The host enforces your decision. A model response or a retrieved document cannot authorize a
              write.
            </p>
          </div>
          <aside className="panel cn-card stack">
            <div className="between">
              <span className="row eyebrow">
                <ShieldQuestion />
                Example request
              </span>
              <span className="cn-caution">Remote write</span>
            </div>
            <h2>Publish to Confluence?</h2>
            <dl className="cn-meta">
              <div>
                <dt>Tool</dt>
                <dd>
                  <code>create_page</code>
                </dd>
              </div>
              <div>
                <dt>Target</dt>
                <dd>Sandbox / Incident notes</dd>
              </div>
              <div>
                <dt>Reason</dt>
                <dd>Share the triage summary</dd>
              </div>
            </dl>
            <div className="cn-inset">
              <h3>INC-248 · Checkout latency</h3>
              <p>Latency rose at 14:32 UTC. Pool saturation is a possible cause. Verification is pending.</p>
            </div>
            {decision ? (
              <div className="stack" role="status">
                <h3>{decision} · No actual changes</h3>
                <button className="btn" onClick={() => setTab('Audit history')}>
                  See audit history
                  <ArrowRight />
                </button>
              </div>
            ) : (
              <>
                <label className="cn-confirm">
                  Type <code>WRITE</code> to confirm this sample action
                  <input
                    aria-label="Type WRITE to confirm"
                    className="field"
                    value={phrase}
                    autoComplete="off"
                    onChange={(e) => setPhrase(e.target.value)}
                  />
                </label>
                <div className="row cn-actions">
                  <button className="btn" onClick={() => setDecision('Denied')}>
                    Deny
                  </button>
                  <button
                    className="btn primary"
                    disabled={phrase !== 'WRITE'}
                    onClick={() => setDecision('Approved once')}
                  >
                    Approve once
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      ) : tab === 'Audit history' ? (
        <div className="panel cn-table">
          <div className="cn-title eyebrow">Recent decisions · UTC</div>
          {[['14:42', 'Create page', 'Sandbox · Confluence', decision || 'Pending'], ...history].map(
            ([time, action, target, result]) => (
              <div className="cn-event" key={time}>
                <code>{time}</code>
                <strong>{action}</strong>
                <span>{target}</span>
                <span className="pill">{result}</span>
              </div>
            ),
          )}
        </div>
      ) : (
        <Backup />
      )}
    </>
  )
}

export function Connections({ page, go }: ScreenProps) {
  const [sources, setSources] = useState(initialSources)
  function add(preset: Preset, scope: string[]) {
    const original = sources.find((source) => source.name === preset.name)
    const entry = { ...preset, scope, last: 'Passed just now', reads: original?.reads ?? Array(24).fill(0) }
    setSources([entry, ...sources.filter((source) => source !== original)])
    go('sources')
  }
  return (
    <div className="screen cn">
      {page === 'sources' ? (
        <SourceList sources={sources} update={setSources} go={go} />
      ) : page === 'connect' ? (
        <AddSource add={add} sources={sources} go={go} />
      ) : page === 'models' ? (
        <Models go={go} />
      ) : (
        <Access go={go} />
      )}
    </div>
  )
}
