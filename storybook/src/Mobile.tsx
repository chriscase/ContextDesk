import { useEffect, useState, type ReactNode } from 'react'
import {
  Activity,
  ClipboardList,
  Fingerprint,
  Inbox,
  NotebookPen,
  ScanLine,
  Send,
  Sun,
  TrainFront,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryFull,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock3,
  Code2,
  Database,
  FileText,
  GitBranch,
  House,
  Layers,
  LockKeyhole,
  MessageCircle,
  Monitor,
  Orbit,
  Radio,
  RotateCcw,
  Server,
  ShieldCheck,
  ShieldEllipsis,
  Signal,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useApproval, command as agentCommand } from './Agents'
import {
  AgentHome,
  Assign,
  Capture,
  MorningBrief,
  Pair,
  PhoneInbox,
  Spaces,
  Unavailable,
  usePocket,
  type Pocket,
} from './MobileTools'
import { brand } from './brand'
import type { ScreenProps } from './model'
import { Mark, SourceIcon } from './ui'
import { PtahMark } from './PtahMark'
import './styles/mobile.css'

const tabs = [
  { id: 'mobile', title: 'Home', icon: House, name: 'Morning brief' },
  { id: 'answer', title: 'Ask', icon: MessageCircle, name: 'Cited answers' },
  { id: 'watch', title: 'Agents', icon: Bot, name: 'Agent activity' },
  { id: 'inbox', title: 'Inbox', icon: Inbox, name: 'Inbox' },
  { id: 'pocket', title: 'Spaces', icon: Layers, name: 'Spaces & devices' },
] as const
const stories = [
  ...tabs,
  { id: 'pair', title: 'Pair', icon: ScanLine, name: 'Secure pairing' },
  { id: 'capture', title: 'Capture', icon: NotebookPen, name: 'Quick capture' },
  { id: 'alert', title: 'War Room', icon: Radio, name: 'Incident brief' },
  { id: 'assign', title: 'Delegate', icon: Send, name: 'Delegate a task' },
  { id: 'approval', title: 'Request', icon: ShieldCheck, name: 'One-time approval' },
] as const

const trip = {
  question: 'When should I leave for the train?',
  sources: [
    {
      source: 'Local files',
      name: 'Train reservation',
      text: 'Travel / Friday.pdf · Northbound express departs Union Station at 8:40 AM. Allow 25 minutes to get to the station.',
    },
    {
      source: 'Local files',
      name: 'Weekend itinerary',
      text: 'Arrive 20 minutes before departure to allow time to board.',
    },
  ],
} as const
const knowledge = {
  question: 'How do I get access to GitHub Copilot?',
  sources: [
    {
      source: 'Confluence',
      name: 'Software access',
      text: 'In the IT service catalog, open Engineering Tools and select GitHub Copilot. Seat requests go to your manager for approval.',
    },
    {
      source: 'Confluence',
      name: 'Developer onboarding',
      text: 'Once approved, sign in to your editor with your company GitHub account and authorize the organization using SSO.',
    },
  ],
} as const
const incident = {
  question: 'What happened at checkout?',
  sources: [
    {
      source: 'Logs',
      name: 'Payments service',
      text: '14:32:02.104 UTC · Trace 8fa21d · The connection pool reported 40 of 40 connections in use.',
    },
    {
      source: 'Logs',
      name: 'API gateway',
      text: '14:32:02.481 UTC · Trace 8fa21d · The checkout request returned a 504 gateway timeout.',
    },
  ],
} as const

type Decision = ReturnType<typeof useApproval>[0]
type Source = (typeof knowledge.sources | typeof incident.sources | typeof trip.sources)[number]
type Sheet = 'device' | 'examples' | 'grant' | 'morning' | 'changes' | 'stale' | 'locked' | Source

// An orbit of fine threads, kept vector-sharp at handset and review scales.
function OrbitArt() {
  return (
    <svg className="mp-orbit" viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <linearGradient id="mp-thread" x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor="var(--green)" />
          <stop offset=".4" stopColor="var(--blue)" />
          <stop offset=".76" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--primary)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#mp-thread)" strokeWidth=".8">
        {Array.from({ length: 56 }, (_, i) => (
          <ellipse
            key={i}
            cx="80"
            cy="80"
            rx="59"
            ry={24 + 11 * Math.cos((i * Math.PI) / 14)}
            transform={`rotate(${(i * 180) / 56} 80 80)`}
          />
        ))}
      </g>
    </svg>
  )
}

function Reviewer({ page, go }: ScreenProps) {
  return (
    <aside className="mp-review">
      <nav>
        <button onClick={() => go('catalog')}>
          <ChevronLeft />
          Storybook
        </button>
        <button onClick={() => go('home')}>
          <Monitor />
          Desktop
        </button>
      </nav>
      <div className="mp-review-title">
        <div className="mp-meta">
          <i /> Interactive concept
        </div>
        <h1>Mobile companion</h1>
        <p>Connect {brand}, GrokPtah or both. Switch spaces to keep work and personal activity separate.</p>
      </div>
      <div className="mp-story-list">
        {stories.map(({ id, icon: Icon, name }, index) => (
          <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
            <span className="mono">{String(index + 1).padStart(2, '0')}</span>
            <Icon />
            {name}
            <ArrowRight />
          </button>
        ))}
      </div>
      <p className="mp-disclaimer">
        Sample data only. Try going offline from the phone’s status menu to see what stays available.
      </p>
    </aside>
  )
}

function AskInput({ onAsk, followUp = false }: { onAsk: (q: string) => void; followUp?: boolean }) {
  const [text, setText] = useState('')
  const placeholder = followUp ? 'Ask a follow-up…' : 'Ask across your sources…'
  return (
    <form
      className="mp-input"
      onSubmit={(e) => {
        e.preventDefault()
        onAsk(text.trim())
        setText('')
      }}
    >
      <Orbit />
      <input
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => setText(e.target.value)}
        enterKeyHint="send"
      />
      <button aria-label={text.trim() ? 'Send question' : 'Show example questions'}>
        <ArrowUp />
      </button>
    </form>
  )
}

function PhoneHome({
  pocket,
  onAsk,
  decision,
  open,
}: {
  pocket: Pocket
  onAsk: (q: string) => void
  decision: Decision
  open: (sheet: Sheet) => void
}) {
  const { space, personal, go, hasAgent, hasDesk, canReview, agent } = pocket
  const pending = decision === 'pending'
  return (
    <>
      <div className="mp-hero">
        <button className="mp-meta" onClick={() => go('pocket')}>
          {space}
          <ChevronRight />
        </button>
        <h2>Hi, Chris.</h2>
        <OrbitArt />
      </div>
      {hasDesk ? (
        <AskInput onAsk={onAsk} />
      ) : (
        <button className="mp-action" onClick={() => go('assign')}>
          <Bot />
          Delegate to {agent}
        </button>
      )}
      <div className="mp-shortcuts">
        <button onClick={() => open('morning')}>
          <Sun />
          Morning brief
        </button>
        {hasDesk && (
          <button onClick={() => go('capture')}>
            <NotebookPen />
            Capture
          </button>
        )}
        {hasDesk && hasAgent && (
          <button onClick={() => go('assign')}>
            <Send />
            Delegate
          </button>
        )}
      </div>
      {canReview && (
        <>
          <h3>{pending ? 'Needs attention' : 'Latest decision'}</h3>
          <button
            className={'mp-card mp-notice' + (pending ? ' is-pending' : '')}
            onClick={() => go('approval')}
          >
            <span className="mp-meta">
              <ShieldEllipsis />
              {pending ? 'Approval requested' : 'Request ' + decision}
            </span>
            <strong>
              Run checkout tests
              <ChevronRight />
            </strong>
            <span>Atlas · GrokPtah · Run #184</span>
          </button>
        </>
      )}
      <h3>Jump back in</h3>
      <div className="mp-resume">
        {hasDesk &&
          (personal ? (
            <button onClick={() => onAsk(trip.question)}>
              <span>
                <TrainFront />
              </span>
              <div>
                Weekend away<small>Friday itinerary · 2 sources</small>
              </div>
              <ChevronRight />
            </button>
          ) : (
            <>
              <button onClick={() => go('alert')}>
                <span>
                  <Radio />
                </span>
                <div>
                  Checkout latency<small>War Room · INC-248</small>
                </div>
                <ChevronRight />
              </button>
              <button onClick={() => onAsk(knowledge.question)}>
                <span>
                  <BookOpen />
                </span>
                <div>
                  GitHub Copilot access<small>Answer · 2 sources</small>
                </div>
                <ChevronRight />
              </button>
            </>
          ))}
        {hasAgent && (
          <button onClick={() => go('watch')}>
            <span>
              <Bot />
            </span>
            <div>
              {canReview ? 'Checkout regression test' : agent + ' · Activity'}
              <small>
                {agent} · {pocket.agentHost}
              </small>
            </div>
            <ChevronRight />
          </button>
        )}
      </div>
    </>
  )
}
function Answer({
  personal,
  question,
  onAsk,
  open,
}: {
  personal: boolean
  question: string
  onAsk: (question: string) => void
  open: (sheet: Sheet) => void
}) {
  const isIncident = /checkout|inc-248|504|payments/i.test(question)
  const { sources } = personal ? trip : isIncident ? incident : knowledge
  const cite = (index: number, text: string) => (
    <span className="mp-cited">
      {text}
      <button
        className="mp-citation"
        aria-label={`Source ${index + 1}, ${sources[index].name}`}
        onClick={() => open(sources[index])}
      >
        {index + 1}
      </button>
    </span>
  )
  return (
    <>
      <div className="mp-prompt">{question}</div>
      <div className="mp-response">
        <div className="mp-model">
          <Mark size={22} />
          {brand}
          <span>Qwen 3 · Ollama</span>
        </div>
        {personal ? (
          <>
            <p>
              Leave by <b>7:55 AM</b> for Friday’s 8:40 train.
            </p>
            <p>
              Allow 25 minutes to get to {cite(0, 'Union Station.')} That leaves 20 minutes to{' '}
              {cite(1, 'board.')}
            </p>
            <div className="mp-trip">
              <span>
                7:55<small>Leave</small>
              </span>
              <ArrowRight />
              <span>
                8:20<small>Arrive</small>
              </span>
              <ArrowRight />
              <span>
                8:40<small>Depart</small>
              </span>
            </div>
          </>
        ) : isIncident ? (
          <>
            <p>
              The payments pool hit <b>40 of 40</b> {cite(0, 'connections.')} The gateway returned a 504 on
              the same trace <b>377 ms</b> {cite(1, 'later.')}
            </p>
            <p>Pool pressure could explain the timeout. The logs don’t establish what filled the pool.</p>
          </>
        ) : (
          <>
            <p>
              Request a seat through the <b>IT service catalog</b>.
            </p>
            <ol>
              <li>
                Choose <b>Engineering Tools → GitHub Copilot</b>.
              </li>
              <li>Submit the request for your manager’s {cite(0, 'approval.')}</li>
              <li>Sign in to your editor with your company GitHub account using {cite(1, 'SSO.')}</li>
            </ol>
          </>
        )}
      </div>
      <h3>Sources</h3>
      <div className="mp-card mp-sources">
        {sources.map((item, i) => (
          <button key={item.name} onClick={() => open(item)}>
            <span className="mono">{i + 1}</span>
            <SourceIcon source={item.source} size={20} />
            {item.name}
            <ChevronRight />
          </button>
        ))}
      </div>
      <AskInput followUp onAsk={onAsk} />
    </>
  )
}

function Brief({ onAsk, open }: { onAsk: (q: string) => void; open: (sheet: Sheet) => void }) {
  const series =
    'M0 63l18 -6 7 4 11 -3 14 6 8 -12 9 7 14 -7 8 4 17 -2 15 -9 8 6 12 -5 7 -17 13 5 11 -11 10 -13H300'
  return (
    <>
      <div className="mp-meta">
        <Radio /> INC-248 · War Room
      </div>
      <h2>Checkout latency</h2>
      <div className="mp-detail">
        <LockKeyhole /> Frozen evidence #04 · All times UTC
      </div>
      <div className="mp-card mp-plot">
        <div>
          <span>Payments pool</span>
          <strong>40 / 40</strong>
        </div>
        <svg viewBox="0 0 300 82" role="img" aria-label="Pool use rises to full capacity at 14:32 UTC">
          <defs>
            <linearGradient id="mp-pool" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--amber)" stopOpacity=".34" />
              <stop offset="1" stopColor="var(--amber)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path stroke="var(--line)" d="M0 10H300M0 41H300M0 72H300" />
          <path fill="url(#mp-pool)" d={series + 'V82H0Z'} />
          <path stroke="var(--amber)" strokeWidth="2" fill="none" d={series} />
          <circle cx="182" cy="10" r="4" fill="var(--amber)" />
        </svg>
        <div className="mono">
          <span>14:29</span>
          <span>14:32</span>
          <span>14:34</span>
        </div>
      </div>
      <p>
        The pool filled three minutes after v2.18.4 rolled out. A gateway timeout followed. The cause is still
        open.
      </p>
      <h3>Trace 8fa21d</h3>
      <div className="mp-card mp-sources">
        {incident.sources.map((item, i) => (
          <button key={item.name} onClick={() => open(item)}>
            <span className="mono">{i ? '+377 ms' : '+0 ms'}</span>
            {item.name}
            <ChevronRight />
          </button>
        ))}
      </div>
      <button className="mp-action" onClick={() => onAsk(incident.question)}>
        <MessageCircle />
        Ask about this trace
      </button>
    </>
  )
}

function Agent({
  decision,
  go,
  open,
}: {
  decision: Decision
  go: ScreenProps['go']
  open: (sheet: Sheet) => void
}) {
  const pending = decision === 'pending'
  const approved = decision === 'approved'
  return (
    <>
      <div className="mp-meta">
        <Bot /> GrokPtah · Run #184
      </div>
      <h2>Atlas</h2>
      <div className="mp-detail">
        <Server />
        studio-01 · Private service
      </div>
      <div className="mp-card mp-agent">
        <div className="mp-meta">
          <Activity />
          {pending ? 'Waiting for you' : approved ? 'Testing' : 'Paused'}
        </div>
        <strong>Checkout regression test</strong>
        <div className="mp-meter" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span>2 of 4 steps complete</span>
      </div>
      <h3>Run activity</h3>
      <ul className="mp-log">
        <li>
          <CircleCheck />
          <div>
            Read evidence #04<small>INC-248 · Checkout latency</small>
          </div>
        </li>
        <li>
          <CircleCheck />
          <div>
            <button className="mp-inspect" onClick={() => open('changes')}>
              Prepared a regression test
              <ChevronRight />
            </button>
            <small>checkout.test.ts · +7 lines</small>
          </div>
        </li>
        <li>
          <Clock3 />
          <div>
            {pending ? 'Test run needs approval' : approved ? 'Running tests' : 'Test run denied'}
            <small className="mono">{agentCommand}</small>
          </div>
        </li>
        <li>
          <FileText />
          Report results
        </li>
      </ul>
      <button className="mp-action" onClick={() => go('approval')}>
        <ShieldCheck />
        {pending ? 'Review request' : 'View receipt'}
      </button>
      <button className="mp-reset" onClick={() => go('assign')}>
        <Send />
        Delegate a task
      </button>
    </>
  )
}

function Approval({
  offline,
  stale,
  decision,
  decide,
  open,
  go,
}: {
  offline: boolean
  stale: boolean
  decision: Decision
  decide: (d: Decision) => void
  open: (sheet: Sheet) => void
  go: ScreenProps['go']
}) {
  const pending = decision === 'pending'
  const approved = decision === 'approved'
  return (
    <>
      <div className="mp-meta">
        <ShieldCheck /> GrokPtah · {pending ? 'Request' : 'Receipt'}
      </div>
      <h2>{pending ? 'Run checkout tests?' : approved ? 'Approved once' : 'Request denied'}</h2>
      <div className="mp-detail">Atlas · Run #184 · studio-01</div>
      <div className="mp-card mp-request">
        <div className="mp-meta">
          <Code2 /> Exact command
        </div>
        <code>{agentCommand}</code>
        <div>
          <GitBranch />
          Isolated checkout-api worktree
        </div>
        <div>
          <Clock3 />
          Two-minute limit
        </div>
        <div>
          <LockKeyhole />
          No network access or push
        </div>
      </div>
      {pending ? (
        <>
          <p>
            The test script can execute repository code and write to this worktree. Any other command requires
            a new request.
          </p>
          <button className="mp-inspect" onClick={() => open('changes')}>
            <ClipboardList />
            Review changes · +7
            <ChevronRight />
          </button>
          {stale && (
            <p className="mp-warning" role="alert">
              This request changed. Reload it before deciding.
            </p>
          )}
          {offline && <p className="mp-warning">Reconnect to review this request.</p>}
          <div className="mp-decide">
            <button disabled={offline || stale} onClick={() => decide('denied')}>
              Deny
            </button>
            <button className="mp-action" disabled={offline || stale} onClick={() => open('grant')}>
              Allow once
            </button>
          </div>
          {stale && (
            <button className="mp-reset" onClick={() => open('stale')}>
              Refresh request
            </button>
          )}
        </>
      ) : (
        <>
          <div role="status" className="mp-receipt">
            {approved ? <CircleCheck /> : <CircleX />}
            <p>
              {approved ? 'Atlas can run this command once.' : 'Atlas is paused. The command did not run.'}{' '}
              The decision is recorded for run #184.
            </p>
          </div>
          <button className="mp-action" onClick={() => go('watch')}>
            View run
            <ArrowRight />
          </button>
          <div className="mp-replay">
            <button className="mp-reset" onClick={() => go('run')}>
              <Monitor />
              Desktop receipt
            </button>
            <button className="mp-reset" onClick={() => decide('pending')}>
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </>
      )}
    </>
  )
}

export function PhoneSheet({ children, close }: { children: ReactNode; close: () => void }) {
  return (
    <div
      className="mp-backdrop"
      onClick={close}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close()
      }}
    >
      <div
        role="dialog"
        aria-labelledby="mp-caption"
        className="mp-sheet"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="mp-close" onClick={close} autoFocus aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </div>
  )
}

export function Mobile({ page, go }: ScreenProps) {
  const [decision, decide] = useApproval()
  const [offline, setOffline] = useState(false)
  const [thread, setThread] = useState<{ host: string; q: string }>()
  const [stale, setStale] = useState(false)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const pocket = usePocket(openPage, offline)
  const { space, personal, hasDesk, hasAgent, canReview, host } = pocket
  const question = thread?.host === host ? thread.q : personal ? trip.question : knowledge.question
  const activeTab =
    page === 'approval' || page === 'assign'
      ? 'watch'
      : page === 'alert'
        ? 'inbox'
        : page === 'pair'
          ? 'pocket'
          : page === 'capture'
            ? 'mobile'
            : page
  const unavailable =
    (!hasDesk && ['capture', 'answer'].includes(page)) ||
    (!hasAgent && ['watch', 'assign'].includes(page)) ||
    (page === 'approval' && !canReview) ||
    (page === 'alert' && (personal || !hasDesk))
  const title = stories.find((story) => story.id === page)?.title
  // Browser history can navigate away while a confirmation is open.
  useEffect(() => {
    const dismiss = () => setSheet(null)
    window.addEventListener('hashchange', dismiss)
    return () => window.removeEventListener('hashchange', dismiss)
  }, [])
  function openPage(next: ScreenProps['page']) {
    setSheet(null)
    go(next)
  }
  function ask(q: string) {
    const known = personal
      ? /train|union station|depart|leave/i
      : /checkout|inc-248|504|payments|copilot|github/i
    if (!known.test(q)) return setSheet('examples')
    setThread({ host, q })
    openPage('answer')
  }
  const device = (
    <button
      className={'mp-status' + (offline ? ' mp-warning' : '')}
      onClick={() => setSheet('device')}
      aria-label="Device status"
      aria-description={offline ? 'Offline' : 'Online'}
      aria-haspopup="dialog"
    >
      {offline ? <WifiOff /> : <Wifi />} <span>{offline ? 'Offline' : 'Online'}</span>
    </button>
  )

  return (
    <main className="mp-stage">
      <Reviewer
        page={page}
        go={(next) =>
          next === 'answer' ? ask(personal ? trip.question : knowledge.question) : openPage(next)
        }
      />
      <div className="mp-frame">
        <section className="mp-phone" aria-label="Mobile prototype">
          <div className="mp-content" inert={!!sheet}>
            <div className="mp-system" aria-hidden="true">
              <span>9:41</span>
              <i />
              <span>
                <Signal />
                <Wifi />
                <BatteryFull />
              </span>
            </div>
            <header>
              {page === 'mobile' ? (
                <div>
                  {hasDesk ? <Mark size={26} /> : <PtahMark size={26} />}
                  {hasDesk ? brand : 'GrokPtah'}
                </div>
              ) : (
                <button onClick={() => openPage(page === 'approval' ? 'watch' : 'mobile')}>
                  <ArrowLeft />
                  {title}
                </button>
              )}
              <div>
                {device}
                <button aria-label="Stories" className="mp-exit" onClick={() => go('catalog')}>
                  <Layers />
                </button>
              </div>
            </header>
            {offline && <div className="mp-offline">Offline preview · Cached examples only</div>}
            <section className="mp-page" key={page + (page === 'answer' ? question : '') + decision}>
              {unavailable ? (
                <Unavailable pocket={pocket} />
              ) : (
                <>
                  {page === 'mobile' && (
                    <PhoneHome pocket={pocket} onAsk={ask} decision={decision} open={setSheet} />
                  )}
                  {page === 'answer' && (
                    <Answer question={question} personal={personal} open={setSheet} onAsk={ask} />
                  )}
                  {page === 'alert' && <Brief onAsk={ask} open={setSheet} />}
                  {page === 'watch' &&
                    (canReview ? (
                      <Agent decision={decision} go={openPage} open={setSheet} />
                    ) : (
                      <AgentHome pocket={pocket} />
                    ))}
                  {page === 'approval' && (
                    <Approval
                      stale={stale}
                      offline={offline}
                      decision={decision}
                      decide={decide}
                      open={setSheet}
                      go={openPage}
                    />
                  )}
                  {page === 'inbox' && <PhoneInbox pocket={pocket} decision={decision} />}
                  {page === 'pocket' && <Spaces pocket={pocket} />}
                  {page === 'pair' && <Pair pocket={pocket} />}
                  {page === 'capture' && <Capture pocket={pocket} />}
                  {page === 'assign' && <Assign pocket={pocket} />}
                </>
              )}
            </section>
            <nav className="mp-tabs" aria-label="Mobile navigation">
              {tabs.map(({ id, icon: Icon, title }) => (
                <button
                  key={id}
                  aria-current={activeTab === id ? 'page' : undefined}
                  onClick={() => openPage(id)}
                >
                  <Icon />
                  {title}
                  {id === 'inbox' && canReview && decision === 'pending' && <i />}
                </button>
              ))}
            </nav>
          </div>
          {sheet && (
            <PhoneSheet close={() => setSheet(null)}>
              {sheet === 'device' && (
                <>
                  <h3 id="mp-caption">Device status</h3>
                  <p>
                    Chris Case · {space} · {host}
                  </p>
                  <p>
                    This concept pairs a phone with your private hosts. Approvals are simulated and limited to
                    the selected run.
                  </p>
                  <button
                    className="mp-action"
                    onClick={() => {
                      setOffline(!offline)
                      setSheet(null)
                    }}
                  >
                    {offline ? <Wifi /> : <WifiOff />}
                    {offline ? 'Reconnect' : 'Go offline'}
                  </button>
                  <button className="mp-reset" onClick={() => openPage('catalog')}>
                    <Layers />
                    Back to Storybook
                  </button>
                </>
              )}
              {sheet === 'examples' && (
                <>
                  <h3 id="mp-caption">Try a sample question</h3>
                  <p>Choose a saved answer in {space}.</p>
                  {(personal ? [trip.question] : [knowledge.question, incident.question]).map((q) => (
                    <button key={q} className="mp-example" onClick={() => ask(q)}>
                      {q}
                      <ChevronRight />
                    </button>
                  ))}
                </>
              )}
              {sheet === 'morning' && <MorningBrief pocket={pocket} decision={decision} />}
              {sheet === 'changes' && (
                <>
                  <div className="mp-meta">
                    <ClipboardList />
                    checkout-api · +7
                  </div>
                  <h3 id="mp-caption">checkout.test.ts</h3>
                  <p>Atlas proposes a regression test for a full pool. Expected response · HTTP 503.</p>
                  <pre className="mp-diff">{`+
+it('returns 503 for a full pool', async () => {
+  const pool = fakePool({ busy: 40, max: 40 })
+  const api = createApi({ pool })
+  const res = await api.post('/checkout')
+  expect(res.status).toBe(503)
+})`}</pre>
                  <small>Isolated test only. Approval does not merge or push changes.</small>
                </>
              )}
              {sheet === 'stale' && (
                <>
                  <h3 id="mp-caption">Request changed</h3>
                  <p role="alert">
                    The host replaced the pending test request. No permission was sent or queued.
                  </p>
                  <button
                    className="mp-action"
                    disabled={offline}
                    onClick={() => {
                      setStale(false)
                      setSheet(null)
                    }}
                  >
                    <RotateCcw />
                    Load latest request
                  </button>
                </>
              )}
              {sheet === 'locked' && (
                <>
                  <div className="mp-meta">
                    <Fingerprint />
                    Device verification
                  </div>
                  <h3 id="mp-caption">Identity unverified</h3>
                  <p role="alert">The simulated biometric check failed. The request remains pending.</p>
                  <button className="mp-action" onClick={() => setSheet(null)}>
                    Back to request
                  </button>
                </>
              )}
              {sheet === 'grant' && (
                <>
                  <div className="mp-meta">
                    <Fingerprint /> Simulated biometric check
                  </div>
                  <h3 id="mp-caption">Approve once?</h3>
                  <p>
                    Allow Atlas to run <code>{agentCommand}</code> once on studio-01 for run #184.
                  </p>
                  <button
                    className="mp-action"
                    disabled={offline || stale || decision !== 'pending'}
                    onClick={() => {
                      decide('approved')
                      setSheet(null)
                    }}
                  >
                    <Fingerprint />
                    Confirm approval
                  </button>
                  <button
                    className="mp-reset"
                    onClick={() => {
                      setStale(true)
                      setSheet('stale')
                    }}
                  >
                    Simulate stale request
                  </button>
                  <button className="mp-reset" onClick={() => setSheet('locked')}>
                    Simulate failed verification
                  </button>
                  <button className="mp-reset" onClick={() => setSheet(null)}>
                    Cancel
                  </button>
                </>
              )}
              {typeof sheet === 'object' && (
                <>
                  <div className="mp-meta">
                    <Database />
                    {sheet.source}
                  </div>
                  <h3 id="mp-caption">{sheet.name}</h3>
                  <p>{sheet.text}</p>
                </>
              )}
            </PhoneSheet>
          )}
        </section>
      </div>
    </main>
  )
}
