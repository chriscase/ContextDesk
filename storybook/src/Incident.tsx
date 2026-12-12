import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock3,
  Columns2,
  Database,
  FileArchive,
  FileCode,
  FileText,
  GitBranch,
  GitCompare,
  Layers,
  List,
  LockKeyhole,
  MessageSquare,
  Microscope,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Waypoints,
  X,
} from 'lucide-react'
import { examples, type DeskProps } from './workspace'
import { Modal } from './ui'
import './styles/incident.css'

type Nav = Pick<DeskProps, 'go'>

// Ten-second buckets. The chart and detail navigator share the same UTC clock.
const peak = 72
const buckets = Array.from({ length: 120 }, (_, i) => i)
const clock = (i: number, seconds = 0) =>
  new Date(Date.UTC(2026, 11, 12, 14, 20, 10 * i + seconds)).toISOString().slice(11, 19)

function volume(i: number, lane: number) {
  const pulse = (at: number, width: number) => Math.exp(-(((i - at) / width) ** 2))
  const pattern = 24 * Math.sin(i * 39 + lane) + 16 * Math.sin(i * 1.92) + 17 * Math.cos(i * 19.2)
  const surge = pulse(peak - lane, 5) + 0.4 * pulse(peak - 9, 2) + 0.52 * pulse(peak + 11, 3)
  return Math.round(
    82 -
      20 * lane +
      pattern +
      104 * pulse(27 - lane, 4) +
      surge * (390 - lane * 120 + pattern * 2) +
      94 * pulse(105, 2),
  )
}

export const series = [0, 1].map((lane) => buckets.map((i) => volume(i, lane)))
const totals = series.map((values) => values.reduce((sum, value) => sum + value, 0))
const count = (n: number) => n.toLocaleString('en-US')
const total = totals[0] + totals[1]
const services = ['API gateway', 'Payments']
const files = ['gateway.jsonl', 'payments.log']
const identifier = 'INC-248'
const trace = '8fa21d'

function Timeline({ bucket, select }: { bucket: number; select: (i: number) => void }) {
  const [hover, setHover] = useState<number>()
  const pointer = hover ?? bucket
  const x = (i: number) => (i * 1000) / (buckets.length - 1)
  const y = (n: number) => 120 - n / 5
  return (
    <section className="panel inc-timeline">
      <div className="between">
        <h3 className="row">
          Event volume <small>per 10s</small>
        </h3>
        <div className="row inc-legend">
          {services.map((name, lane) => (
            <span key={name} className="row">
              <i className={lane ? 'pay' : 'api'} />
              {name}
              <b>{series[lane][pointer]}</b>
            </span>
          ))}
        </div>
      </div>
      <div className="inc-chart">
        <div className="inc-y-axis">
          {[600, 400, 200, 0].map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
          {[0, 40, 80, 120].map((h) => (
            <path key={h} d={`M0 ${h}H1000`} stroke="var(--border)" strokeDasharray="4 4" />
          ))}
          <rect x={x(peak - 3)} width={x(7)} height="120" fill="var(--amber)" opacity=".075" />
          {series.map((values, lane) => {
            const line = values.map((n, i) => `${i ? 'L' : 'M'}${x(i)} ${y(n)}`).join(' ')
            const color = lane ? 'var(--green)' : 'var(--accent)'
            return (
              <g key={lane} color={color}>
                <defs>
                  <linearGradient id={`volume-${lane}`} x2="0" y2="1">
                    <stop stopColor={color} stopOpacity=".36" />
                    <stop offset="1" stopColor={color} stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <path d={`${line}L1000 120H0Z`} fill={`url(#volume-${lane})`} />
                <path
                  d={line}
                  fill="none"
                  stroke={color}
                  strokeLinejoin="round"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
          <path d={`M${x(pointer)} 0v120`} stroke="var(--muted)" strokeDasharray="3 3" />
        </svg>
        {series.map((values, lane) => (
          <i
            key={lane}
            className={lane ? 'pay' : 'api'}
            style={{ left: `${x(pointer) / 10}%`, top: `${y(values[pointer]) / 1.2}%` }}
          />
        ))}
        <span className="inc-cursor" style={{ left: `clamp(34px, ${x(pointer) / 10}%, 100% - 34px)` }}>
          {clock(pointer)}
        </span>
        <input
          type="range"
          aria-label="Seek to time in logs"
          aria-valuetext={`${clock(bucket)} UTC`}
          min={0}
          max={119}
          value={bucket}
          onChange={(e) => select(e.target.valueAsNumber)}
          onKeyDown={() => setHover(undefined)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            setHover(Math.min(119, Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * 119))))
          }}
          onPointerLeave={() => setHover(undefined)}
        />
        <div className="inc-x-axis">
          {[0, 4, 8, 10, 12, 16, 20].map((minute) => (
            <span key={minute} style={{ left: `${minute * 5}%` }}>
              {clock(minute * 6).slice(0, 5)}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

type LogRow = {
  time: string
  lane: number
  level: 'INFO' | 'WARN' | 'ERROR'
  message: string
  traceId?: string
}
const incidentRows: LogRow[] = [
  { time: '14:32:01.800', lane: 0, level: 'INFO', message: 'POST /checkout started', traceId: trace },
  { time: '14:32:01.814', lane: 1, level: 'INFO', message: 'Payment intent received', traceId: trace },
  { time: '14:32:01.953', lane: 1, level: 'WARN', message: 'Pool wait queue depth=12' },
  { time: '14:32:02.104', lane: 1, level: 'ERROR', message: 'Pool exhausted · 40/40 in use', traceId: trace },
  { time: '14:32:02.481', lane: 0, level: 'ERROR', message: '504 · POST /checkout', traceId: trace },
  { time: '14:32:02.481', lane: 1, level: 'WARN', message: 'Caller deadline exceeded', traceId: trace },
  { time: '14:32:02.612', lane: 0, level: 'WARN', message: 'Retry budget reached' },
  { time: '14:32:03.021', lane: 1, level: 'INFO', message: 'Connection returned · 39/40' },
  { time: '14:32:03.115', lane: 0, level: 'INFO', message: 'GET /health · 200' },
]

function sampleRows(bucket: number): LogRow[] {
  if (bucket === peak) return incidentRows
  const busy = series[1][bucket] > 175
  return [
    { time: clock(bucket) + '.132', lane: 0, level: 'INFO', message: 'GET /health · 200' },
    {
      time: clock(bucket, 1) + '.211',
      lane: 1,
      level: 'INFO',
      message: 'Pool check · ' + (busy ? '38/40' : '14/40') + ' in use',
    },
    { time: clock(bucket, 2) + '.040', lane: 0, level: 'INFO', message: 'POST /checkout started' },
    { time: clock(bucket, 2) + '.081', lane: 1, level: 'INFO', message: 'Payment intent received' },
    {
      time: clock(bucket, 3) + '.350',
      lane: 1,
      level: busy ? 'WARN' : 'INFO',
      message: busy ? 'Pool wait queue depth=8' : 'Connection acquired',
    },
    {
      time: clock(bucket, 4) + '.019',
      lane: 0,
      level: busy ? 'WARN' : 'INFO',
      message: busy ? 'Upstream response delayed' : '201 · POST /checkout',
    },
    { time: clock(bucket, 5) + '.900', lane: 1, level: 'INFO', message: 'Probe complete' },
  ]
}

// One-shot navigation target shared by the console and frozen evidence links.
let targetEvent: LogRow | undefined
export function focusIncidentEvent(seq: number) {
  targetEvent = seq === 16954 ? incidentRows[3] : seq === 16967 ? incidentRows[4] : undefined
}

function Explorer({ go, desk }: Pick<DeskProps, 'go' | 'desk'>) {
  const [bucket, setBucket] = useState(peak)
  const [level, setLevel] = useState('All levels')
  const [query, setQuery] = useState('')
  const [merged, setMerged] = useState(false)
  const [selected, setSelected] = useState(targetEvent)
  useEffect(() => {
    targetEvent = undefined
  }, [])
  const rows = sampleRows(bucket).filter(
    (row) =>
      (level === 'All levels' || row.level === level) &&
      [services[row.lane], row.time, row.message, row.traceId]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  const times = [...new Set(rows.map((row) => row.time))]
  function reset() {
    setQuery('')
    setBucket(peak)
    setLevel('All levels')
  }
  function entry(row: LogRow) {
    return (
      <button
        type="button"
        key={row.lane}
        className={`inc-entry ${row.level}`}
        onClick={() => setSelected(row)}
      >
        <span className="inc-lane">{services[row.lane]}</span>
        <b>{row.level}</b>
        <span>{row.message}</span>
        {row.traceId && <span className="inc-trace">{row.traceId}</span>}
      </button>
    )
  }
  return (
    <>
      <header className="between inc-header">
        <div>
          <h1>Checkout latency</h1>
          <div className="row inc-sub">
            <Database />
            {count(total)} events <span>·</span> 2 sources <span>·</span> 14:20 – 14:40 UTC
          </div>
        </div>
        <div className="row inc-actions">
          <button className="btn" onClick={() => go('import')}>
            <FileArchive />
            Import
          </button>
          <button className="btn" onClick={() => go('quality')}>
            <Activity />
            Log quality
          </button>
          <button className="btn" onClick={() => go('map')}>
            <Waypoints />
            Evidence map
          </button>
          <button className="btn primary" onClick={() => go('war')}>
            <Users />
            War Room
          </button>
        </div>
      </header>
      <Timeline bucket={bucket} select={setBucket} />
      <aside className="inc-insight row">
        <Sparkles />
        <div>
          <h3>Possible connection</h3>
          <p>
            Payments hit its connection limit <strong>377 ms</strong> before a gateway 504 on the same trace.
          </p>
        </div>
        <div className="row inc-trace-actions">
          <button
            className="btn small"
            onClick={() => {
              reset()
              if (query !== trace || bucket !== peak) setQuery(trace)
            }}
          >
            <Waypoints />
            {query === trace && bucket === peak ? 'Show all' : 'Trace ' + trace}
          </button>
          <button
            className="btn small"
            title={examples[1]}
            onClick={() => {
              desk.setThread([examples[1]])
              go('ask')
            }}
          >
            <MessageSquare />
            Ask about logs
          </button>
        </div>
      </aside>
      <section className="panel inc-browser">
        <div className="between inc-tools">
          <div className="row inc-query">
            <Search />
            <input
              placeholder="Filter sample events…"
              aria-label="Filter sample events"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button aria-label="Clear filter" onClick={() => setQuery('')}>
                <X />
              </button>
            )}
          </div>
          <select
            className="field"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Log level"
          >
            {['All levels', 'ERROR', 'WARN', 'INFO'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <div className="row inc-segments">
            <button aria-pressed={!merged} onClick={() => setMerged(false)}>
              <Columns2 />
              Aligned
            </button>
            <button aria-pressed={merged} onClick={() => setMerged(true)}>
              <List />
              Merged
            </button>
          </div>
        </div>
        <div className={merged ? 'inc-table merged' : 'inc-table'}>
          <div className="inc-table-head">
            <span className="row">
              <Clock3 />
              Time · UTC
            </span>
            <strong>Event</strong>
            {merged ? (
              <span>Chronology</span>
            ) : (
              services.map((s, i) => (
                <span key={s} className="row">
                  <i className={i ? 'pay' : 'api'} />
                  {s}
                  <small>{files[i]}</small>
                </span>
              ))
            )}
          </div>
          {times.map((time) => {
            const events = rows.filter((r) => r.time === time)
            return (
              <div className="inc-log" key={time}>
                <time>{time}</time>
                {merged ? (
                  <div>{events.map(entry)}</div>
                ) : (
                  services.map((s, i) => (
                    <div key={s} className="inc-cell">
                      {events.filter((r) => r.lane === i).map(entry)}
                    </div>
                  ))
                )}
              </div>
            )
          })}
        </div>
        <div className="between inc-foot">
          <span>
            {rows.length ? `${rows.length} sample events` : 'No matching events'} · {clock(bucket)} UTC
          </span>
          <button onClick={reset}>Reset to spike</button>
        </div>
      </section>
      {selected && (
        <Modal title="Event details" onClose={() => setSelected(undefined)}>
          <div className="stack">
            <span className="row">
              <i className={selected.lane ? 'pay' : 'api'} />
              {services[selected.lane]} · {files[selected.lane]}
            </span>
            <code className="inc-code">
              {selected.time} UTC · {selected.level}
              <br />
              {selected.message}
            </code>
            <p className="muted">Trace ID · {selected.traceId ?? 'Unavailable'}</p>
            <div className="row">
              {selected.traceId && (
                <button
                  className="btn"
                  onClick={() => {
                    reset()
                    setQuery(trace)
                    setSelected(undefined)
                  }}
                >
                  Isolate trace
                </button>
              )}
              <button className="btn primary" onClick={() => go('war')}>
                Open investigation <ArrowRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

function ImportPane({ go }: Nav) {
  const [accepted, setAccepted] = useState(false)
  return (
    <>
      <header className="between inc-header">
        <div>
          <h1>{accepted ? 'Import complete' : 'Review log import'}</h1>
          <p className="inc-sub">Checkout latency · {identifier} · Local archive</p>
        </div>
        <span className="row inc-private">
          <ShieldCheck />
          On-device processing
        </span>
      </header>
      <div className="inc-split">
        <section className="panel">
          <div className="row inc-archive">
            <FileArchive />
            <div>
              <h2>checkout.zip</h2>
              <p className="inc-sub">3 files · 5.2 MB uncompressed</p>
            </div>
          </div>
          <h3 className="inc-label eyebrow">{accepted ? 'Imported sources' : 'Ready to import'}</h3>
          {files.map((file, i) => (
            <details className="inc-file" key={file} open={!i}>
              <summary className="row">
                <FileCode />
                <div>
                  <h3>{file}</h3>
                  <p>
                    {services[i]} · {i ? 'Logfmt' : 'JSON'} · UTC
                  </p>
                </div>
                <small>{i ? '2.1' : '3.1'} MB</small>
                <ChevronDown />
              </summary>
              <code className="inc-code">
                {i
                  ? 'time=14:32:02.104Z level=error trace_id=8fa21d msg="Pool exhausted" active=40 max=40'
                  : '{"time":"14:32:02.481Z","level":"error","trace_id":"8fa21d","path":"/checkout","status":504}'}
              </code>
            </details>
          ))}
          <h3 className="inc-label eyebrow">Skipped</h3>
          <div className="row inc-file">
            <FileText />
            <div>
              <h3>README.md</h3>
              <p>Supporting document · No log events</p>
            </div>
          </div>
        </section>
        <section className="panel stack inc-summary">
          <h2>{accepted ? 'Analysis ready' : 'Import plan'}</h2>
          {accepted ? (
            <>
              <p className="row inc-private">
                <CircleCheck />
                Two sources indexed
              </p>
              <p className="muted">{count(total)} events · 184 templates</p>
              <p>Both files have explicit timestamps. You can align events on the same UTC clock.</p>
              <button className="btn primary" onClick={() => go('logs')}>
                Open Log Explorer <ArrowRight />
              </button>
              <button className="btn" onClick={() => go('quality')}>
                Check log quality
              </button>
            </>
          ) : (
            <>
              {[
                ['Review sources', 'Only the two log files will be included.'],
                ['Parse and redact', 'Mask detected secrets and sensitive parameters before storage.'],
                [
                  'Index locally',
                  'Group repeated messages into templates. Keep individual events available.',
                ],
              ].map(([label, detail], i) => (
                <div className="row inc-plan" key={label}>
                  <span>{i + 1}</span>
                  <div>
                    <h3>{label}</h3>
                    <p>{detail}</p>
                  </div>
                </div>
              ))}
              <button className="btn primary" onClick={() => setAccepted(true)}>
                Import 2 files <ArrowRight />
              </button>
              <button className="btn ghost" onClick={() => go('logs')}>
                Cancel
              </button>
            </>
          )}
        </section>
      </div>
    </>
  )
}

const metrics = [
  ['Timestamp certainty', 100, 'All events have a timezone.'],
  ['Selection coverage', 100, 'Both selected log files imported.'],
  ['Parse structure', 100, 'JSON and logfmt records.'],
  ['Stored level usefulness', 100, 'Known level on each event.'],
  ['Noise concentration', 65, 'One pattern accounts for 32% of events.'],
  ['Trace ID coverage', 12, 'Only 12% include a parsed trace ID.'],
] as const

function Quality({ go }: Nav) {
  return (
    <>
      <header className="between inc-header">
        <div>
          <h1>Log quality</h1>
          <p className="inc-sub">Checkout latency · {count(total)} events · 184 templates</p>
        </div>
        <button className="btn primary" onClick={() => go('logs')}>
          Explore events <ArrowRight />
        </button>
      </header>
      <section className="panel inc-grade">
        <div className="inc-score">
          <svg viewBox="0 0 110 110" aria-hidden="true">
            <circle cx="55" cy="55" r="48" fill="none" stroke="var(--border)" strokeWidth="7" />
            <circle
              cx="55"
              cy="55"
              r="48"
              fill="none"
              stroke="var(--green)"
              strokeWidth="7"
              pathLength="100"
              strokeDasharray="81 100"
              strokeLinecap="round"
              transform="rotate(-90 55 55)"
            />
          </svg>
          <strong>
            81<small>/100</small>
          </strong>
        </div>
        <div>
          <h2>Good · 2 findings to review</h2>
          <p className="muted">
            Timing is reliable across sources. Missing trace IDs make it harder to connect requests between
            services.
          </p>
        </div>
        <span className="row inc-private">
          <ShieldCheck />
          Local assessment · v1
        </span>
      </section>
      <div className="inc-split">
        <section className="panel inc-metrics">
          <h2>Dimension scores</h2>
          {metrics.map(([label, score, detail]) => (
            <div key={label}>
              <div className="between">
                <h3>{label}</h3>
                <code>{score}</code>
              </div>
              <svg preserveAspectRatio="none" viewBox="0 0 100 4" aria-hidden="true">
                <rect width="100" height="4" fill="var(--border)" />
                <rect
                  width={score}
                  height="4"
                  fill={score === 100 ? 'var(--green)' : score < 20 ? 'var(--red)' : 'var(--amber)'}
                />
              </svg>
              <p>{detail}</p>
            </div>
          ))}
        </section>
        <section className="panel inc-summary stack">
          <h2>Engineering hints</h2>
          <article className="inc-hint">
            <span className="eyebrow">High priority</span>
            <h3>Carry the trace through checkout</h3>
            <p>
              Log the same W3C trace ID on each request path. Check that the parser recognizes{' '}
              <code>trace_id</code> on 80% or more of events after import.
            </p>
            <details>
              <summary>View evidence</summary>
              <p>
                3,376 of {count(total)} events include a parsed trace ID. IDs inside free text may be missed.
              </p>
            </details>
          </article>
          <article className="inc-hint">
            <span className="eyebrow">Review suggested</span>
            <h3>Inspect repeated health checks</h3>
            <p>
              Check whether successful probes can be logged less often. Retain every error and fatal event.
            </p>
            <details>
              <summary>View evidence</summary>
              <p>
                Template 17 · GET /health · 200 appears 9,001 times. Frequency alone cannot establish noise.
              </p>
            </details>
          </article>
          <button className="btn" onClick={() => go('console')}>
            Inspect in console <ArrowRight />
          </button>
        </section>
      </div>
    </>
  )
}

const evidence = [
  {
    time: '14:29:00.000',
    icon: GitBranch,
    tone: 'blue',
    source: 'release.txt',
    title: 'Release v2.18.4 deployed',
    description: 'The checkout API rollout completed in production.',
    sample: '14:29:00.000Z · checkout-api · v2.18.4\nRollout complete · 8/8 replicas ready',
  },
  {
    time: '14:32:02.104',
    icon: Database,
    tone: 'amber',
    source: 'payments.log',
    title: 'Payments reached its pool limit',
    description: 'The pool reported 40 connections in use out of 40.',
    sample: '14:32:02.104Z · ERROR · log_event:16954\nPool exhausted · 40/40 in use\ntrace_id=8fa21d',
  },
  {
    time: '14:32:02.481',
    icon: Activity,
    tone: 'red',
    source: 'gateway.jsonl',
    title: 'Gateway returned a 504',
    description: 'The same checkout request timed out 377 ms later.',
    sample: '14:32:02.481Z · ERROR · log_event:16967\n504 · POST /checkout\ntrace_id=8fa21d',
  },
] as const
type Evidence = (typeof evidence)[number]
type ShowEvidence = { show: (item: Evidence) => void }
const notes = [
  {
    author: 'Maya Chen',
    time: '14:41',
    text: 'Checkout requests are timing out. I added the release record so we can check the timing.',
  },
  {
    author: 'Sam Rivera',
    time: '14:44',
    text: 'I found trace 8fa21d in both logs. The payments pool was full just before the gateway timed out.',
  },
  {
    author: 'Chris Case',
    time: '14:47',
    text: 'Snapshot 04 is frozen. Let’s check whether this also happened before the rollout.',
  },
]

// Keep confirmed edits through navigation, but reset the fixture on reload.
let conversation = notes
let decision: { action: string; owner: string; rationale: string } | undefined

function Discussion() {
  const [draft, setDraft] = useState('')
  const [posted, setPosted] = useState(conversation)
  return (
    <aside className="panel inc-notes stack">
      <h2 className="row">
        <MessageSquare />
        Discussion <span className="pill">{posted.length}</span>
      </h2>
      {posted.map(({ author, time, text }, i) => (
        <article className="row" key={i}>
          <span className="inc-person">
            {author
              .split(' ')
              .map((part) => part[0])
              .join('')}
          </span>
          <div>
            <div className="row">
              <h3>{author}</h3>
              <small>{time}</small>
            </div>
            <p>{text}</p>
          </div>
        </article>
      ))}
      <form
        className="inc-note-input row"
        onSubmit={(e) => {
          e.preventDefault()
          if (!draft.trim()) return
          conversation = [...posted, { author: 'Chris Case', time: 'Now', text: draft.trim() }]
          setPosted(conversation)
          setDraft('')
        }}
      >
        <input
          aria-label="Add a note"
          placeholder="Add a note…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn primary small" disabled={!draft.trim()} aria-label="Post note">
          <ArrowUp />
        </button>
      </form>
    </aside>
  )
}

function WarRoom({ show, go }: ShowEvidence & Nav) {
  const [inventory, setInventory] = useState(false)
  return (
    <>
      <header className="between inc-header">
        <div>
          <button className="inc-all-cases" onClick={() => go('team')}>
            All investigations <ChevronRight size={13} />
          </button>
          <div className="row inc-room-title">
            <h1>Checkout latency</h1>
            <span className="pill">SEV 2</span>
          </div>
          <p className="inc-sub">{identifier} · Investigating · Case lead Chris Case</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go('logs')}>
            <Columns2 />
            Log Explorer
          </button>
          <button className="btn primary" onClick={() => go('review')}>
            <GitCompare />
            Compare findings
          </button>
        </div>
      </header>
      <section className="panel inc-situation">
        <div>
          <span className="eyebrow">Situation</span>
          <h2>Why did checkout start timing out at 14:32 UTC?</h2>
          <p>
            Some customers saw a timeout after submitting payment. The number of affected orders is still
            unknown.
          </p>
        </div>
        <svg
          className="inc-signal"
          viewBox="0 0 180 64"
          role="img"
          aria-label="Event volume around the 14:32 UTC spike"
        >
          {series.map((values, lane) => (
            <polyline
              key={lane}
              points={values
                .slice(42, 102)
                .map((v, i) => `${i * 3},${62 - v / 10}`)
                .join(' ')}
              fill="none"
              stroke={lane ? 'var(--green)' : 'var(--accent)'}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          ))}
        </svg>
        <div className="stack">
          <h3 className="row">
            <LockKeyhole />
            Snapshot 04
          </h3>
          <p>3 items · Frozen at 14:47 UTC</p>
        </div>
      </section>
      <div className="inc-split inc-case">
        <section className="panel inc-records">
          <div className="between">
            <h2>{inventory ? 'Evidence' : 'Timeline'}</h2>
            <div className="row inc-segments">
              <button aria-pressed={!inventory} onClick={() => setInventory(false)}>
                <Clock3 />
                UTC
              </button>
              <button aria-pressed={inventory} onClick={() => setInventory(true)}>
                <Layers />
                Files
              </button>
            </div>
          </div>
          {evidence.map((item) => (
            <button
              className={`inc-event ${inventory ? 'by-file' : ''}`}
              key={item.source}
              onClick={() => show(item)}
            >
              <span className={`inc-node ${item.tone}`}>{inventory ? <FileCode /> : <item.icon />}</span>
              <span>
                <small>{inventory ? 'Imported · Snapshot 04' : item.time}</small>
                <strong>{inventory ? item.source : item.title}</strong>
                <span>{inventory ? item.title : item.description}</span>
                {!inventory && (
                  <span className="row inc-source">
                    <FileText />
                    {item.source}
                  </span>
                )}
              </span>
              <ChevronRight />
            </button>
          ))}
        </section>
        <Discussion />
      </div>
    </>
  )
}

const findings = [
  {
    name: 'Timeline',
    model: 'Qwen 3',
    icon: Waypoints,
    title: 'The failure crossed service boundaries',
    detail:
      'The payments pool was full 377 ms before the gateway timeout. Trace 8fa21d ties both events to the same request.',
    refs: [1, 2],
  },
  {
    name: 'Skeptic',
    model: 'GPT-OSS',
    icon: Microscope,
    title: 'Deployment impact remains unclear',
    detail:
      'The rollout finished three minutes earlier. We still need a baseline to establish whether pool pressure increased after the release.',
    refs: [0, 1],
  },
]

function Compare({ go, show }: Nav & ShowEvidence) {
  const [action, setAction] = useState(decision?.action ?? 'Build a checkout regression test')
  const [owner, setOwner] = useState(decision?.owner ?? 'Chris Case')
  const [confirmed, setConfirmed] = useState(!!decision)
  const [rationale, setRationale] = useState(
    decision?.rationale ?? 'Reproduce the timeout under pool pressure before deciding whether to roll back.',
  )
  return (
    <>
      <header className="between inc-header">
        <div>
          <h1>Compare findings</h1>
          <p className="inc-sub">{identifier} · Checkout latency · Two independent attempts</p>
        </div>
        <button className="btn" onClick={() => go('war')}>
          <Users />
          War Room
        </button>
      </header>
      <div className="panel inc-basis between">
        <div className="row">
          <LockKeyhole />
          <h3>Snapshot 04</h3>
          <span className="muted">3 items · Same evidence in both lanes</span>
        </div>
        <span className="row inc-private">
          <Check />
          Matched
        </span>
      </div>
      <section className="inc-lanes">
        {findings.map((finding) => (
          <article key={finding.name} className="panel stack">
            <div className="between">
              <h3 className="row">
                <finding.icon />
                {finding.name}
              </h3>
              <span className="pill">{finding.model} · Attempt 1</span>
            </div>
            <div>
              <h2>{finding.title}</h2>
              <p>{finding.detail}</p>
            </div>
            <div className="row">
              {finding.refs.map((i) => (
                <button className="btn small" key={i} onClick={() => show(evidence[i])}>
                  <FileCode />
                  {evidence[i].source}
                </button>
              ))}
            </div>
          </article>
        ))}
      </section>
      <div className="row inc-insight">
        <Sparkles />
        <div>
          <h3>Common ground</h3>
          <p>
            The pool reached capacity. Neither attempt establishes why it filled or whether the rollout caused
            the timeout.
          </p>
        </div>
      </div>
      <section className="panel inc-decision stack">
        {confirmed ? (
          <>
            <h2 className="row">
              <CircleCheck />
              Decision recorded
            </h2>
            <p>
              <strong>{action}</strong> · {owner}
              <br />
              {rationale}
            </p>
            <div className="row">
              {action.startsWith('Build') && (
                <button className="btn primary" onClick={() => go('build')}>
                  Preview GrokPtah handoff <ArrowRight />
                </button>
              )}
              <button className="btn" onClick={() => setConfirmed(false)}>
                Revise decision
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Human decision</h2>
            <div className="inc-form">
              <label>
                Next action
                <select
                  className="field"
                  value={action}
                  onChange={(e) => {
                    setAction(e.target.value)
                    setRationale(
                      e.target.value.startsWith('Build')
                        ? 'Reproduce the timeout under pool pressure before deciding whether to roll back.'
                        : 'Compare pool usage before and after the rollout under similar request volume.',
                    )
                  }}
                >
                  <option>Build a checkout regression test</option>
                  <option>Gather pre-release metrics</option>
                </select>
              </label>
              <label>
                Owner
                <select className="field" value={owner} onChange={(e) => setOwner(e.target.value)}>
                  {notes.map(({ author }) => (
                    <option key={author}>{author}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Rationale
              <textarea
                className="field"
                rows={2}
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
              />
            </label>
            <div className="between">
              <small>Record as Chris Case · No agent will run.</small>
              <button
                className="btn primary"
                onClick={() => {
                  decision = { action, owner, rationale }
                  setConfirmed(true)
                }}
                disabled={!rationale.trim()}
              >
                Record decision <ArrowRight />
              </button>
            </div>
          </>
        )}
      </section>
    </>
  )
}

export function Incident({ page, go, desk }: DeskProps) {
  const [item, show] = useState<Evidence>()
  return (
    <div className="screen inc stack">
      {page === 'import' && <ImportPane go={go} />}
      {page === 'logs' && <Explorer go={go} desk={desk} />}
      {page === 'quality' && <Quality go={go} />}
      {page === 'war' && <WarRoom go={go} show={show} />}
      {page === 'review' && <Compare go={go} show={show} />}
      {item && (
        <Modal title={item.source} onClose={() => show(undefined)}>
          <div className="stack">
            <p className="row muted">
              <LockKeyhole />
              Frozen excerpt · Snapshot 04
            </p>
            <h3>{item.title}</h3>
            <code className="inc-code">{item.sample}</code>
            {item.source !== 'release.txt' && (
              <button
                className="btn"
                onClick={() => {
                  focusIncidentEvent(item.source === 'payments.log' ? 16954 : 16967)
                  show(undefined)
                  go('logs')
                }}
              >
                Inspect in Log Explorer <ArrowRight />
              </button>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
