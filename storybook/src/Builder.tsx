import { useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  CirclePause,
  ClipboardList,
  FileSearch,
  GitBranch,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react'
import { Signature, useRoster } from './Agents'
import { PtahMark } from './PtahMark'
import type { ScreenProps } from './model'
import { Modal } from './ui'
import './styles/builder.css'

const examples = [
  {
    label: 'CI investigator',
    icon: GitBranch,
    name: 'Scout',
    project: 'checkout-api',
    prompt:
      'Every morning, check my open-source repositories for failed builds. Investigate, prepare fixes and send me a summary. Never merge.',
    job: 'Investigate failed builds',
    read: 'Read builds and source',
    extra: 'Prepare a patch in isolation',
  },
  {
    label: 'Research brief',
    icon: FileSearch,
    name: 'Nova',
    project: 'docs',
    prompt:
      'Read the product notes every morning. Compare the new findings with previous reports and send me a short, cited brief.',
    job: 'Summarize research notes',
    read: 'Read selected documents',
    extra: 'Draft a local report',
  },
  {
    label: 'Personal planner',
    icon: ClipboardList,
    name: 'Sage',
    project: 'private-notes',
    prompt:
      'Every morning, organize my notes into a plan for the day. Flag overdue tasks and leave my original notes untouched.',
    job: 'Plan the day from my notes',
    read: 'Read selected notes',
    extra: 'Draft a private checklist',
  },
  {
    label: 'Custom',
    icon: Sparkles,
    name: 'Mira',
    project: '',
    prompt: '',
    job: '',
    read: 'Read selected context',
    extra: 'Draft a local note',
  },
]
const levels = ['Read only', 'Ask before changes', 'Bounded autonomy']
const slots = ['On demand', 'Every hour', 'Every 4 hours', 'Daily · 06:00', 'Daily · 09:00', 'Daily · 18:00']
const models = ['Local · Ollama', 'OpenAI API', 'Anthropic API']
type Proposal = {
  index: number
  name: string
  project: string
  cadence: string
  level: number
  model: string
  minutes: number
  tokens: number
  budget: number
}
function preset(index: number): Proposal {
  const example = examples[index]
  return {
    index,
    name: example.name,
    project: example.project,
    cadence: index === 3 ? slots[0] : slots[4],
    level: index === 0 ? 1 : 0,
    model: models[0],
    minutes: 15,
    tokens: 20,
    budget: 1,
  }
}

export function Builder({ go }: ScreenProps) {
  const [agents, save] = useRoster()
  const [p, set] = useState(() => preset(0))
  const [goal, setGoal] = useState(examples[0].prompt)
  const [messages, setMessages] = useState<string[]>([])
  const [input, type] = useState('')
  const [review, show] = useState(false)
  const [saved, finish] = useState(false)
  const ex = examples[p.index]
  const patch = (changes: Partial<Proposal>) => set({ ...p, ...changes })
  function select(index: number) {
    set(preset(index))
    setGoal(examples[index].prompt)
    setMessages([])
    type('')
  }
  function refine() {
    const request = input.trim()
    if (!request) return
    // Fixture rules demonstrate a policy proposal. Only the form can grant additional access.
    const changes: Partial<Proposal> = {}
    if (/read[ -]?only|no (edits|changes)/i.test(request)) changes.level = 0
    else if (/ask (me |first|before)/i.test(request) && p.level > 0) changes.level = 1
    if (/manual|on demand/i.test(request)) changes.cadence = slots[0]
    else if (/hourly/i.test(request)) changes.cadence = slots[1]
    else if (/evening/i.test(request)) changes.cadence = slots[5]
    else if (/morning|daily/i.test(request)) changes.cadence = slots[4]
    if (/local/i.test(request)) changes.model = models[0]
    const duration = request.match(/\b(\d{1,3})\s*min/i)
    if (duration) changes.minutes = Number(duration[1])
    patch(changes)
    setMessages([...messages, request])
    type('')
  }
  const name = p.name.trim()
  const problem = !name
    ? 'Give your agent a name.'
    : agents.some((a) => a.name.toLowerCase() === name.toLowerCase())
      ? 'That name is already taken.'
      : !goal.trim()
        ? 'Describe the job first.'
        : !p.project
          ? 'Select one project to continue.'
          : p.minutes < 1 ||
              p.minutes > 60 ||
              p.tokens < 1 ||
              p.tokens > 100 ||
              !Number.isInteger(p.minutes) ||
              !Number.isInteger(p.tokens)
            ? 'Use 1–60 minutes and 1–100 thousand tokens.'
            : input.trim()
              ? 'Send or clear your follow-up before review.'
              : ''
  const actions = [
    ex.read,
    p.level === 0
      ? 'Summarize findings'
      : (p.level === 1 ? 'Request approval first · ' : 'Pre-authorized · ') + ex.extra,
    'Send a private summary to my inbox',
  ]
  const limits =
    p.minutes +
    ' min · ' +
    p.tokens +
    'k tokens per run' +
    (p.model === models[0] ? '' : ' · $' + p.budget.toFixed(2) + ' maximum per run')
  const restrictions = [
    'No merge, push or deploy',
    'No external messages',
    'No shell access',
    'No durable memory',
  ]
  const tools = p.index === 0 ? ['GitHub · read', 'Build logs · read'] : ['Project documents · read']
  if (p.level > 0) tools.push(p.index === 0 ? 'Isolated patch · src/ only' : 'Private drafts only')
  function create() {
    if (problem || saved) return
    save([
      ...agents,
      {
        name,
        job: ex.job || goal.trim().slice(0, 60),
        workspace: p.project,
        cadence: p.cadence,
        model: p.model,
        scope: p.project + ' only',
        activity: [],
        state: p.cadence === slots[0] ? 'Ready' : 'Paused',
        last: 'Never',
        config: {
          autonomy: levels[p.level],
          limits,
          restrictions,
          tools,
          actions: [goal.trim(), ...messages, ...actions],
        },
      },
    ])
    show(false)
    finish(true)
  }
  if (saved)
    return (
      <div className="screen">
        <div className="panel ab-complete stack">
          <Signature index={agents.length - 1} />
          <h1>{name} is ready for review</h1>
          <p className="muted">
            {p.cadence === slots[0] ? 'On demand only.' : 'Your schedule is paused.'} Open the agent to start
            work. This preview resets when you refresh.
          </p>
          <button className="btn primary" onClick={() => go('agents')}>
            View agents <ArrowRight />
          </button>
          {p.cadence !== slots[0] && (
            <button className="btn" onClick={() => go('routines')}>
              Review automation
            </button>
          )}
        </div>
      </div>
    )
  return (
    <div className="screen ab">
      <div className="between ab-heading">
        <div className="row">
          <button className="icon-btn" aria-label="Back to agents" onClick={() => go('agents')}>
            <ChevronLeft size={20} />
          </button>
          <h1>Agent builder</h1>
        </div>
        <span className="pill">
          <CirclePause size={13} />
          Draft · Inactive
        </span>
      </div>
      <div className="ab-grid">
        <section className="ab-chat">
          <div className="eyebrow row">
            <Sparkles />
            Describe the work
          </div>
          <h2>What should your agent do?</h2>
          <div className="row ab-examples">
            {examples.map(({ label, icon: Icon }, i) => (
              <button key={label} aria-pressed={p.index === i} onClick={() => select(i)}>
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
          <label className="ab-objective">
            <span className="eyebrow">Your instructions</span>
            <textarea
              aria-label="Agent instructions"
              maxLength={480}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Describe the goal, when to run and when to stop…"
            />
          </label>
          <div className="ab-reply">
            <PtahMark size={32} />
            <div className="stack">
              <b>GrokPtah</b>
              <p>
                {!p.project ? (
                  'Pick a project in the proposal. The agent will only see that project.'
                ) : (
                  <>
                    I’ve limited this draft to <strong>{p.project}</strong>.{' '}
                    {p.index === 0 ? 'Each additional repository needs its own grant. ' : ''}The summary goes
                    to your private inbox.
                  </>
                )}
              </p>
              <div className="ab-steps">
                {actions.map((a, i) => (
                  <p key={a}>
                    <span>{i + 1}</span>
                    {a}
                  </p>
                ))}
              </div>
              <p className="row">
                <LockKeyhole size={14} />
                Merging, publishing and deployment are blocked.
              </p>
            </div>
          </div>
          {messages.map((m, i) => (
            <p className="ab-message" key={i}>
              {m}
            </p>
          ))}
          {messages.length > 0 && (
            <p role="status" className="muted">
              Added to instructions. Check timing and permissions in the proposal. Only supported schedule and
              safety phrases adjust the form.
            </p>
          )}
          <div className="ab-input">
            <div className="row">
              {['Read only', 'Limit to 10 min', 'On demand'].map((phrase) => (
                <button key={phrase} onClick={() => type(phrase)}>
                  {phrase}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                refine()
              }}
              className="row panel"
            >
              <input
                maxLength={180}
                value={input}
                aria-label="Refine instructions"
                placeholder="Refine the instructions…"
                onChange={(e) => type(e.target.value)}
              />
              <button className="btn primary" disabled={!input.trim()} aria-label="Send instructions">
                <ArrowUp />
              </button>
            </form>
            <small>Simulated conversation · No model or account required</small>
          </div>
        </section>
        <section className="panel gp-form ab-policy">
          <header className="between">
            <h2 className="row">
              <SlidersHorizontal size={17} />
              Agent proposal
            </h2>
            <span className="mono">studio-01</span>
          </header>
          <div className="ab-fields">
            <div className="row">
              <Signature index={agents.length} />
              <label>
                Name
                <input
                  className="field"
                  maxLength={28}
                  value={p.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
            </div>
            <label>
              Project
              <select
                className="field"
                value={p.project}
                onChange={(e) => patch({ project: e.target.value, model: models[0], level: 0 })}
              >
                <option value="">Choose a project</option>
                {(p.index === 0
                  ? ['checkout-api', 'gateway']
                  : p.index === 1
                    ? ['docs', 'runbooks']
                    : p.index === 2
                      ? ['private-notes']
                      : ['docs', 'runbooks', 'private-notes', 'checkout-api']
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Model
              <select className="field" value={p.model} onChange={(e) => patch({ model: e.target.value })}>
                {models.map((v, i) => (
                  <option key={v} disabled={i > 0 && p.project === 'private-notes'}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Schedule · UTC
              <select
                className="field"
                value={p.cadence}
                onChange={(e) => patch({ cadence: e.target.value })}
              >
                {slots.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <h3>Autonomy</h3>
          <div className="ab-levels">
            {levels.map((level, i) => (
              <button key={level} aria-pressed={p.level === i} onClick={() => patch({ level: i })}>
                <span>{p.level === i && <Check size={13} />}</span>
                <div>
                  <b>{level}</b>
                  <p>
                    {i === 0
                      ? 'Inspect and report. No edits.'
                      : i === 1
                        ? 'Pause for a decision before each draft or edit.'
                        : p.index === 0
                          ? 'Allow isolated patches in src/ only.'
                          : 'Allow private drafts. Originals stay unchanged.'}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <div className="ab-fields">
            <label>
              Minutes per run
              <input
                type="number"
                min={1}
                max={60}
                className="field"
                value={p.minutes || ''}
                onChange={(e) => patch({ minutes: Number(e.target.value) })}
              />
            </label>
            <label>
              Tokens per run (k)
              <input
                type="number"
                min={1}
                max={100}
                className="field"
                value={p.tokens || ''}
                onChange={(e) => patch({ tokens: Number(e.target.value) })}
              />
            </label>
          </div>
          {p.model !== models[0] && (
            <label>
              API budget per run (USD)
              <select
                className="field"
                value={p.budget}
                onChange={(e) => patch({ budget: Number(e.target.value) })}
              >
                {[0.25, 0.5, 1, 2, 5].map((amount) => (
                  <option key={amount} value={amount}>
                    ${amount.toFixed(2)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {problem && (
            <p className="ab-warn" role="status">
              {problem}
            </p>
          )}
          <button className="btn primary" disabled={!!problem} onClick={() => show(true)}>
            Preview first run <ArrowRight />
          </button>
        </section>
      </div>
      {review && (
        <Modal title={'Review ' + name} onClose={() => show(false)}>
          <div className="stack ab-confirm">
            <p className="row gp-accent">
              <ShieldCheck />
              Simulation · No actions taken
            </p>
            <p>{[goal, ...messages].join(' ')}</p>
            <p>
              {p.project} · {p.cadence}
              {p.cadence !== slots[0] ? ' UTC' : ''} · {p.model}
              <br />
              {levels[p.level]} · {limits}
            </p>
            <p className="muted">
              {tools.join(' / ')}
              {p.model !== models[0]
                ? ' · Selected context would leave this host for the model provider.'
                : ''}
            </p>
            <ol>
              {actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>
            <p className="muted">{restrictions.join(' · ')}</p>
            <p>
              {p.cadence === slots[0]
                ? 'This agent will wait for manual start.'
                : 'The new schedule will stay paused until you enable it.'}{' '}
              Work stops at the first limit.
            </p>
            <div className="between">
              <button className="btn" onClick={() => show(false)}>
                Edit proposal
              </button>
              <button className="btn primary" onClick={create}>
                Save agent <ArrowRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
