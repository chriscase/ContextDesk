import { useState } from 'react'
import {
  ArrowRight,
  Bot,
  Box,
  BriefcaseBusiness,
  Camera,
  Check,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  FileText,
  Fingerprint,
  Inbox,
  KeyRound,
  Laptop,
  Layers,
  Link,
  LockKeyhole,
  Mic,
  NotebookPen,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  ScanLine,
  Server,
  ShieldCheck,
  Smartphone,
  Sun,
  TrainFront,
  UserRound,
  WifiOff,
} from 'lucide-react'
import type { ScreenProps } from './model'
import { brand } from './brand'
import { useEnqueue } from './Operations'
import { fixture } from './Agents'

const devices = {
  Engineering: ['work-01', 'work-laptop'],
  Personal: ['studio-01', 'travel-laptop'],
} as const
const modes = { desk: brand, agent: 'GrokPtah', both: 'Both' }
type Mode = keyof typeof modes
type Space = keyof typeof devices
type Host = (typeof devices)[Space][number]
type RecordItem = { kind: 'capture' | 'task'; text: string; title: string }
type Device = { mode: Mode; records: RecordItem[] }

// Keep mock pairings and inbox contents across Storybook routes until reload.
const usePhoneSpace = fixture<Space>('Engineering')
const useSelectedHosts = fixture<Record<Space, Host>>({
  Engineering: 'work-01',
  Personal: 'studio-01',
})
const useHosts = fixture<Record<Host, Device>>({
  'work-01': { mode: 'both', records: [] },
  'work-laptop': { mode: 'desk', records: [] },
  'studio-01': { mode: 'both', records: [] },
  'travel-laptop': { mode: 'desk', records: [] },
})

export function usePocket(go: ScreenProps['go'], offline: boolean) {
  const [space, setSpace] = usePhoneSpace()
  const [selected, selectHost] = useSelectedHosts()
  const [hosts, setHosts] = useHosts()
  const host = selected[space]
  const { mode, records } = hosts[host]
  const hasDesk = mode !== 'agent'
  const hasAgent = mode !== 'desk'
  const personal = space === 'Personal'
  const canReview = hasAgent && host === 'work-01'
  // The existing Atlas run belongs to the coding service, independently of the evidence host.
  const agentHost = canReview ? 'studio-01' : host
  function update(device: Host, changes: Partial<Device>) {
    setHosts({ ...hosts, [device]: { ...hosts[device], ...changes } })
  }
  function choose(next: Host, pairing?: Mode) {
    if (!devices[space].some((id) => id === next)) return
    if (pairing && !offline) update(next, { mode: pairing })
    selectHost({ ...selected, [space]: next })
  }
  function save(record: RecordItem) {
    if (offline || (record.kind === 'task' ? !hasAgent : !hasDesk)) return
    update(host, { records: [record, ...records] })
  }
  return {
    space,
    personal,
    setSpace,
    host,
    agentHost,
    choose,
    hosts,
    mode,
    hasDesk,
    hasAgent,
    canReview,
    offline,
    go,
    save,
    agent: personal ? 'Piper' : host === 'work-01' ? 'Atlas' : 'Iris',
    records: records.filter((item) => (item.kind === 'capture' ? hasDesk : hasAgent)),
  }
}
export type Pocket = ReturnType<typeof usePocket>
type Props = { pocket: Pocket }

function DeviceSelector({
  pocket,
  onSelect,
  current,
}: Props & { onSelect: (id: Host) => void; current: Host }) {
  return (
    <div className="mp-card mp-devices">
      {devices[pocket.space].map((id, index) => (
        <button key={id} aria-pressed={current === id} onClick={() => onSelect(id)}>
          {index === 0 ? <Server /> : <Laptop />}
          <span>
            {id}
            <small>
              {pocket.hosts[id].mode === 'both' ? `${brand} + GrokPtah` : modes[pocket.hosts[id].mode]}
            </small>
          </span>
          {current === id && <CircleCheck />}
        </button>
      ))}
    </div>
  )
}

export function Spaces({ pocket }: Props) {
  const { space, setSpace, choose, host, go, hasDesk, hasAgent, personal } = pocket
  return (
    <>
      <div className="mp-meta">
        <Layers /> Current space
      </div>
      <h2>{space}</h2>
      <div className="mp-choice">
        {(['Engineering', 'Personal'] as const).map((name) => (
          <button key={name} aria-pressed={space === name} onClick={() => setSpace(name)}>
            {name === 'Engineering' ? <BriefcaseBusiness /> : <UserRound />}
            {name}
          </button>
        ))}
      </div>
      <div className="mp-privacy">
        <LockKeyhole />
        {personal
          ? 'Only your personal devices, notes and conversations appear here.'
          : 'Your work activity stays separate from personal conversations.'}
      </div>
      <h3>Active device</h3>
      <DeviceSelector pocket={pocket} onSelect={(id) => choose(id)} current={host} />
      <h3>Available here</h3>
      {hasDesk && (
        <div className="mp-channel">
          <FileText />
          {personal ? 'Private trip documents' : 'Engineering wiki and incident snapshots'}
        </div>
      )}
      {hasAgent && (
        <div className="mp-channel">
          <Bot />
          {pocket.agent} · {pocket.agentHost} ·{' '}
          {pocket.canReview ? 'Run review and delegation' : 'Read-only tasks'}
        </div>
      )}
      <button className="mp-action" onClick={() => go('mobile')}>
        Open {space}
        <ArrowRight />
      </button>
      <button className="mp-reset" onClick={() => go('pair')}>
        <Plus />
        Pair a device
      </button>
    </>
  )
}

export function Pair({ pocket }: Props) {
  const [host, setHost] = useState(pocket.host)
  const [mode, setMode] = useState<Mode>('both')
  const [step, setStep] = useState<'start' | 'manual' | 'verify' | 'expired' | 'paired'>('start')
  const [code, setCode] = useState('')
  const [match, setMatch] = useState(false)
  function reset() {
    setCode('')
    setMatch(false)
    setStep('start')
  }
  if (step === 'expired')
    return (
      <div className="mp-outcome">
        <Clock3 />
        <h2>Pairing code expired</h2>
        <p>No device access changed. Start again using a new invitation from the host.</p>
        <button className="mp-action" onClick={reset}>
          <RotateCcw />
          New sample code
        </button>
      </div>
    )
  if (step === 'paired')
    return (
      <Done
        title="Device paired"
        text={`${host} · ${pocket.space} · ${mode === 'both' ? brand + ' + GrokPtah' : modes[mode]}`}
        action="View spaces"
        next={() => pocket.go('pocket')}
      />
    )
  if (step === 'verify')
    return (
      <>
        <div className="mp-meta">
          <ShieldCheck /> Review pairing
        </div>
        <h2>{host}</h2>
        <div className="mp-detail">{pocket.space} · Private connection</div>
        <div className="mp-card mp-permissions">
          <div className="mp-meta">
            <Fingerprint /> Invitation fingerprint
          </div>
          <code>DEMO · 72BC 41AE 93F0</code>
          {mode !== 'agent' && (
            <p>
              <b>{brand}</b> can search this space and accept reviewed notes.
            </p>
          )}
          {mode !== 'desk' && (
            <p>
              <b>GrokPtah</b> on {host === 'work-01' ? 'studio-01' : host} can show progress and accept
              read-only tasks{host === 'work-01' ? ' and individual test decisions' : ''}.
            </p>
          )}
        </div>
        <label className="mp-confirm">
          <input type="checkbox" checked={match} onChange={(e) => setMatch(e.target.checked)} />
          The sample fingerprint matches the one on my host.
        </label>
        <button
          className="mp-action"
          disabled={!match || pocket.offline}
          onClick={() => {
            pocket.choose(host, mode)
            setStep('paired')
          }}
        >
          Confirm pairing
        </button>
        <button className="mp-reset" onClick={() => setStep('expired')}>
          Simulate expired invitation
        </button>
        <button className="mp-reset" onClick={reset}>
          Cancel
        </button>
      </>
    )
  return (
    <>
      <div className="mp-meta">
        <Smartphone /> {pocket.space} · Demo only
      </div>
      <h2>Pair a device</h2>
      <div className="mp-scan">
        <div>
          <ScanLine />
          <QrCode />
        </div>
        <span>
          Scan on this phone<small>Use the sample invitation from your desktop.</small>
        </span>
      </div>
      <h3>Choose the host</h3>
      <DeviceSelector pocket={pocket} current={host} onSelect={setHost} />
      <h3>Connect to</h3>
      <div className="mp-choice">
        {(Object.keys(modes) as Mode[]).map((id) => (
          <button key={id} aria-pressed={id === mode} onClick={() => setMode(id)}>
            {modes[id]}
          </button>
        ))}
      </div>
      {step === 'start' ? (
        <>
          <button className="mp-action" disabled={pocket.offline} onClick={() => setStep('verify')}>
            <ScanLine />
            Scan sample QR
          </button>
          <button className="mp-reset" onClick={() => setStep('manual')}>
            <KeyRound />
            Enter a code instead
          </button>
        </>
      ) : (
        <>
          <label className="mp-label">
            Use the sample code 842613
            <input
              inputMode="numeric"
              value={code}
              maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          {code.length === 6 && code !== '842613' && (
            <small role="alert">Invalid sample code. Try 842613.</small>
          )}
          <button
            className="mp-action"
            disabled={code !== '842613' || pocket.offline}
            onClick={() => setStep('verify')}
          >
            Verify code
          </button>
          <button className="mp-reset" onClick={reset}>
            Use sample QR
          </button>
        </>
      )}
    </>
  )
}

function Done({
  title,
  text,
  next,
  action,
}: {
  title: string
  text: string
  next: () => void
  action: string
}) {
  return (
    <div className="mp-outcome">
      <CircleCheck />
      <h2 role="status">{title}</h2>
      <p>{text}</p>
      <button className="mp-action" onClick={next}>
        {action}
        <ArrowRight />
      </button>
    </div>
  )
}

const formats = [
  {
    name: 'Voice',
    icon: Mic,
    work: 'Follow up on checkout timeouts with Payments after the next test run.',
    personal: 'Download the return ticket on Thursday evening.',
  },
  {
    name: 'Photo',
    icon: Camera,
    work: 'Whiteboard · Verify the pool limit of 40 before changing timeouts.',
    personal: 'Packing list · Jacket, charger, water bottle.',
  },
  {
    name: 'Link',
    icon: Link,
    work: 'https://example.org/engineering/onboarding',
    personal: 'https://example.org/travel/weekend',
  },
]

export function Capture({ pocket }: Props) {
  const [kind, setKind] = useState(0)
  const [draft, setDraft] = useState('')
  const [step, setStep] = useState<'select' | 'review' | 'saved'>('select')
  const format = formats[kind]
  const sample = pocket.personal ? format.personal : format.work
  if (step === 'saved')
    return (
      <Done
        title="Note saved"
        text={`${format.name} note · ${pocket.space} · ${pocket.host}`}
        action="View in inbox"
        next={() => pocket.go('inbox')}
      />
    )
  if (step === 'review')
    return (
      <>
        <div className="mp-meta">
          <NotebookPen /> {format.name} · Review draft
        </div>
        <h2>Check your note</h2>
        <label className="mp-label">
          Note text
          <textarea rows={4} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <div className="mp-card mp-destination">
          <LockKeyhole />
          <span>
            Save to {pocket.space}
            <small>
              {pocket.host} · {pocket.personal ? 'Private workspace' : 'Shared team notes'}
            </small>
          </span>
        </div>
        <p>Only the reviewed text will be saved. No attachments or agent access.</p>
        <button
          className="mp-action"
          disabled={!draft.trim() || pocket.offline}
          onClick={() => {
            pocket.save({ kind: 'capture', text: draft.trim(), title: format.name + ' note' })
            setStep('saved')
          }}
        >
          <Check />
          Confirm save
        </button>
        <button
          className="mp-reset"
          onClick={() => {
            setDraft('')
            setStep('select')
          }}
        >
          Discard draft
        </button>
      </>
    )
  return (
    <>
      <div className="mp-meta">
        <NotebookPen />
        {pocket.space}
      </div>
      <h2>Quick capture</h2>
      <div className="mp-choice">
        {formats.map(({ name, icon: Icon }, i) => (
          <button key={name} aria-pressed={kind === i} onClick={() => setKind(i)}>
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="mp-card mp-capture">
        {kind === 0 ? (
          <svg viewBox="0 0 292 100" role="img" aria-label="Sample voice waveform">
            {Array.from({ length: 58 }, (_, i) => {
              const a = 5 + Math.abs(31 * Math.sin(i / 4) * Math.cos(i / 7)) + 7 * Math.sin(i * 2.91) ** 2
              return (
                <path
                  key={i}
                  d={`M${i * 5 + 3} ${50 - a}v${a * 2}`}
                  stroke={i < 40 ? 'var(--accent)' : 'var(--blue)'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )
            })}
          </svg>
        ) : kind === 1 ? (
          <div className="mp-photo">
            <b>{pocket.personal ? 'Packing list' : 'Pool review'}</b>
            <span>{sample.split(' · ')[1]}</span>
          </div>
        ) : (
          <Link size={54} />
        )}
        <span className="mp-meta">Sample {['voice · 00:08', 'photo', 'link'][kind]}</span>
        <p>{sample}</p>
      </div>
      <div className="mp-privacy">
        <LockKeyhole />
        Preview only. No microphone, camera or website access.
      </div>
      <button
        className="mp-action"
        onClick={() => {
          setDraft(sample)
          setStep('review')
        }}
      >
        Review draft
        <ArrowRight />
      </button>
    </>
  )
}

export function Assign({ pocket }: Props) {
  const enqueue = useEnqueue()
  const prompt = pocket.personal
    ? 'Draft a packing checklist for my weekend trip.'
    : 'Review the regression test and summarize missing cases.'
  const [task, setTask] = useState(prompt)
  const [include, setInclude] = useState(false)
  const [step, setStep] = useState<'edit' | 'review' | 'queued'>('edit')
  const context = pocket.personal
    ? 'Train leaves Friday at 8:40 AM.'
    : 'Snapshot #04 · Payments pool 40/40 before the gateway timeout. Cause unknown.'
  if (step === 'queued')
    return (
      <Done
        title="Task queued"
        text={`${pocket.agent} will report back in ${pocket.space}. This sample does not start a live run.`}
        action="Track in inbox"
        next={() => pocket.go('inbox')}
      />
    )
  return (
    <>
      <div className="mp-meta">
        <Bot />
        {pocket.space} · GrokPtah
      </div>
      <h2>{step === 'edit' ? 'Delegate a task' : 'Review delegation'}</h2>
      <div className="mp-card mp-destination">
        <Bot />
        <span>
          {pocket.agent}
          <small>
            {pocket.agentHost} · {pocket.personal ? 'Trip planning' : 'Code review'}
          </small>
        </span>
      </div>
      {step === 'edit' ? (
        <>
          <label className="mp-label">
            Instructions
            <textarea rows={3} maxLength={140} value={task} onChange={(e) => setTask(e.target.value)} />
          </label>
          {pocket.hasDesk && (
            <label className="mp-confirm">
              <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} />
              <span>
                Include one {brand} excerpt<small>{context}</small>
              </span>
            </label>
          )}
        </>
      ) : (
        <>
          <p className="mp-break">{task}</p>
          <small>{include ? context : 'No attached evidence'}</small>
        </>
      )}
      <div className="mp-channel">
        <LockKeyhole />
        Read only · No file edits or commands
      </div>
      <div className="mp-channel">
        <Clock3 />
        One run · 5 min · 4,000 tokens
      </div>
      <button
        className="mp-action"
        disabled={!task.trim() || pocket.offline}
        onClick={() => {
          if (step === 'edit') return setStep('review')
          if (pocket.canReview)
            enqueue(task.trim(), pocket.agent, include ? 'Phone · Snapshot #04' : 'Phone assignment')
          pocket.save({
            kind: 'task',
            title: `${pocket.agent} · Queued`,
            text: task.trim() + (include ? ' · ' + context : ''),
          })
          setStep('queued')
        }}
      >
        {step === 'edit' ? 'Review task' : 'Confirm delegation'}
        <ArrowRight />
      </button>
      {step === 'review' && (
        <button className="mp-reset" onClick={() => setStep('edit')}>
          Edit task
        </button>
      )}
    </>
  )
}

export function PhoneInbox({ pocket, decision }: Props & { decision: string }) {
  const [filter, setFilter] = useState('All')
  const { canReview, personal, hasDesk, host, space, go, records } = pocket
  const actions = filter !== 'Notes'
  const visible = records.filter(
    (item) => filter === 'All' || (filter === 'Notes') === (item.kind === 'capture'),
  )
  const request = actions && canReview
  const brief = hasDesk && filter === 'All'
  return (
    <>
      <div className="mp-meta">
        <Inbox />
        {space} · {host}
      </div>
      <h2>Inbox</h2>
      <div className="mp-choice">
        {['All', 'Agents', 'Notes'].map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}>
            {f}
          </button>
        ))}
      </div>
      {request && (
        <button
          className={'mp-card mp-notice' + (decision === 'pending' ? ' is-pending' : '')}
          onClick={() => go('approval')}
        >
          <span className="mp-meta">
            <ClipboardCheck />
            {decision === 'pending' ? 'Needs approval' : 'Request ' + decision}
          </span>
          <strong>
            Run checkout tests <ChevronRight />
          </strong>
          <span>Atlas · Run #184 · {pocket.agentHost}</span>
        </button>
      )}
      {visible.map((record, i) => (
        <details className="mp-card mp-record" key={filter + i}>
          <summary>
            {record.kind === 'task' ? <Bot /> : <FileText />}
            {record.title}
            <ChevronRight />
          </summary>
          <p className="mp-break">{record.text}</p>
          {record.kind === 'task' && canReview && (
            <button className="mp-reset" onClick={() => go('queue')}>
              View GrokPtah queue
              <ArrowRight />
            </button>
          )}
        </details>
      ))}
      {brief && (
        <div className="mp-resume">
          <button onClick={() => go(personal ? 'answer' : 'alert')}>
            <span>{personal ? <TrainFront /> : <Radio />}</span>
            <div>
              {personal ? 'Weekend travel' : 'Checkout latency'}
              <small>{personal ? 'Friday itinerary' : 'War Room · INC-248'}</small>
            </div>
            <ChevronRight />
          </button>
        </div>
      )}
      {!request && !brief && !visible.length && (
        <div className="mp-outcome">
          <Box />
          <p>
            No {filter === 'All' ? 'updates' : filter.toLowerCase()} on {host} yet.
          </p>
        </div>
      )}
      {hasDesk && filter !== 'Agents' && (
        <button className="mp-reset" onClick={() => go('capture')}>
          <Plus />
          Capture a note
        </button>
      )}
      {pocket.hasAgent && filter !== 'Notes' && (
        <button className="mp-reset" onClick={() => go('assign')}>
          <Bot />
          Delegate a task
        </button>
      )}
    </>
  )
}

export function MorningBrief({ pocket, decision }: Props & { decision: string }) {
  const { personal, space, hasAgent, hasDesk, canReview, go, records } = pocket
  return (
    <>
      <div className="mp-meta">
        <Sun /> Morning brief · {space}
      </div>
      <h3 id="mp-caption">Your day at a glance</h3>
      <p>
        {personal && hasDesk
          ? 'Your train leaves Friday at 8:40 AM. Allow 45 minutes for travel and boarding.'
          : hasDesk
            ? 'The payments pool filled just before checkout timed out.'
            : ''}
        {hasAgent &&
          (canReview
            ? decision === 'pending'
              ? ' Atlas is waiting for permission to run the regression test.'
              : decision === 'approved'
                ? ' Atlas is testing a possible explanation.'
                : ' Atlas is paused following your decision.'
            : ' ' + pocket.agent + ' is available for a read-only task.')}
      </p>
      {hasDesk && (
        <button className="mp-example" onClick={() => go(personal ? 'answer' : 'alert')}>
          {personal ? 'Friday travel · Leave by 7:55 AM' : 'Checkout latency · Cause still open'}
          <ChevronRight />
        </button>
      )}
      {hasAgent && (
        <button className="mp-example" onClick={() => go('watch')}>
          {canReview ? 'Review run #184' : pocket.agent + ' · View agent'}
          <ChevronRight />
        </button>
      )}
      {records.length > 0 && (
        <button className="mp-example" onClick={() => go('inbox')}>
          {records.length} new in your inbox
          <ChevronRight />
        </button>
      )}
    </>
  )
}

export function AgentHome({ pocket }: Props) {
  const jobs = pocket.records.filter((record) => record.kind === 'task')
  return (
    <>
      <div className="mp-meta">
        <Bot />
        {pocket.space} · GrokPtah
      </div>
      <h2>{pocket.agent}</h2>
      <div className="mp-detail">
        <Server />
        {pocket.host} · Private service
      </div>
      <div className="mp-card mp-agent">
        <div className="mp-meta">{jobs.length ? 'Queued' : 'Ready'}</div>
        <strong>{pocket.personal ? 'Plan your weekend' : 'Review code'}</strong>
        <span>Read-only tasks · {jobs.length} queued</span>
      </div>
      {jobs.map((job, i) => (
        <p className="mp-break" key={i}>
          {job.text}
        </p>
      ))}
      <button className="mp-action" onClick={() => pocket.go('assign')}>
        Delegate a task
        <ArrowRight />
      </button>
    </>
  )
}

export function Unavailable({ pocket }: Props) {
  return (
    <div className="mp-outcome">
      {pocket.offline ? <WifiOff /> : <LockKeyhole />}
      <h2>Outside this scope</h2>
      <p>
        That view is unavailable with {pocket.space} on {pocket.host}. Check the paired services or switch
        spaces.
      </p>
      <button className="mp-action" onClick={() => pocket.go('pocket')}>
        View spaces
      </button>
      <button className="mp-reset" onClick={() => pocket.go('pair')}>
        <Plus />
        Pair a device
      </button>
    </div>
  )
}
