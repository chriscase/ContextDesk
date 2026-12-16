import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Bot,
  BrainCircuit,
  Cable,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CirclePause,
  Clock3,
  Code2,
  FileCode2,
  FileText,
  FolderGit2,
  GitBranch,
  GitCompare,
  GitPullRequest,
  ListChecks,
  LockKeyhole,
  MessageSquare,
  NotebookTabs,
  Pencil,
  Play,
  Plus,
  Search,
  Server,
  ShieldCheck,
  SquareTerminal,
  Trash2,
  Waypoints,
  X,
} from 'lucide-react'
import { command, fixture, Signature, useApproval, useInspector, useRoster, type Agent } from './Agents'
import { brand } from './brand'
import type { ScreenProps } from './model'
import { Modal } from './ui'
import './styles/operations.css'

type Go = Pick<ScreenProps, 'go'>
function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="between ops-heading">
      <h1>{title}</h1>
      {children}
    </div>
  )
}
function Tabs({
  options,
  value,
  select,
}: {
  options: string[]
  value: string
  select: (val: string) => void
}) {
  return (
    <div className="ops-tabs">
      {options.map((k) => (
        <button key={k} aria-pressed={value === k} onClick={() => select(k)}>
          {k}
        </button>
      ))}
    </div>
  )
}
function Filter({ value, change }: { value: string; change: (next: string) => void }) {
  return (
    <label className="row field ops-search">
      <Search />
      <input
        type="search"
        aria-label="Filter records"
        placeholder="Search…"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
function Owner({ name }: { name: string }) {
  const [roster] = useRoster()
  return (
    <span className="ops-owner row">
      <Signature
        index={Math.max(
          0,
          roster.findIndex((a) => a.name === name),
        )}
      />
      {name}
    </span>
  )
}
function PickAgent({ name, choose }: { name: string; choose: (agent: Agent) => void }) {
  const [agents] = useRoster()
  return (
    <select
      className="field"
      aria-label="Agent"
      value={name}
      onChange={(e) => choose(agents.find((a) => a.name === e.target.value)!)}
    >
      {agents.map((a) => (
        <option key={a.name}>{a.name}</option>
      ))}
    </select>
  )
}
export type Work = {
  id: number
  title: string
  owner: string
  state: 'Queued' | 'Running' | 'Review' | 'Blocked' | 'Done' | 'Failed' | 'Cancelled'
  source: string
}
export const useWork = fixture<Work[]>([
  { id: 50, title: 'Summarize gateway retries', owner: 'Iris', state: 'Queued', source: 'Operator' },
  { id: 49, title: 'Review the new retry policy', owner: 'Vega', state: 'Running', source: 'Hourly routine' },
  {
    id: 48,
    title: 'Checkout regression test',
    owner: 'Atlas',
    state: 'Review',
    source: 'INC-248 · Run #184',
  },
  { id: 47, title: 'Draft the incident timeline', owner: 'Iris', state: 'Done', source: 'Evidence #04' },
  { id: 46, title: 'Rebuild the API index', owner: 'Quill', state: 'Blocked', source: 'Manual hold' },
  {
    id: 45,
    title: 'Summarize payment schema changes',
    owner: 'Quill',
    state: 'Failed',
    source: 'Input unavailable',
  },
  { id: 44, title: 'Review deployment notes', owner: 'Vega', state: 'Done', source: 'Hourly routine' },
])
export function useEnqueue() {
  const [work, update] = useWork()
  return (title: string, owner: string, source: string) => {
    update([{ id: work[0].id + 1, title, owner, source, state: 'Queued' }, ...work])
  }
}
function Queue({ go }: Go) {
  const [status] = useApproval()
  const [agents] = useRoster()
  const [work, update] = useWork()
  const add = useEnqueue()
  const [owner, setOwner] = useState('All agents')
  const [creating, create] = useState(false)
  const [title, setTitle] = useState('')
  const [agent, assign] = useState(agents[0])
  const rows = work
    .filter((w) => owner === 'All agents' || owner === w.owner)
    .map((w) =>
      w.id === 48 && status !== 'pending'
        ? { ...w, state: status === 'approved' ? ('Running' as const) : ('Blocked' as const) }
        : w,
    )
  const [selected, setSelected] = useState<Work | undefined>(() =>
    rows.find((row) => row.id === Number(location.hash.split('/')[1])),
  )
  const columns = [
    { name: 'Waiting', states: ['Queued', 'Blocked'], tone: 'muted' },
    { name: 'In progress', states: ['Running'], tone: 'blue' },
    { name: 'Needs input', states: ['Review', 'Failed'], tone: 'amber' },
    { name: 'Closed', states: ['Done', 'Cancelled'], tone: 'green' },
  ]
  function transition(item: Work, state: Work['state'], source: string) {
    update(work.map((w) => (w.id === item.id ? { ...w, state, source } : w)))
    setSelected(undefined)
  }
  return (
    <>
      <Heading title="Work queue">
        <div className="row">
          <select
            className="field"
            aria-label="Filter work by agent"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option>All agents</option>
            {agents.map((a) => (
              <option key={a.name}>{a.name}</option>
            ))}
          </select>
          <button
            className="btn primary"
            onClick={() => {
              assign(agents.find((a) => a.name === owner) ?? agents[0])
              create(true)
            }}
          >
            <Plus />
            New task
          </button>
        </div>
      </Heading>
      <div className="ops-board">
        {columns.map((col) => {
          const items = rows.filter((w) => col.states.includes(w.state))
          return (
            <section key={col.name}>
              <h3 className={'row gp-' + col.tone}>
                <i />
                {col.name}
                <small>{items.length}</small>
              </h3>
              {items.map((item) => (
                <button key={item.id} className="panel ops-ticket" onClick={() => setSelected(item)}>
                  <span className="between">
                    <code>W-{String(item.id).padStart(3, '0')}</code>
                    <span className={'pill gp-' + (item.state === 'Failed' ? 'red' : col.tone)}>
                      {item.state}
                    </span>
                  </span>
                  <b>{item.title}</b>
                  <span className="row">
                    <Waypoints />
                    {item.source}
                  </span>
                  <span className="between">
                    <Owner name={item.owner} />
                    <ChevronRight />
                  </span>
                </button>
              ))}
              {!items.length && <p className="ops-dashed">No tasks</p>}
            </section>
          )
        })}
      </div>
      {selected && (
        <Modal title={selected.title} onClose={() => setSelected(undefined)}>
          <div className="stack ops-dialog">
            <Owner name={selected.owner} />
            <dl className="gp-list">
              <div>
                <dt>Workspace</dt>
                <dd>{agents.find((a) => a.name === selected.owner)?.workspace}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selected.state}</dd>
              </div>
              <div>
                <dt>Last event</dt>
                <dd>{selected.source}</dd>
              </div>
              <div>
                <dt>Host</dt>
                <dd>studio-01</dd>
              </div>
            </dl>
            {selected.id === 48 ? (
              <button className="btn primary" onClick={() => go('run')}>
                Inspect run #184
                <ArrowRight />
              </button>
            ) : (
              <div className="row">
                {selected.state === 'Queued' && (
                  <button className="btn" onClick={() => transition(selected, 'Blocked', 'Manual hold')}>
                    <CirclePause />
                    Hold task
                  </button>
                )}
                {selected.state === 'Blocked' && (
                  <button
                    className="btn primary"
                    onClick={() => transition(selected, 'Queued', 'Hold released')}
                  >
                    Release hold
                  </button>
                )}
                {selected.state === 'Failed' && (
                  <button
                    className="btn primary"
                    onClick={() => transition(selected, 'Queued', 'Retry requested')}
                  >
                    Retry once
                  </button>
                )}
                {['Queued', 'Blocked'].includes(selected.state) && (
                  <button
                    className="btn"
                    onClick={() => transition(selected, 'Cancelled', 'Cancelled by Chris')}
                  >
                    Cancel task
                  </button>
                )}
                <button className="btn" onClick={() => go('agents')}>
                  View agents
                  <ArrowRight />
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
      {creating && (
        <Modal title="New task" onClose={() => create(false)}>
          <form
            className="stack gp-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (title.trim()) {
                add(title.trim(), agent.name, 'Operator')
                create(false)
                setOwner('All agents')
                setTitle('')
              }
            }}
          >
            <label>
              Objective
              <textarea
                required
                className="field"
                placeholder="Describe a single result…"
                value={title}
                maxLength={140}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              Assign to
              <PickAgent name={agent.name} choose={assign} />
            </label>
            <p className="muted">
              Queued for {agent.workspace}. The agent keeps its existing permissions and limits.
            </p>
            <button disabled={!title.trim()} className="btn primary">
              Queue task
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}

type Routine = { owner: string; title: string; cadence: string; paused: boolean }
const useAdditional = fixture<Routine[]>([])
const calendars = ['Every hour', 'Every 4 hours', 'Daily · 06:00', 'Daily · 09:00', 'Daily · 18:00']
function ticks(cadence: string) {
  const daily = Number(cadence.match(/(\d\d):/)?.[1] ?? '9')
  return Array.from(
    { length: 24 },
    (_, i) => cadence === 'Every hour' || (cadence === 'Every 4 hours' ? i % 4 === 0 : i === daily),
  )
}
function Routines({ go }: Go) {
  const [agents, update] = useRoster()
  const [extra, save] = useAdditional()
  const enqueue = useEnqueue()
  const [chosen, select] = useState<number>()
  const [editing, edit] = useState<Routine>()
  const [review, showReview] = useState(false)
  const rows = agents
    .filter((a) => a.cadence !== 'On demand')
    .map((a) => ({
      owner: a.name,
      title: a.job,
      cadence: a.cadence,
      paused: a.state === 'Paused' || !!a.routinePaused,
    }))
  const all = [...extra, ...rows]
  function close() {
    select(undefined)
    edit(undefined)
    showReview(false)
  }
  function persist(next: Routine) {
    if (chosen == null) save([...extra, next])
    else if (chosen < extra.length) save(extra.map((v, i) => (i === chosen ? next : v)))
    else
      update(
        agents.map((a) =>
          a.name === next.owner
            ? {
                ...a,
                cadence: next.cadence,
                routinePaused: a.state === 'Running' && next.paused,
                state: a.state === 'Running' ? 'Running' : next.paused ? 'Paused' : 'Scheduled',
              }
            : a,
        ),
      )
    close()
  }
  return (
    <>
      <Heading title="Routines">
        <button
          className="btn primary"
          onClick={() => edit({ title: '', owner: 'Iris', cadence: calendars[3], paused: false })}
        >
          <Plus />
          New routine
        </button>
      </Heading>
      <section className="panel ops-schedule">
        <header className="between">
          <h2>Daily schedule</h2>
          <span className="row muted">
            <Server />
            studio-01 · UTC
          </span>
        </header>
        <div className="ops-scale">
          <span>Routine</span>
          <div className="between">
            {['00', '04', '08', '12', '16', '20', '24'].map((x) => (
              <code key={x}>{x}</code>
            ))}
          </div>
          <span>Status</span>
        </div>
        {all.map((r, i) => (
          <button
            key={i}
            className="ops-scheduled"
            onClick={() => {
              select(i)
              edit(r)
            }}
          >
            <span>
              <b>{r.title}</b>
              <small>
                {r.owner} · {r.cadence}
              </small>
            </span>
            <span className={'ops-ticks ' + (r.paused ? 'paused' : '')} aria-hidden="true">
              {ticks(r.cadence).map((on, index) => (
                <i key={index} className={on ? 'tick' : ''} />
              ))}
            </span>
            <span className="between">
              <span className={'gp-state gp-' + (r.paused ? 'muted' : 'green')}>
                {r.paused ? 'Paused' : 'Enabled'}
              </span>
              <ChevronRight />
            </span>
          </button>
        ))}
      </section>
      <div className="ops-tip between">
        <span className="row">
          <CalendarClock />
          The service creates work when a routine is due. Each run still needs its own permissions.
        </span>
        <button onClick={() => go('queue')}>
          Work queue
          <ArrowRight />
        </button>
      </div>
      {editing && (
        <Modal
          title={review ? 'Review routine' : chosen == null ? 'New routine' : 'Edit routine'}
          onClose={close}
        >
          <div className="stack gp-form ops-dialog">
            {review ? (
              <>
                <Owner name={editing.owner} />
                <h3>{editing.title}</h3>
                <p>
                  {editing.cadence} UTC · {editing.paused ? 'Paused' : 'Enabled'} on studio-01. Skip missed
                  runs and concurrent repeats. No automatic approvals.
                </p>
                <div className="between">
                  <button className="btn" onClick={() => showReview(false)}>
                    Back
                  </button>
                  <button className="btn primary" onClick={() => persist(editing)}>
                    Save routine
                  </button>
                </div>
              </>
            ) : (
              <>
                {chosen == null ? (
                  <>
                    <label>
                      Objective
                      <input
                        className="field"
                        placeholder="Review open issues"
                        value={editing.title}
                        maxLength={80}
                        onChange={(e) => edit({ ...editing, title: e.target.value })}
                      />
                    </label>
                    <label>
                      Agent
                      <PickAgent name={editing.owner} choose={(a) => edit({ ...editing, owner: a.name })} />
                    </label>
                  </>
                ) : (
                  <>
                    <Owner name={editing.owner} />
                    <h3>{editing.title}</h3>
                  </>
                )}
                <label>
                  Frequency · UTC
                  <select
                    value={editing.cadence}
                    className="field"
                    onChange={(e) => edit({ ...editing, cadence: e.target.value })}
                  >
                    {[...new Set([...calendars, editing.cadence])].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={!editing.title.trim()}
                  className="btn primary"
                  onClick={() => showReview(true)}
                >
                  Review schedule
                  <ArrowRight />
                </button>
                {chosen != null && (
                  <div className="between">
                    <button
                      className="btn"
                      onClick={() => persist({ ...all[chosen], paused: !editing.paused })}
                    >
                      {editing.paused ? 'Enable' : 'Pause'} routine
                    </button>
                    <button
                      className="btn"
                      onClick={() => {
                        enqueue(editing.title, editing.owner, 'Manual activation')
                        go('queue')
                      }}
                    >
                      <Play />
                      Queue once
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

type Thread = {
  mode: 'Plan' | 'Research' | 'Chat'
  title: string
  question: string
  answer: string
  steps?: string[]
  followUps?: string[]
  queued?: boolean
  draft?: boolean
}
const useChats = fixture<Thread[]>([
  {
    mode: 'Plan',
    title: 'Checkout recovery',
    question: 'How should we verify the checkout change before rollout?',
    answer:
      'Start by isolating the pool limit, then replay the same fixture on both revisions. Keep deployment outside this plan.',
    steps: [
      'Compare the configured pool size before and after v2.18.4.',
      'Replay the test with all 40 connections busy.',
      'Report the response code and latency for both versions.',
    ],
  },
  {
    mode: 'Research',
    title: 'Gateway timeouts',
    question: 'Does the evidence prove that the deploy caused the timeout?',
    answer:
      'Trace 8fa21d ties the payments pool warning to a 504 response 377 ms later. A shared trace establishes order. We still need a comparison against the previous release.',
  },
  {
    mode: 'Chat',
    title: 'Branch policy',
    question: 'Where will the patch land?',
    answer:
      'Atlas is working in a detached checkout-api worktree for run #184. Nothing is applied to main until you review the result and explicitly promote it.',
  },
])
function Conversations({ go }: Go) {
  const [threads, save] = useChats()
  const [selected, select] = useState(0)
  const [text, setText] = useState('')
  const [creating, create] = useState(false)
  const [mode, pick] = useState<Thread['mode']>('Plan')
  const [query, filter] = useState('')
  const [review, setReview] = useState(false)
  const enqueue = useEnqueue()
  const current = threads[selected]
  function patch(values: Partial<Thread>) {
    save(threads.map((t, i) => (i === selected ? { ...t, ...values } : t)))
  }
  const matches = threads
    .map((t, i) => ({ ...t, id: i }))
    .filter((t) => [t.title, t.mode, t.question].join(' ').toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <Heading title="Conversations">
        <button
          className="btn primary"
          onClick={() => {
            create(true)
            setText('')
          }}
        >
          <Plus />
          New conversation
        </button>
      </Heading>
      <div className="ops-chat-grid panel">
        <aside>
          <Filter value={query} change={filter} />
          {matches.map((t) => (
            <button
              className="ops-thread"
              key={t.id}
              aria-pressed={!creating && selected === t.id}
              onClick={() => {
                select(t.id)
                create(false)
                setText('')
              }}
            >
              <MessageSquare />
              <span>
                <b>{t.title}</b>
                <small>{t.mode} · Atlas</small>
              </span>
            </button>
          ))}
          {!matches.length && <p className="muted">No matching conversations.</p>}
        </aside>
        <article>
          <header className="between">
            <Owner name="Atlas" />
            <span className="row muted">
              <GitBranch />
              checkout-api
            </span>
          </header>
          {creating ? (
            <div className="stack">
              <h2>Start a conversation</h2>
              <Tabs
                options={['Plan', 'Research', 'Chat']}
                value={mode}
                select={(x) => pick(x as Thread['mode'])}
              />
              <p className="muted">
                {mode === 'Plan'
                  ? 'Draft steps for human review.'
                  : mode === 'Research'
                    ? 'Inspect available evidence without editing files.'
                    : 'Discuss the project without running tools.'}{' '}
                New prompts are saved as drafts in this preview.
              </p>
            </div>
          ) : (
            <>
              <p className="ops-user">{current.question}</p>
              <div className="row">
                <Bot />
                {current.mode} · Atlas
              </div>
              <p>{current.answer}</p>
              {current.steps ? (
                <div className="ops-plan">
                  <h3 className="row">
                    <ListChecks />
                    Verification plan
                  </h3>
                  {current.steps.map((s, i) => (
                    <p key={s}>
                      <code>0{i + 1}</code>
                      {s}
                    </p>
                  ))}
                  <button
                    className="btn small"
                    onClick={() => (current.queued ? go('queue') : setReview(true))}
                  >
                    {current.queued ? 'View work queue' : 'Review & queue'}
                    <ArrowRight />
                  </button>
                </div>
              ) : current.draft ? null : current.mode === 'Research' ? (
                <button className="btn" onClick={() => go('review')}>
                  <FileText />
                  Evidence #04 · {brand}
                </button>
              ) : (
                <button className="btn" onClick={() => go('build')}>
                  <Code2 />
                  View build
                </button>
              )}
              {current.followUps?.map((msg, i) => (
                <div className="ops-user between" key={i}>
                  Draft · {msg}
                  <button
                    aria-label="Remove draft"
                    onClick={() => patch({ followUps: current.followUps?.filter((_, j) => i !== j) })}
                  >
                    <X />
                  </button>
                </div>
              ))}
            </>
          )}
          <form
            className="ops-composer row"
            onSubmit={(e) => {
              e.preventDefault()
              if (!text.trim()) return
              if (creating) {
                save([
                  {
                    mode,
                    title: text.slice(0, 32),
                    question: text,
                    draft: true,
                    answer: 'Draft saved. No model request was sent.',
                  },
                  ...threads,
                ])
                create(false)
                select(0)
                filter('')
              } else patch({ followUps: [...(current.followUps || []), text] })
              setText('')
            }}
          >
            <input
              aria-label="Conversation draft"
              placeholder={creating ? 'Write your opening question…' : 'Draft a follow-up…'}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="btn primary small" disabled={!text.trim()} aria-label="Save draft">
              <ArrowUp />
            </button>
          </form>
        </article>
      </div>
      {review && (
        <Modal title="Queue this plan?" onClose={() => setReview(false)}>
          <div className="stack">
            <p>
              Assign the three steps to Atlas as one work item in checkout-api. Any test command still
              requires separate permission.
            </p>
            <button
              className="btn primary"
              onClick={() => {
                enqueue(current.title, 'Atlas', 'Reviewed plan')
                patch({ queued: true })
                go('queue')
              }}
            >
              Queue for Atlas
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
const projects = [
  {
    name: 'checkout-api',
    lane: 'checkout-tests',
    branch: 'main',
    head: '42b978a',
    files: [
      [
        'tests/checkout.test.ts',
        "it('returns 503 for a full pool', async () => {\n  const pool = fakePool({ busy: 40, max: 40 })\n  const api = createApi({ pool })\n  const res = await api.post('/checkout')\n  expect(res.status).toBe(503)\n})",
      ],
      [
        'src/checkout.ts',
        'export async function checkout(ctx) {\n  const connection = await ctx.pool.acquire()\n  try {\n    return await charge(ctx, connection)\n  } finally {\n    connection.release()\n  }\n}',
      ],
      [
        'README.md',
        '# Checkout API\n\nService owner · Payments\n\nRun checkout tests before changing the pool.',
      ],
    ],
  },
  {
    name: 'runbooks',
    lane: 'response',
    branch: 'main',
    head: '4acd871',
    files: [
      [
        'reports/INC-248.md',
        '# Checkout latency\n\nThe gateway returned 504 after payments\nreported saturation. Cause unconfirmed.',
      ],
      ['handoff.md', '# Handoff\n\nInclude a timeline, evidence and open questions.'],
    ],
  },
  {
    name: 'docs',
    lane: 'api-reference',
    branch: 'main',
    head: '4a077c5',
    files: [
      ['api.md', '# HTTP responses\n\n503  Service unavailable\n504  Gateway timeout'],
      ['README.md', '# Reference\n\nChanges require review by the owning team.'],
    ],
  },
]
function Projects({ go }: Go) {
  const [project, pick] = useState(projects[0])
  const [file, setFile] = useState(0)
  const [, inspect] = useInspector()
  const [roster] = useRoster()
  const isTest = project === projects[0]
  const [path, source] = project.files[file]
  function open(tab: string) {
    inspect(tab)
    go('build')
  }
  return (
    <>
      <Heading title="Projects">
        <button className="btn" onClick={() => go('service')}>
          <Server />
          Service home
        </button>
      </Heading>
      <div className="ops-projects">
        {projects.map((p) => (
          <button
            className="panel"
            key={p.name}
            aria-pressed={project === p}
            onClick={() => {
              pick(p)
              setFile(0)
            }}
          >
            <span className="row">
              <FolderGit2 />
              <b>{p.name}</b>
            </span>
            <span className="between">
              <span className="row">
                <GitBranch />
                {p.branch}
              </span>
              <code>{p.head}</code>
            </span>
          </button>
        ))}
      </div>
      <section className="panel ops-editor">
        <header className="between">
          <span className="row">
            <Code2 />
            {project.lane} <small>{isTest ? 'Detached · #184' : 'Read only'}</small>
          </span>
          {isTest && (
            <span className="row">
              <button className="btn small" onClick={() => open('Diff')}>
                <GitCompare />
                Diff +7
              </button>
              <button className="btn small" onClick={() => open('Terminal')}>
                <SquareTerminal />
                Terminal
              </button>
            </span>
          )}
        </header>
        <div className="ops-tree">
          <aside>
            <h3>Files</h3>
            {project.files.map(([name], i) => (
              <button key={name} aria-pressed={file === i} onClick={() => setFile(i)}>
                <FileCode2 />
                {name}
              </button>
            ))}
            <h3>Agents</h3>
            {roster
              .filter((a) => a.workspace === project.name)
              .map((a) => (
                <button key={a.name} onClick={() => go('agents')}>
                  <Owner name={a.name} />
                </button>
              ))}
          </aside>
          <div className="ops-source">
            <span className="row">
              <FileCode2 />
              {path}
            </span>
            <pre>
              {source.split('\n').map((line, i) => (
                <code key={i}>
                  <i>{i + (isTest && !file ? 29 : 1)}</i>
                  {line}
                </code>
              ))}
            </pre>
          </div>
        </div>
      </section>
      {isTest && (
        <div className="ops-tip between">
          <span className="row">
            <LockKeyhole />
            The test lives in an isolated worktree. The source branch is unchanged.
          </span>
          <button onClick={() => open('Worktree')}>
            Worktree details
            <ArrowRight />
          </button>
        </div>
      )}
    </>
  )
}

type Fact = { scope: 'Project' | 'Agent private'; text: string; owner: string; origin: string }
const useFacts = fixture<Fact[]>([
  {
    scope: 'Project',
    owner: 'checkout-api',
    text: 'The Payments team owns checkout-api. Include a trace ID when escalating.',
    origin: 'Owner record',
  },
  {
    scope: 'Project',
    owner: 'checkout-api',
    text: 'Test both full and available pools before changing retry behavior.',
    origin: 'Review checklist',
  },
  {
    scope: 'Agent private',
    owner: 'Atlas',
    text: 'Keep the checkout replay fixture isolated from live traffic.',
    origin: 'Run #178',
  },
  {
    scope: 'Agent private',
    owner: 'Vega',
    text: 'Group review findings by owner, then by severity.',
    origin: 'Operator note',
  },
  {
    scope: 'Project',
    owner: 'runbooks',
    text: 'Preserve original timestamps and display UTC when comparing services.',
    origin: 'Review checklist',
  },
  { scope: 'Project', owner: 'docs', text: 'Use one API response per example.', origin: 'Style guide' },
])
function Knowledge({ go }: Go) {
  const [agents] = useRoster()
  const [agent, choose] = useState(agents[0])
  const [facts, save] = useFacts()
  const [query, filter] = useState('')
  const [scope, setScope] = useState('Project')
  const [draft, edit] = useState<string>()
  const [selected, select] = useState<Fact>()
  const [remove, confirm] = useState(false)
  const project = scope === 'Project'
  const team = scope === 'Team'
  const owner = project ? agent.workspace : agent.name
  const shown = facts.filter(
    (f) => f.scope === scope && f.owner === owner && f.text.toLowerCase().includes(query.toLowerCase()),
  )
  function close() {
    select(undefined)
    edit(undefined)
    confirm(false)
  }
  return (
    <>
      <Heading title="Knowledge">
        <div className="row">
          <PickAgent name={agent.name} choose={choose} />
          <button className="btn primary" disabled={team} onClick={() => edit('')}>
            <Plus />
            Add fact
          </button>
        </div>
      </Heading>
      <div className="ops-controls">
        <Tabs options={['Project', 'Agent private', 'Team']} value={scope} select={setScope} />
        {!team && <Filter value={query} change={filter} />}
      </div>
      <div className="ops-split">
        <section className="panel ops-facts">
          <header className="between">
            <h2>{team ? 'Team memory' : owner}</h2>
            <span className="pill">{team ? 'Restricted' : shown.length + ' facts'}</span>
          </header>
          {team ? (
            <div className="ops-empty">
              <LockKeyhole />
              <h3>Team sharing is off</h3>
              <p>No team has permission to read this project’s memory.</p>
            </div>
          ) : shown.length ? (
            shown.map((f) => (
              <article key={f.text}>
                <div className="row">
                  <BrainCircuit />
                  {f.origin}
                  <button
                    className="icon-btn"
                    aria-label="Edit fact"
                    onClick={() => {
                      select(f)
                      edit(f.text)
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label="Remove fact"
                    onClick={() => {
                      select(f)
                      confirm(true)
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
                <p>{f.text}</p>
              </article>
            ))
          ) : (
            <div className="ops-empty">
              <NotebookTabs />
              No facts found in this scope.
            </div>
          )}
        </section>
        <aside className="panel ops-side stack">
          <h3 className="row">
            <LockKeyhole />
            Who can read this?
          </h3>
          <p>
            {team
              ? 'A team needs an explicit grant for this project.'
              : project
                ? 'Authorized agents in ' +
                  agent.workspace +
                  '. Isolated worktrees use the same project memory.'
                : 'Only ' +
                  agent.name +
                  ' in ' +
                  agent.workspace +
                  '. Other agents keep separate private notes.'}
          </p>
          {!team && (
            <div className="ops-readers">
              {agents
                .filter((a) => (project ? a.workspace === agent.workspace : a === agent))
                .map((a) => (
                  <Owner key={a.name} name={a.name} />
                ))}
            </div>
          )}
          <p>Discarding a patch won’t undo a saved fact.</p>
          <button className="btn" onClick={() => go('projects')}>
            <FolderGit2 />
            Browse projects
          </button>
        </aside>
      </div>
      {(remove || draft !== undefined) && (
        <Modal title={remove ? 'Remove fact?' : selected ? 'Edit fact' : 'Add fact'} onClose={close}>
          <div className="stack gp-form">
            {remove ? (
              <p>{selected?.text}</p>
            ) : (
              <label>
                Fact
                <textarea
                  className="field"
                  value={draft}
                  maxLength={280}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
            )}
            <p className="muted">
              {scope} · {owner}. This change applies outside the worktree.
            </p>
            <div className="between">
              <button className="btn" onClick={close}>
                Cancel
              </button>
              <button
                className="btn primary"
                disabled={
                  !remove &&
                  (!draft?.trim() ||
                    facts.some(
                      (f) =>
                        f.owner === owner && f.scope === scope && f !== selected && f.text === draft.trim(),
                    ))
                }
                onClick={() => {
                  const remaining = facts.filter((f) => f !== selected)
                  save(
                    remove
                      ? remaining
                      : [
                          {
                            scope: project ? 'Project' : 'Agent private',
                            owner,
                            text: draft!.trim(),
                            origin: 'Operator note',
                          },
                          ...remaining,
                        ],
                  )
                  filter('')
                  close()
                }}
              >
                {remove ? 'Remove' : 'Save fact'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const inventory = [
  {
    name: 'Regression triage',
    icon: ListChecks,
    type: 'Skills',
    key: 'regression-triage',
    summary: 'Compare failing tests against a known revision.',
    policy:
      'Read test reports, isolate likely causes and propose a minimal patch. Request permission before any test execution.',
  },
  {
    name: 'Review assistant',
    icon: GitPullRequest,
    type: 'Skills',
    key: 'review-assistant',
    summary: 'Organize findings by owner and severity.',
    policy: 'Read-only review. Suggestions are drafts for a human reviewer.',
  },
  {
    name: 'Release tracker',
    icon: Cable,
    type: 'MCP',
    key: 'mcp__releases__list',
    summary: 'Inspect deployment versions and change notes.',
    policy: 'Approved stdio server. Allow only list and detail requests. Confirm each call.',
  },
  {
    name: 'Issue browser',
    icon: NotebookTabs,
    type: 'MCP',
    key: 'mcp__issues__search',
    summary: 'Look up related issues across allowed projects.',
    policy: 'Read access to the issue index. No comments or issue changes.',
  },
  {
    name: 'Repository search',
    icon: Search,
    type: 'Built-in',
    key: 'grep',
    summary: 'Find matching lines in the project.',
    policy: 'Read files in the selected workspace only.',
  },
  {
    name: 'Terminal',
    icon: SquareTerminal,
    type: 'Built-in',
    key: 'run_terminal_cmd',
    summary: 'Run a command in the active worktree.',
    policy: 'Every command requires review. A grant for one invocation cannot be reused.',
  },
  {
    name: 'Apply patch',
    icon: FileCode2,
    type: 'Built-in',
    key: 'apply_patch',
    summary: 'Propose a change in the isolated worktree.',
    policy: 'Requires permission for the exact edit. Promotion is a separate action.',
  },
  {
    name: 'Memory',
    icon: BrainCircuit,
    type: 'Built-in',
    key: 'memory_read',
    summary: 'Look up facts in the authorized memory scope.',
    policy: 'Project and agent-private scopes remain separate.',
  },
]
const useDisabled = fixture<string[]>(['Issue browser'])
function Tools({ go }: Go) {
  const [type, pick] = useState('All')
  const [query, search] = useState('')
  const [selected, show] = useState<(typeof inventory)[number]>()
  const [disabled, save] = useDisabled()
  const shown = inventory.filter(
    (i) =>
      (type === 'All' || type === i.type) &&
      [i.name, i.key, i.summary].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <>
      <Heading title="Skills & tools">
        <button className="btn" onClick={() => go('builder')}>
          <Bot />
          Agent builder
          <ArrowRight />
        </button>
      </Heading>
      <div className="ops-controls">
        <Tabs options={['All', 'Skills', 'MCP', 'Built-in']} value={type} select={pick} />
        <Filter value={query} change={search} />
      </div>
      <div className="ops-tools">
        {shown.map((item) => {
          const Icon = item.icon
          return (
            <button key={item.name} className="panel" onClick={() => show(item)}>
              <span className="between">
                <span className="ops-icon">
                  <Icon />
                </span>
                <ChevronRight />
              </span>
              <b>{item.name}</b>
              <span>{item.summary}</span>
              <span className="between">
                <span>{item.type}</span>
                <small className={disabled.includes(item.name) ? 'muted' : 'gp-green'}>
                  {disabled.includes(item.name) ? 'Off' : 'Available'}
                </small>
              </span>
            </button>
          )
        })}
      </div>
      {!shown.length && <p className="ops-empty">No matching tools or skills.</p>}
      {selected && (
        <Modal title={selected.name} onClose={() => show(undefined)}>
          <div className="stack ops-dialog">
            <code>{selected.key}</code>
            <p>{selected.policy}</p>
            <p className="muted">
              Availability applies to new sessions. Each agent’s permissions can restrict it further.
            </p>
            <div className="between">
              <button className="btn" onClick={() => show(undefined)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  save(
                    disabled.includes(selected.name)
                      ? disabled.filter((x) => x !== selected.name)
                      : [...disabled, selected.name],
                  )
                  show(undefined)
                }}
              >
                {disabled.includes(selected.name) ? 'Enable' : 'Disable'} for new sessions
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

function Approvals({ go }: Go) {
  const [status, decide] = useApproval()
  const [confirm, setConfirm] = useState(false)
  const pending = status === 'pending'
  const [, inspect] = useInspector()
  const [history, setHistory] = useState(!pending)
  const records = [
    ['Atlas', 'Run checkout tests', status, '#184', command],
    ['Vega', 'Read release summary', 'approved', '#183', 'Release tracker · v2.18.4'],
    ['Atlas', 'Change project files', 'denied', '#178', 'Apply patch · src/checkout.ts'],
    ['Quill', 'Save API format rule', 'approved', '#175', 'Memory write · docs'],
  ]
  const [index, select] = useState(0)
  const [agent, title, state, run, action] = records[index]
  return (
    <>
      <Heading title="Approvals">
        <button className="btn" onClick={() => go('approval')}>
          Mobile review
          <ArrowRight />
        </button>
      </Heading>
      <div className="ops-requests">
        <aside>
          <Tabs
            options={['Requests', 'History']}
            value={history ? 'History' : 'Requests'}
            select={(s) => {
              setHistory(s === 'History')
              select(s === 'History' && pending ? 1 : 0)
            }}
          />
          {records.map(
            ([name, label, result, id], i) =>
              history === (result !== 'pending') && (
                <button className="panel" key={id} aria-pressed={index === i} onClick={() => select(i)}>
                  <span className="between">
                    <Owner name={name} />
                    <code>{id}</code>
                  </span>
                  <b>{label}</b>
                  <span
                    className={
                      'row gp-' + (result === 'pending' ? 'amber' : result === 'approved' ? 'green' : 'red')
                    }
                  >
                    <ShieldCheck />
                    {result === 'pending' ? 'Needs approval' : result === 'approved' ? 'Approved' : 'Denied'}
                  </span>
                </button>
              ),
          )}
          {!history && !pending && (
            <div className="ops-empty">
              <CheckCircle2 />
              No pending requests.
            </div>
          )}
        </aside>
        <section className="panel ops-side stack">
          <div className="between">
            <Owner name={agent} />
            <code>Run {run}</code>
          </div>
          <h2>
            {title}
            {state === 'pending' ? '?' : ''}
          </h2>
          <code className="ops-command">{action}</code>
          {index === 0 ? (
            <>
              <p>
                Repository scripts can write inside the isolated checkout-api worktree on studio-01. Access
                expires after one invocation.
              </p>
              <div className="ops-terms">
                <span>
                  <Clock3 />2 minutes
                </span>
                <span>
                  <LockKeyhole />
                  No network
                </span>
                <span>
                  <GitBranch />
                  No push
                </span>
              </div>
              <div className="row">
                <button
                  className="btn small"
                  onClick={() => {
                    inspect('Diff')
                    go('build')
                  }}
                >
                  Inspect patch
                  <ArrowRight />
                </button>
                <button className="btn small" onClick={() => go('run')}>
                  View run
                  <ArrowRight />
                </button>
              </div>
              {pending ? (
                <div className="ops-decide between">
                  <button
                    className="btn"
                    onClick={() => {
                      decide('denied')
                      setHistory(true)
                    }}
                  >
                    Deny
                  </button>
                  <button className="btn primary" onClick={() => setConfirm(true)}>
                    <ShieldCheck />
                    Allow once
                  </button>
                </div>
              ) : (
                <div role="status" className="ops-decide between">
                  <span>Chris Case {state} the request.</span>
                  <button
                    className="btn"
                    onClick={() => {
                      decide('pending')
                      setHistory(false)
                    }}
                  >
                    Reset demo
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="ops-decide">
              <p>
                Chris Case {state} this action on studio-01. This decision applies only to run {run}.
              </p>
            </div>
          )}
        </section>
      </div>
      {confirm && (
        <Modal title="Approve one invocation?" onClose={() => setConfirm(false)}>
          <div className="stack ops-dialog">
            <p>
              Allow Atlas to run <code>{command}</code> once on studio-01 for run #184. No network or push.
            </p>
            <div className="between">
              <button className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  decide('approved')
                  setHistory(true)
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

// Illustrative usage, with arbitrary example rates for the routed model.
const usage = [
  {
    id: 184,
    owner: 'Atlas',
    name: 'Checkout regression test',
    input: 7400,
    output: 1060,
    day: 0,
    local: false,
  },
  {
    id: 183,
    owner: 'Vega',
    name: 'Review open pull requests',
    input: 20200,
    output: 3610,
    day: 0,
    local: false,
  },
  {
    id: 182,
    owner: 'Iris',
    name: 'Draft the incident timeline',
    input: 12340,
    output: 1090,
    day: 0,
    local: true,
  },
  { id: 181, owner: 'Quill', name: 'Update API reference', input: 8100, output: 1250, day: 1, local: false },
  {
    id: 180,
    owner: 'Atlas',
    name: 'Plan the checkout replay',
    input: 18500,
    output: 2950,
    day: 2,
    local: false,
  },
  {
    id: 179,
    owner: 'Vega',
    name: 'Trace payment dependencies',
    input: 22600,
    output: 3940,
    day: 3,
    local: false,
  },
  {
    id: 178,
    owner: 'Atlas',
    name: 'Review pool configuration',
    input: 13200,
    output: 1140,
    day: 4,
    local: false,
  },
  { id: 177, owner: 'Iris', name: 'Summarize new reports', input: 5080, output: 960, day: 5, local: true },
  {
    id: 176,
    owner: 'Quill',
    name: 'Check release examples',
    input: 23400,
    output: 2170,
    day: 6,
    local: false,
  },
]
const estimate = (u: (typeof usage)[number]) => (u.local ? 0 : (u.input * 2 + u.output * 8) / 1000000)
const dollars = (v: number) => '$' + v.toFixed(3)
function Costs({ go }: Go) {
  const [owner, filter] = useState('All agents')
  const [range, period] = useState('7 days')
  const [selected, pick] = useState<(typeof usage)[number]>()
  const rows = usage.filter(
    (u) => (owner === 'All agents' || u.owner === owner) && (range === '7 days' || !u.day),
  )
  const sum = rows.reduce((tot, u) => tot + estimate(u), 0)
  const days = range === '7 days' ? [6, 5, 4, 3, 2, 1, 0] : [0]
  const buckets = days.map((day) => {
    const dayRuns = rows.filter((u) => u.day === day)
    return {
      day,
      input: dayRuns.reduce((n, u) => n + u.input, 0),
      output: dayRuns.reduce((n, u) => n + u.output, 0),
    }
  })
  const max = Math.max(1, ...buckets.map((d) => d.input + d.output))
  return (
    <>
      <Heading title="Usage & costs">
        <div className="row">
          <select
            className="field"
            aria-label="Filter costs by agent"
            value={owner}
            onChange={(e) => filter(e.target.value)}
          >
            {['All agents', ...new Set(usage.map((u) => u.owner))].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <Tabs options={['Today', '7 days']} value={range} select={period} />
        </div>
      </Heading>
      <div className="ops-costs panel">
        <section>
          <h3>Estimated API spend</h3>
          <strong>{dollars(sum)}</strong>
          <div className="row">
            {rows.length} sampled {rows.length === 1 ? 'run' : 'runs'} ·{' '}
            {rows.reduce((n, u) => n + u.input + u.output, 0).toLocaleString('en-US')} tokens
          </div>
          <p>Sample rates per million tokens · $2 input, $8 output. Local compute excluded.</p>
        </section>
        <section>
          <h3 className="between">
            Token usage{' '}
            <span className="row">
              <i />
              Input
              <i />
              Output
            </span>
          </h3>
          <div className="ops-bars">
            {buckets.map((b) => (
              <div key={b.day} title={b.input + ' input · ' + b.output + ' output'}>
                <svg
                  viewBox="0 0 32 135"
                  role="img"
                  aria-label={b.input + ' input · ' + b.output + ' output'}
                >
                  <rect width="32" height="135" rx="4" fill="var(--raised)" />
                  <rect
                    width="32"
                    height={((b.input + b.output) * 135) / max}
                    y={135 - ((b.input + b.output) * 135) / max}
                    fill="var(--blue)"
                  />
                  <rect
                    width="32"
                    height={(b.input * 135) / max}
                    y={135 - (b.input * 135) / max}
                    fill="var(--accent)"
                  />
                </svg>
                <small>{['Sat', 'Fri', 'Thu', 'Wed', 'Tue', 'Mon', 'Sun'][b.day]}</small>
              </div>
            ))}
          </div>
        </section>
      </div>
      <h2 className="ops-subtitle">Run breakdown</h2>
      <div className="panel ops-breakdown">
        <div>
          <span>Run</span>
          <span>Agent</span>
          <span>Route</span>
          <span>Tokens</span>
          <span>Estimate</span>
        </div>
        {rows.map((r) => (
          <button key={r.id} onClick={() => pick(r)}>
            <span>
              <code>#{r.id}</code>
              {r.name}
            </span>
            <Owner name={r.owner} />
            <span>{r.local ? 'Local' : 'Gateway'}</span>
            <span>{(r.input + r.output).toLocaleString('en-US')}</span>
            <span>{dollars(estimate(r))}</span>
          </button>
        ))}
        {!rows.length && <p className="ops-empty">No matching runs for this range.</p>}
      </div>
      {selected && (
        <Modal title={'Run #' + selected.id} onClose={() => pick(undefined)}>
          <div className="stack">
            <h3>{selected.name}</h3>
            <Owner name={selected.owner} />
            <dl className="gp-list">
              <div>
                <dt>Input tokens</dt>
                <dd>{selected.input}</dd>
              </div>
              <div>
                <dt>Output tokens</dt>
                <dd>{selected.output}</dd>
              </div>
              <div>
                <dt>Estimated API cost</dt>
                <dd>{dollars(estimate(selected))}</dd>
              </div>
            </dl>
            <p className="muted">
              This example excludes subscription fees and hosting. Check the provider’s own bill for actual
              charges.
            </p>
            {selected.id === 184 && (
              <button onClick={() => go('run')} className="btn">
                View run
                <ArrowRight />
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

export function Operations({ page, go }: ScreenProps) {
  const screens = {
    conversations: Conversations,
    queue: Queue,
    routines: Routines,
    projects: Projects,
    knowledge: Knowledge,
    tools: Tools,
    approvals: Approvals,
    costs: Costs,
  }
  const View = screens[page as keyof typeof screens]
  return (
    <div className="screen ops">
      <View go={go} />
    </div>
  )
}
