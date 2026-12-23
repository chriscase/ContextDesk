import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  CloudOff,
  Database,
  Fingerprint,
  Gauge,
  HardDrive,
  Info,
  Layers3,
  LockKeyhole,
  Monitor,
  Moon,
  Network,
  Palette,
  Radio,
  RefreshCcw,
  Server,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Users,
  WifiOff,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react'
import { brand } from './brand'
import tokens from '../design/tokens.json'
import { Heading, Line, Message, Origin, Outcome } from './MobileAppConnect'
import {
  cacheDeadline,
  canAnswer,
  hasCase,
  pendingRequests,
  requestInfo,
  requestKinds,
  reviewFor,
  reviewSession,
  selection,
  withReview,
  type ActivityProps,
  type ActivitySheet,
  type AppPage,
  type InboxFilter,
  type RequestKind,
  type RequestRecord,
  type Session,
  type SpaceReview,
  type Verdict,
} from './mobileAppData'

function context(props: ActivityProps) {
  const { session, save, space, origin, current } = props
  const review = reviewFor(session)
  const admin = current?.roles[space] === 'Admin'
  const incident = hasCase(space, origin) && review.caseAccess !== 'Access lost'
  const update = (change: Partial<SpaceReview>) => save(withReview(session, change))
  const kinds = requestKinds(space, origin)
  return { ...props, review, admin, incident, update, kinds }
}
type View = ReturnType<typeof context>
type Link = { icon: LucideIcon; title: string; detail?: string; run: () => void; tag?: string }
function Row({ icon, title, detail, run, tag }: Link) {
  return (
    <button
      className="ma-menu mw-row mx-row"
      aria-label={title}
      aria-description={[detail, tag].filter(Boolean).join(' ') || undefined}
      onClick={run}
    >
      <Line icon={icon} title={title} detail={detail}>
        {tag && <span className="ma-badge">{tag}</span>}
        <ChevronRight />
      </Line>
    </button>
  )
}
function Group({ title, items }: { title: string; items: Link[] }) {
  if (!items.length) return null
  return (
    <section className="mx-group">
      <h3>{title}</h3>
      <div className="ma-card">
        {items.map((item) => (
          <Row key={item.title} {...item} />
        ))}
      </div>
    </section>
  )
}
function Unavailable({ open }: View) {
  return (
    <Outcome
      icon={LockKeyhole}
      title="Outside this scope"
      action="Switch workspace"
      next={() => open('app-spaces')}
    >
      This item is no longer available to this account. Choose a different workspace or pair another server.
    </Outcome>
  )
}

// Follow the gallery's simulated system appearance by default. Explicit choices
// change only the handset, including its sheets and native controls.
export function handsetStyle({ settings }: Session): CSSProperties {
  const theme = settings.theme === 'Dark' ? 'dark' : settings.theme === 'Light' ? 'light' : undefined
  const palette = theme ? Object.entries(tokens.base[theme]).map(([key, value]) => ['--' + key, value]) : []
  const type = settings.enlarged
    ? Object.entries(tokens.type).map(([key, t]) => [
        '--studio-type-' + key,
        t.weight +
          ' ' +
          (t.size / tokens.type.body.size) * 1.25 +
          'rem/' +
          t.lineHeight +
          ' var(--' +
          t.family +
          ')',
      ])
    : []
  return { ...Object.fromEntries([...palette, ...type]), colorScheme: theme }
}

function useExpired(deadline: number) {
  const [expired, setExpired] = useState(() => Date.now() >= deadline)
  useEffect(() => {
    const duration = deadline - Date.now()
    setExpired(duration <= 0)
    if (duration <= 0) return
    const timer = setTimeout(() => setExpired(true), duration)
    return () => clearTimeout(timer)
  }, [deadline])
  return expired
}
function watcherLink({ update, open }: View, watcher: SpaceReview['watcher']): Link {
  const index = watcher === 'index'
  return {
    icon: index ? Layers3 : Radio,
    title: index ? 'Index freshness' : 'Source changes',
    detail: index ? '09:30 UTC · Quiet' : '09:35 UTC · New matches',
    run: () => {
      update({ watcher })
      open('app-watcher', index ? 'Quiet' : 'Fired')
    },
  }
}
function inbox(view: View) {
  const { session, review, space, origin, update, open, kinds, incident } = view
  const pending = pendingRequests(session, space, origin)
  const entries: { key: string; group: InboxFilter; link: Link }[] = []
  for (const kind of kinds) {
    const request = requestInfo(session, space, origin, kind)
    const receipt = review.requests[kind]
    const live = pending.includes(kind)
    const unknown = receipt?.phase === 'unknown'
    const answered = receipt?.phase === 'answered'
    if (!live && !answered && !unknown) continue
    entries.push({
      key: request.id + '-' + (receipt?.phase ?? request.revision),
      group: live ? 'Decisions' : 'Receipts',
      link: {
        icon: live ? ShieldCheck : ClipboardCheck,
        title: request.title,
        detail: live
          ? request.shared
            ? 'Shared note · Admin grant required'
            : 'Private draft · One decision'
          : unknown
            ? 'Check receipt · Reply lost'
            : receipt?.decision + ' · Decision recorded',
        tag: live ? 'By 09:46' : undefined,
        run: () => {
          update({ request: kind })
          open('app-request', live ? 'Pending' : unknown ? 'Unknown outcome' : 'Receipt')
        },
      },
    })
  }
  if (space !== 'Personal') {
    for (const watcher of ['source', 'index'] as const) {
      entries.push({ key: 'check-' + watcher + '-1', group: 'Watchers', link: watcherLink(view, watcher) })
    }
  }
  if (incident && review.caseAccess !== 'None' && review.caseAccess !== 'Fingerprint mismatch')
    entries.push({
      key: 'brief-' + review.snapshot,
      group: 'Incidents',
      link: {
        icon: BookOpen,
        title: 'INC-248 · Checkout latency',
        detail: 'Frozen snapshot #' + review.snapshot + ' · UTC',
        run: () => open('app-incidents'),
      },
    })
  entries.push({
    key: 'sync-08',
    group: 'Sync',
    link: {
      icon: RefreshCcw,
      title: 'Refresh interrupted',
      detail: '09:31 UTC · Last complete page kept',
      run: () => open('app-sync', 'Interrupted'),
    },
  })
  return entries
}
const filters: InboxFilter[] = ['All', 'Decisions', 'Watchers', 'Incidents', 'Sync', 'Receipts']
function Inbox(view: View) {
  const { review, update, state, open, session, incident } = view
  const expired = useExpired(session.decisionDeadline)
  if (state === 'Withdrawn link') return <Unavailable {...view} />
  const partial = state === 'Partial',
    gap = state === 'Gap',
    empty = state === 'Empty'
  const entries = empty
    ? []
    : inbox(view).filter((event) => !partial || event.group === 'Decisions' || event.group === 'Receipts')
  // The duplicate fixture delivers an identical event twice on reconnect.
  const delivered = state === 'Duplicate' ? [...entries, ...entries.slice(0, 1)] : entries
  const distinct = [...new Map(delivered.map((event) => [event.key, event])).values()]
  const pending = expired ? 0 : distinct.filter((item) => item.group === 'Decisions').length
  const signature = distinct.map((e) => e.key).join('|')
  const seen = review.readThrough === signature
  const selected = distinct.filter(
    (item) =>
      review.filter === 'All' ||
      (review.filter === item.group && (!review.watcherFilter || item.key === review.watcherFilter)),
  )
  const activity = selected.filter((item) => item.group !== 'Decisions')
  return (
    <>
      <Heading label="Workspace inbox" title="Activity" />
      <div className="mx-feed">
        <div className="mw-section">
          <span className="mx-count">
            <Activity />
            {partial || gap
              ? 'Incomplete activity'
              : pending === 1
                ? '1 pending item'
                : (pending || 'No') + ' pending items'}
          </span>
          {!partial && !gap && distinct.length > 0 && (
            <span className="ma-badge">{seen ? 'Read' : 'Unread'}</span>
          )}
        </div>
        <label>
          Filter activity
          <select
            value={review.filter}
            onChange={(e) => update({ filter: e.target.value as InboxFilter, watcherFilter: undefined })}
          >
            {filters.map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      {partial && (
        <Message warn>Watcher, incident and sync updates are unavailable. The total is unknown.</Message>
      )}
      {review.filter === 'Watchers' && review.watcherFilter && (
        <button className="ma-link" onClick={() => update({ watcherFilter: undefined })}>
          Show all watcher updates
        </button>
      )}
      {gap && <Message warn>A page is missing. Your read position has not moved.</Message>}
      {state === 'Duplicate' && (
        <Message icon={Check}>A repeated event was combined with its original.</Message>
      )}
      {(partial || gap) && (
        <button className="ma-secondary" onClick={() => open('app-activity')}>
          Recover missing updates
        </button>
      )}
      {empty ? (
        <Message icon={CircleCheck}>Nothing needs attention in this workspace.</Message>
      ) : !selected.length ? (
        <Message>No events match this filter.</Message>
      ) : (
        <>
          <Group
            title="Needs a decision"
            items={selected.filter((item) => item.group === 'Decisions').map((item) => item.link)}
          />
          <Group
            title={review.filter === 'All' ? 'Recent updates' : review.filter}
            items={activity.map((item) => item.link)}
          />
        </>
      )}
      {!!distinct.length && !partial && !gap && (
        <div className="mx-read">
          <small>
            {seen
              ? 'Read through the latest update. Pending decisions are unchanged.'
              : 'Read through 09:25 UTC'}
          </small>
          {!seen && (
            <button className="ma-link" onClick={() => update({ readThrough: signature })}>
              <Check />
              Mark all as read
            </button>
          )}
        </div>
      )}
      <div className="mw-pair">
        <button className="ma-secondary" onClick={() => open('app-watchers')}>
          <Radio />
          Watchers
        </button>
        <button className="ma-secondary" onClick={() => open('app-notify')}>
          <Bell />
          Notifications
        </button>
      </div>
      {incident && (
        <button className="ma-link" onClick={() => open('app-incidents')}>
          Incident briefs
          <ChevronRight />
        </button>
      )}
      {incident && !review.caseAccess && !empty && !partial && review.filter === 'All' && (
        <button className="ma-link" onClick={() => open('app-trace')}>
          <Network />
          Trace evidence
        </button>
      )}
    </>
  )
}

function decisionUpdate(view: View, kind: RequestKind, value: RequestRecord) {
  return withReview(view.session, { requests: { ...view.review.requests, [kind]: value } })
}
function Request(view: View) {
  const { state, session, review, origin, space, save, open, show, present, admin, kinds, current } = view
  const expired = useExpired(session.decisionDeadline)
  const kind = review.request
  if (!kinds.includes(kind)) return <Unavailable {...view} />
  const info = requestInfo(session, space, origin, kind)
  const result = review.requests[kind]
  const back = () => open('app-activity')
  const label = 'Decision ' + info.id
  const receipt = info.id + '-01'
  if (result?.phase === 'unknown')
    return (
      <>
        <Heading title="Outcome unknown" label="Decision receipt">
          The reply was lost. Check this decision before taking any further action.
        </Heading>
        <div className="ma-card">
          <Line icon={Clock3} title={info.id} detail="No retry or duplicate decision" />
        </div>
        <button
          className="ma-primary"
          onClick={() => {
            save(decisionUpdate(view, kind, { ...result, phase: 'answered' }))
            show('Receipt')
          }}
        >
          Check receipt
        </button>
        <button className="ma-link" onClick={back}>
          Back to Activity
        </button>
      </>
    )
  if (result?.phase === 'answered') {
    const allowed = result.decision === 'Allowed once'
    function checkOutcome() {
      if (!result || result.completed || !allowed) return
      const next = decisionUpdate(view, kind, { ...result, completed: true })
      const note = { title: info.title, text: info.text }
      const data = next.workspace
      const workspace = info.shared
        ? {
            ...data,
            published: note,
            selectedSaved: note,
            retracted: false,
            otherSaved: data.published ? [data.published, ...(data.otherSaved ?? [])] : data.otherSaved,
          }
        : {
            ...data,
            draft: note,
            discarded: false,
            otherDrafts: data.draft ? [data.draft, ...(data.otherDrafts ?? [])] : data.otherDrafts,
          }
      save({ ...next, workspace })
    }
    return (
      <>
        <Heading
          label="Decision receipt"
          title={state === 'Already answered' ? 'Already answered' : (result.decision ?? 'Answered')}
        >
          {info.title} · {space}
        </Heading>
        <div className="ma-card">
          <Line icon={CircleCheck} title={result.decision ?? 'Answered'} detail="One decision recorded" />
          <Line icon={ClipboardCheck} title={receipt} detail={label} />
          <Line icon={Server} title={origin} detail={'Revision ' + info.revision + ' · ' + info.digest} />
        </div>
        <Message icon={allowed ? Info : ShieldCheck}>
          {!allowed
            ? 'Denied. No change was made.'
            : !result.completed
              ? 'Permission recorded. The change has not been confirmed.'
              : info.shared
                ? 'Publication confirmed. The note is shared with this workspace.'
                : 'Draft saved for your review. It stays out of shared memory.'}
        </Message>
        {allowed &&
          (!result.completed ? (
            <button className="ma-primary" onClick={checkOutcome}>
              Check outcome
            </button>
          ) : (
            <button className="ma-primary" onClick={() => open('app-memory')}>
              View memory
              <ArrowRight />
            </button>
          ))}
        <button className="ma-secondary" onClick={back}>
          Back to Activity
        </button>
      </>
    )
  }
  const changed = result?.phase === 'changed' || state === 'Changed'
  const elapsed = expired || result?.phase === 'expired' || state === 'Expired'
  const blocked = state === 'Blocked' || !canAnswer(session, info)
  const enabled = !blocked && !elapsed && !changed
  const reason = elapsed
    ? 'This request expired. No decision can be sent.'
    : changed
      ? 'The revision changed. This copy cannot be used.'
      : info.shared && !admin
        ? 'Only an authorized workspace admin can decide on a shared note.'
        : 'This device has no decision grant for this request.'
  function decide(verdict: Verdict) {
    if (enabled && canAnswer(session, info)) present({ kind: 'decision', request: info, verdict })
  }
  return (
    <>
      <Heading
        label={'Permission request · ' + info.id}
        title={info.shared ? 'Share this note?' : 'Save a private draft?'}
      >
        {current?.name} · {brand} session {info.sessionId}
      </Heading>
      {state === 'Cancelled confirmation' && enabled && (
        <Message>Check cancelled. This request is still pending.</Message>
      )}
      {!enabled && <Message warn>{reason}</Message>}
      <div className="mw-surface">
        <div className="mw-section">
          <h3>{info.title}</h3>
          <span className="ma-badge">Revision {info.revision}</span>
        </div>
        <blockquote className="mw-quote">{info.text}</blockquote>
        <small>
          {info.shared
            ? 'Workspace memory · All ' + space + ' members'
            : 'Your review drafts · Only you · Excluded from recall'}
        </small>
      </div>
      <div className="ma-card">
        <Line icon={Server} title={space} detail={origin} />
        <Line icon={Fingerprint} title={'Digest ' + info.digest} detail="This phone · One decision" />
        <Line
          icon={Clock3}
          title={elapsed ? 'Expired' : 'Expires 09:46 UTC'}
          detail="Five-minute review window"
        />
      </div>
      <div className="mw-pair">
        <button
          className="ma-secondary"
          disabled={!enabled}
          onClick={() => decide('Denied')}
          aria-haspopup="dialog"
        >
          <X />
          Deny
        </button>
        <button
          className="ma-primary"
          disabled={!enabled}
          onClick={() => decide('Allowed once')}
          aria-haspopup="dialog"
        >
          <Check />
          Allow once
        </button>
      </div>
      <small>Each choice requires a device check. Permission and completion have separate receipts.</small>
      <button className="ma-link" onClick={back}>
        Back to Activity
      </button>
    </>
  )
}

function DecisionCheck({
  view,
  item,
  close,
}: {
  view: View
  item: Extract<ActivitySheet, { kind: 'decision' }>
  close: () => void
}) {
  const { session, review, space, origin, save, show, state } = view
  const { request, verdict } = item
  const sent = useRef(false)
  const elapsed = useExpired(session.decisionDeadline)
  const current = requestInfo(session, space, origin, review.request)
  const valid =
    !elapsed &&
    canAnswer(session, request) &&
    state !== 'Blocked' &&
    request.id === current.id &&
    request.digest === current.digest &&
    request.revision === current.revision
  const allow = verdict === 'Allowed once'
  function confirm() {
    // Re-check at the moment of use even if the expiry timer has not painted.
    if (sent.current || !valid || !canAnswer(session, request)) return
    sent.current = true
    save(decisionUpdate(view, request.kind, { phase: 'answered', decision: verdict }))
    show('Receipt')
  }
  return (
    <div className="ma-stack">
      <h3 id="mp-caption">Device check</h3>
      <Message icon={Fingerprint}>
        Simulated check on this phone for {view.current?.name}. One decision only.
      </Message>
      <div className="ma-card">
        <Line
          icon={allow ? ShieldCheck : X}
          title={(allow ? 'Allow once · ' : 'Deny · ') + request.title}
          detail={space + ' · ' + origin}
        />
        <Line
          icon={Fingerprint}
          title={request.digest}
          detail={'Revision ' + request.revision + ' · ' + request.id}
        />
      </div>
      {!valid && (
        <Message warn>{elapsed ? 'Request expired.' : 'Request unavailable.'} No decision was sent.</Message>
      )}
      <button className="ma-primary" disabled={!valid} onClick={confirm}>
        <Fingerprint />
        {allow ? 'Confirm once' : 'Confirm denial'}
      </button>
      <button
        className="ma-secondary"
        onClick={() => {
          close()
          if (valid) show('Cancelled confirmation')
        }}
      >
        Cancel check
      </button>
    </div>
  )
}

function Watchers(view: View) {
  const { state, space, open } = view
  const disabled = state === 'Disabled' || !!view.review.watcherPaused,
    partial = state === 'Partial'
  if (state === 'Empty' || space === 'Personal')
    return (
      <Outcome icon={Radio} title="No watchers" action="Back to Activity" next={() => open('app-activity')}>
        No watchers are visible in this workspace. An admin can set them up on desktop.
      </Outcome>
    )
  return (
    <>
      <Heading label="Operations" title="Watchers">
        Scheduled checks in {space}.
      </Heading>
      <Message icon={disabled ? Clock3 : Radio} warn={disabled}>
        {disabled
          ? 'Workspace watchers are paused. These results are from earlier checks.'
          : 'Workspace watchers enabled · Checked 09:41 UTC'}
      </Message>
      {partial && <Message warn>Some results could not be read. The list is incomplete.</Message>}
      <Group
        title="Latest checks"
        items={
          partial ? [watcherLink(view, 'source')] : [watcherLink(view, 'source'), watcherLink(view, 'index')]
        }
      />
      <button
        className="ma-secondary"
        onClick={() => open('app-watchers', disabled ? 'Disabled' : 'Enabled')}
      >
        <RefreshCcw />
        Refresh status
      </button>
      <button className="ma-link" onClick={() => open('app-notify')}>
        Notification settings
        <ChevronRight />
      </button>
    </>
  )
}
function Watcher(view: View) {
  const { review, open, update, admin, state, show, space } = view
  const [refreshed, setRefreshed] = useState(false)
  const index = review.watcher === 'index'
  const quiet = state === 'Quiet' || (index && state === 'Desktop guidance'),
    failed = state === 'Failed',
    never = state === 'Never run'
  const guidance = state === 'Desktop guidance'
  const stale = state === 'Stale'
  if (state === 'Removed' || space === 'Personal')
    return (
      <Outcome
        icon={Radio}
        title="Watcher unavailable"
        action="Back to watchers"
        next={() => open('app-watchers')}
      >
        This check was removed or is outside your access. Refresh the list.
      </Outcome>
    )
  return (
    <>
      <Heading label="Watcher details" title={index ? 'Index freshness' : 'Source changes'}>
        {space} · Every {index ? '30' : '15'} minutes
      </Heading>
      {review.watcherPaused && (
        <Message warn>Workspace watchers are paused. These results are from earlier checks.</Message>
      )}
      {stale && !refreshed && (
        <Message warn>Status is out of date. Refresh before relying on this result.</Message>
      )}
      <div className="ma-card">
        <Line icon={Clock3} title="Last run" detail={never ? 'Never' : index ? '09:30 UTC' : '09:35 UTC'} />
        <Line
          icon={failed ? AlertTriangle : Activity}
          title="Last result"
          detail={
            never
              ? 'Awaiting the first check'
              : failed
                ? 'Check failed · No result'
                : quiet
                  ? 'Quiet · Nothing new'
                  : 'Fired · New matches'
          }
        />
        <Line
          icon={Radio}
          title="Last firing"
          detail={never ? 'None' : index ? '08:00 UTC' : quiet || failed ? '08:50 UTC' : '09:35 UTC'}
        />
      </div>
      {failed && <Message warn>An admin can inspect this failure on desktop.</Message>}
      {refreshed && <Message icon={Check}>Status updated at 09:41 UTC. No run was started.</Message>}
      <div className="mw-pair">
        <button className="ma-secondary" onClick={() => setRefreshed(true)}>
          <RefreshCcw />
          Refresh status
        </button>
        <button
          className="ma-secondary"
          onClick={() => {
            update({ filter: 'Watchers', watcherFilter: 'check-' + review.watcher + '-1' })
            open('app-activity')
          }}
        >
          Related activity
        </button>
      </div>
      <div className="mw-surface">
        <h3>Run on desktop</h3>
        <p>
          {admin
            ? 'A run can notify others or propose a change. Review the effects on desktop.'
            : 'Only a workspace admin can start a run on desktop. This phone can read results.'}
        </p>
        {admin &&
          (guidance ? (
            <Message icon={Monitor}>
              On desktop, open {space} → Watchers → {index ? 'Index freshness' : 'Source changes'} → Run now.
            </Message>
          ) : (
            <button className="ma-link" onClick={() => show('Desktop guidance')}>
              <Monitor />
              Desktop directions
            </button>
          ))}
      </div>
    </>
  )
}
function Incidents(view: View) {
  const { state, open, update, review, incident, show } = view
  if (state === 'Access lost' || !incident) return <Unavailable {...view} />
  if (state === 'None' || review.caseAccess === 'None')
    return (
      <Outcome
        icon={BookOpen}
        title="No incident briefs"
        action="Back to Activity"
        next={() => open('app-activity')}
      >
        No cases are available under your War Room access.
      </Outcome>
    )
  if (state === 'Fingerprint mismatch' || review.caseAccess === 'Fingerprint mismatch')
    return (
      <Outcome
        title="Snapshot mismatch"
        action="Check access again"
        next={() => {
          update({ caseAccess: undefined })
          show('Frozen')
        }}
      >
        This fingerprint differs from the selected snapshot. Evidence is hidden until it matches.
      </Outcome>
    )
  const limited = state === 'Limited excerpts' || review.caseAccess === 'Limited excerpts',
    newer = state === 'Newer snapshot'
  const snapshot = review.snapshot
  const other = snapshot === '04' ? '05' : '04'
  return (
    <>
      <Heading label="Incident briefs · War Room" title="Checkout latency">
        INC-248 · SEV 2 · Read only
      </Heading>
      <div className="ma-card">
        <Line
          icon={LockKeyhole}
          title={'Frozen snapshot #' + snapshot}
          detail={'Fingerprint DEMO-248-' + snapshot}
        />
        <Line
          icon={ShieldCheck}
          title="Case access checked"
          detail={limited ? 'Brief only · Excerpts withheld' : 'Brief and selected excerpts'}
        />
      </div>
      {limited ? (
        <Message warn>You can read the brief. Evidence access is limited.</Message>
      ) : (
        <>
          <div className="mw-surface">
            <h3>Checkout timed out</h3>
            <p>
              The payments pool reached 40 of 40 connections. The gateway later reported a 504. The cause is
              still open.
            </p>
            <small>14:32 UTC · Frozen evidence</small>
          </div>
          <Row
            icon={Network}
            title="Trace 8fa21d"
            detail="Check access to both events"
            run={() => open('app-trace')}
          />
        </>
      )}
      {newer && snapshot === '04' && (
        <Message>Snapshot #05 is available. This brief stays on #04 until you switch.</Message>
      )}
      {snapshot === '04' && !newer ? (
        <button className="ma-secondary" onClick={() => show('Newer snapshot')}>
          Check for newer snapshot
        </button>
      ) : (
        <button
          className="ma-secondary"
          onClick={() => {
            update({ snapshot: other })
            show('Frozen')
          }}
        >
          Switch to snapshot #{other}
        </button>
      )}
      <button className="ma-link" onClick={() => open('app-activity')}>
        Back to Activity
      </button>
    </>
  )
}
function Trace(view: View) {
  const { open, incident, review } = view
  if (!incident || review.caseAccess) return <Unavailable {...view} />
  const state = review.traceAccess ?? view.state
  const back = () => open('app-incidents')
  const changed = state === 'Revision changed'
  if (changed || state === 'No matches')
    return (
      <Outcome
        icon={Network}
        title={changed ? 'Evidence revision changed' : 'No visible events'}
        action="Return to brief"
        next={back}
      >
        {changed
          ? 'The current corpus no longer matches this selection. Reopen the frozen snapshot to check its evidence.'
          : 'No matching events were found in the visible records for this snapshot.'}
      </Outcome>
    )
  const time = state === 'Time only',
    uncertain = state === 'Uncertain clock',
    hidden = state === 'Redacted',
    gap = state === 'Gap'
  return (
    <>
      <Heading
        label={'Evidence · Snapshot #' + review.snapshot}
        title={time ? 'Nearby events' : 'Trace 8fa21d'}
      >
        Corpus {review.snapshot === '04' ? 'R17' : 'R18'} · Original UTC times
      </Heading>
      <Message icon={Network} warn={time || uncertain || gap || hidden}>
        {time
          ? 'Timing only. These events have no confirmed shared trace.'
          : uncertain
            ? 'Clock offsets are uncertain. The order cannot be verified.'
            : gap
              ? 'A page is missing. The sequence is incomplete.'
              : hidden
                ? 'One event is outside your evidence access.'
                : 'The same trace links both events. They are 377 ms apart. The order does not establish a cause.'}
      </Message>
      <ol className="mx-trace">
        <li>
          <small>14:32:02.104 UTC · E17</small>
          <h3>Payments service</h3>
          <p>Connection pool at 40 of 40.</p>
        </li>
        {hidden ? (
          <li>Event withheld</li>
        ) : (
          <li>
            <small>14:32:02.481 UTC · E18</small>
            <h3>API gateway</h3>
            <p>Checkout returned a 504 timeout.</p>
          </li>
        )}
      </ol>
      <small>Only permitted excerpts are shown. Raw records stay on the host.</small>
      <button className="ma-secondary" onClick={back}>
        Return to brief
      </button>
    </>
  )
}

const serverVersion = '0.1.3'
function Status({ state, open, show, present, origin, review, incident, save, session }: View) {
  const down = state === 'Unreachable',
    incompatible = state === 'Incompatible'
  if (down || incompatible)
    return (
      <Outcome
        icon={down ? WifiOff : ShieldCheck}
        title={down ? 'Server unreachable' : 'Server incompatible'}
        action={down ? 'Retry' : 'Verify server'}
        next={() => {
          if (down) show('Healthy')
          else {
            save(reviewSession(session, 'app-status', 'Server incompatible'))
            open('app-verify', 'Server incompatible')
          }
        }}
      >
        {down
          ? 'The public check failed at 09:41 UTC. Readiness is unknown.'
          : 'The server does not report cd.v1. Workspace status is hidden until it is verified.'}
      </Outcome>
    )
  const degraded = state === 'Degraded',
    indexing = state === 'Indexing',
    partial = state === 'Partial import',
    gap = state === 'Coverage gap'
  return (
    <>
      <Heading label="Operations" title="Server status">
        <Origin value={origin} />
      </Heading>
      <div className="mw-surface">
        <div className="mw-section">
          <h3>
            {brand} {serverVersion}
          </h3>
          <span className="ma-badge">cd.v1</span>
        </div>
        <span className="mx-count">
          <CircleCheck />
          Reachable · Checked 09:41 UTC
        </span>
      </div>
      {degraded && <Message warn>Answer generation is unavailable. Keyword search still works.</Message>}
      <section className="mx-group">
        <h3>Workspace readiness</h3>
        <div className="ma-card">
          <Line
            icon={BrainCircuit}
            title="Model provider"
            detail={degraded ? 'Unavailable · Retrieval only' : 'Ready for cited answers'}
          />
          <Line
            icon={Database}
            title="Sources"
            detail={indexing ? 'Confluence indexing · GitHub ready' : 'Confluence and GitHub ready'}
          />
          <Line
            icon={Layers3}
            title="Import"
            detail={
              partial
                ? 'Partial · 2 items skipped'
                : indexing
                  ? 'Indexing · 14 of 20 items'
                  : 'Complete · Indexed 09:38 UTC'
            }
          />
          <Line
            icon={Gauge}
            title={'Coverage · ' + (review.snapshot === '04' ? 'R17' : 'R18')}
            detail={gap ? 'One interval missing · Assessment incomplete' : 'Both event streams assessed'}
          />
        </div>
      </section>
      <button className="ma-secondary" onClick={() => open('app-sources')}>
        Source status
        <ChevronRight />
      </button>
      <div className="mw-pair">
        <button className="ma-secondary" onClick={() => open('app-watchers')}>
          <Radio />
          Watchers
        </button>
        {incident && !review.caseAccess && (
          <button className="ma-secondary" onClick={() => open('app-trace', gap ? 'Gap' : 'Shared trace')}>
            <Network />
            Trace evidence
          </button>
        )}
      </div>
      <button className="ma-secondary" onClick={() => present({ kind: 'desktop' })} aria-haspopup="dialog">
        <Monitor />
        Desktop directions
      </button>
      <button className="ma-link" onClick={() => show('Healthy')}>
        <RefreshCcw />
        Check again
      </button>
    </>
  )
}

function More({ state, open }: View) {
  const local = state === 'Local settings only',
    restricted = state === 'Restricted'
  function link(icon: LucideIcon, title: string, page: AppPage): Link {
    return { icon, title, run: () => open(page) }
  }
  return (
    <>
      <Heading label="Workspace and device" title="More" />
      {(local || restricted) && (
        <Message icon={LockKeyhole}>
          {local
            ? 'Only local settings are available. Check the connection to see more.'
            : 'This device can view status. Other workspace tools require additional access.'}
        </Message>
      )}
      {!local && (
        <>
          <Group
            title="Workspace"
            items={[
              ...(restricted
                ? []
                : [
                    link(BrainCircuit, 'Memory', 'app-memory'),
                    link(Database, 'Sources', 'app-sources'),
                    link(Workflow, 'Skills', 'app-skills'),
                    link(RefreshCcw, 'Sync status', 'app-sync'),
                  ]),
              link(Users, 'Workspace access', 'app-access'),
              link(Layers3, 'Switch workspace', 'app-spaces'),
            ]}
          />
          <Group
            title="Connection"
            items={[
              link(Server, 'Servers and accounts', 'app-accounts'),
              link(Smartphone, 'Devices', 'app-devices'),
              link(Gauge, 'Server status', 'app-status'),
            ]}
          />
        </>
      )}
      <Group
        title="This phone"
        items={[
          ...(local || restricted ? [] : [link(Bell, 'Notifications', 'app-notify')]),
          link(Settings2, 'App settings', 'app-settings'),
        ]}
      />
      {local ? (
        <button className="ma-secondary" onClick={() => open('app-more')}>
          Check connection
        </button>
      ) : (
        <button className="ma-link" onClick={() => open('app-sign-out')}>
          Sign out
        </button>
      )}
    </>
  )
}

type ToggleProps = { label: string; hint: string; on: boolean; disabled?: boolean; change: () => void }
function Toggle({ label, hint, on, disabled, change }: ToggleProps) {
  return (
    <button
      className="mx-toggle"
      role="switch"
      aria-label={label}
      aria-checked={on}
      disabled={disabled}
      onClick={change}
    >
      <span>
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <span className="mx-switch" aria-hidden="true">
        {on ? 'On' : 'Off'}
      </span>
    </button>
  )
}
function lock(view: View, fromNotification = false) {
  const { session, save } = view
  // A generic alert retains only a private routing reference in memory.
  save({
    ...session,
    locked: 'Locked',
    notification: fromNotification ? selection(session) : undefined,
    workspace: { ...session.workspace, pending: undefined },
  })
}
export function LockScreen({ session, save, open, current }: ActivityProps) {
  const cancelled = session.locked === 'Cancelled unlock'
  function unlock() {
    const valid = !!current?.space && !!current.roles[current.space] && !session.blocked && !session.browser
    const target = session.notification
    const matching = valid && (!target || target === selection(session))
    save({ ...session, locked: undefined, notification: undefined })
    if (!matching) open('app-activity', 'Withdrawn link')
    else if (target) open('app-activity')
    else open('app-settings')
  }
  return (
    <div className="ma-outcome">
      <div className="ma-stamp">
        <LockKeyhole />
      </div>
      <h2>{cancelled ? 'Still locked' : 'App locked'}</h2>
      {session.notification && <Message icon={Bell}>New activity. Unlock to view.</Message>}
      <p>
        {cancelled
          ? 'Unlock cancelled. Your information is hidden.'
          : 'Use a simulated device check to return. Access is checked again after unlock.'}
      </p>
      <button className="ma-primary" onClick={unlock}>
        <Fingerprint />
        Unlock this phone
      </button>
      {!cancelled && (
        <button className="ma-link" onClick={() => save({ ...session, locked: 'Cancelled unlock' })}>
          Cancel unlock
        </button>
      )}
    </div>
  )
}
function Notifications(view: View) {
  const { review, update, state, show, space, open } = view
  const saving = state === 'Saving',
    failed = state === 'Failed',
    denied = state === 'OS denied',
    limited = state === 'Policy limited'
  const blocked = limited || denied
  const on = review.notify && !blocked
  function complete() {
    update({ notify: !on })
    show(on ? 'Off' : 'Permitted')
  }
  return (
    <>
      <Heading label="This phone" title="Notifications">
        {space} · Only on this server
      </Heading>
      <Toggle
        label="Generic alerts"
        hint={on ? 'Activity alerts and foreground inbox' : 'Check Activity while using the app'}
        on={on}
        disabled={blocked || saving}
        change={() => show('Saving')}
      />
      {denied && (
        <Message warn>Notifications are disabled in device settings. You can still open Activity.</Message>
      )}
      {limited && <Message warn>Workspace policy allows the foreground inbox only.</Message>}
      {failed && <Message warn>Preference was not saved. Your last confirmed choice still applies.</Message>}
      {state === 'Restored' && <Message icon={Check}>Your confirmed preference has been restored.</Message>}
      {saving && (
        <>
          <Message icon={Clock3}>
            Saving preference. The previous choice stays active until confirmation.
          </Message>
          <button className="ma-primary" onClick={complete}>
            Finish saving
          </button>
          <button className="ma-link" onClick={() => show(on ? 'Permitted' : 'Off')}>
            Cancel
          </button>
        </>
      )}
      {failed && (
        <button className="ma-secondary" onClick={() => show('Saving')}>
          Try again
        </button>
      )}
      <div className="mw-surface">
        <span className="ma-kicker">
          <Bell />
          Lock screen preview
        </span>
        <h3>{brand}</h3>
        <p>New activity. Unlock to view.</p>
        <small>No titles, names, counts or decisions on the lock screen.</small>
      </div>
      {on && !saving && (
        <button className="ma-primary" onClick={() => lock(view, true)}>
          Preview locked alert
        </button>
      )}
      {!saving && (
        <button className="ma-link" onClick={() => open('app-activity')}>
          Open Activity
          <ArrowRight />
        </button>
      )}
    </>
  )
}

const appearances = [
  ['System', 'Follow system', Monitor],
  ['Light', 'Light', Sun],
  ['Dark', 'Dark', Moon],
] as const
function Settings(view: View) {
  const { session, save, open, show } = view
  const { settings } = session
  function set(change: Partial<Session['settings']>) {
    save({ ...session, settings: { ...settings, ...change } })
  }
  return (
    <>
      <Heading label="This phone" title="App settings" />
      <section className="mx-group">
        <h3>
          <Palette />
          Appearance
        </h3>
        <div className="mx-choices" role="group" aria-label="Theme">
          {appearances.map(([value, label, Icon]) => (
            <button
              className="ma-secondary"
              key={value}
              aria-pressed={settings.theme === value}
              onClick={() => {
                set({ theme: value })
                show(value)
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        <Toggle
          label="Larger text"
          hint="Preview text at 125% across the phone."
          on={settings.enlarged}
          change={() => {
            set({ enlarged: !settings.enlarged })
            show(settings.enlarged ? settings.theme : 'Enlarged')
          }}
        />
        <div className="mw-surface">
          <small>Text preview</small>
          <h3>Review your workspace</h3>
          <p>Open a source to check a citation.</p>
        </div>
      </section>
      <section className="mx-group">
        <h3>Privacy</h3>
        <Toggle
          label="App lock"
          on={settings.lock}
          hint={
            settings.required
              ? 'Required by server policy'
              : 'Require a device check on return. Decisions always need a check.'
          }
          disabled={settings.required}
          change={() => set({ lock: !settings.lock })}
        />
        <button className="ma-secondary" onClick={() => lock(view)}>
          <LockKeyhole />
          Lock now
        </button>
      </section>
      <Group
        title="Storage and accounts"
        items={[
          { icon: HardDrive, title: 'Offline cache', run: () => open('app-cache') },
          { icon: Server, title: 'Servers and accounts', run: () => open('app-accounts') },
          { icon: Smartphone, title: 'Devices', run: () => open('app-devices') },
        ]}
      />
      <button className="ma-link" aria-haspopup="dialog" onClick={() => show('About')}>
        <Info />
        About
      </button>
    </>
  )
}
function Cache(view: View) {
  const { review, update, space, origin, present, show, open } = view
  const { cache, minutes } = review
  const eligible = cache !== 'prohibited'
  const available = cache === 'available',
    on = available || cache === 'empty'
  const reasons = {
    prohibited: 'Server policy prevents offline copies for this workspace.',
    empty: 'No eligible summaries yet. Check again while connected.',
    expired: 'The time limit passed. The local copy was removed.',
    invalidated: 'Access changed. The previous copy was removed.',
    cleared: 'Cache cleared for this workspace. Offline summaries are off.',
    off: 'Off by default. Choose whether to keep approved summaries on this phone.',
    available: 'Only approved summaries are available after unlock.',
  }
  return (
    <>
      <Heading label="This phone" title="Offline cache">
        {space} · <Origin value={origin} />
      </Heading>
      <Toggle
        label="Keep summaries"
        on={on}
        disabled={!eligible}
        hint="Only for this workspace and account"
        change={() => {
          if (on) present({ kind: 'clear' })
          else {
            update({ cache: 'available' })
            show('Available until')
          }
        }}
      />
      <Message icon={available ? CircleCheck : Info} warn={cache === 'invalidated' || cache === 'expired'}>
        {reasons[cache]}
      </Message>
      {eligible && (
        <label>
          Offline time limit
          <select
            value={minutes}
            onChange={(event) => update({ minutes: event.target.value === '30' ? 30 : 60 })}
          >
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
          </select>
        </label>
      )}
      {available && (
        <div className="ma-card">
          <Line icon={RefreshCcw} title="Last update" detail="09:38 UTC" />
          <Line icon={Clock3} title="Available until" detail={cacheDeadline(minutes)} />
        </div>
      )}
      <small>
        No request details, evidence, logs or private notes. A lost phone can retain a copy until the limit
        expires.
      </small>
      {cache === 'empty' && (
        <button
          className="ma-secondary"
          onClick={() => {
            update({ cache: 'available' })
            show('Available until')
          }}
        >
          Refresh summaries
        </button>
      )}
      {on && (
        <button className="ma-secondary" aria-haspopup="dialog" onClick={() => present({ kind: 'clear' })}>
          <Trash2 />
          Clear cache
        </button>
      )}
      <button className="ma-link" onClick={() => open('app-settings')}>
        App settings
      </button>
    </>
  )
}

export function ActivityScreens(props: ActivityProps) {
  const view = context(props)
  const { state, page, open } = view
  if (state === 'Loading')
    return (
      <Outcome icon={Clock3} title="Checking access" action="Show result" next={() => open(page)}>
        Checking this account and workspace before showing details.
      </Outcome>
    )
  if (state === 'Offline')
    return (
      <>
        <Heading label="Connection" title="Offline">
          Reconnect to check access. No actions are queued.
        </Heading>
        {page === 'app-request' ? (
          <>
            <Message icon={WifiOff} warn>
              Decisions require a fresh online check. Request details are hidden.
            </Message>
            <div className="mw-pair">
              <button className="ma-secondary" disabled>
                Deny
              </button>
              <button className="ma-primary" disabled>
                Allow once
              </button>
            </div>
          </>
        ) : (
          <Message icon={CloudOff}>No approved summary is available here.</Message>
        )}
        <button className="ma-secondary" onClick={() => open(page)}>
          Retry
        </button>
      </>
    )
  switch (page) {
    case 'app-activity':
      return <Inbox {...view} />
    case 'app-request':
      return <Request {...view} />
    case 'app-watchers':
      return <Watchers {...view} />
    case 'app-watcher':
      return <Watcher {...view} />
    case 'app-incidents':
      return <Incidents {...view} />
    case 'app-trace':
      return <Trace {...view} />
    case 'app-more':
      return <More {...view} />
    case 'app-status':
      return <Status {...view} />
    case 'app-notify':
      return <Notifications {...view} />
    case 'app-settings':
      return <Settings {...view} />
    case 'app-cache':
      return <Cache {...view} />
  }
}
export function ActivityDetail({
  detail,
  close,
  ...props
}: ActivityProps & { detail: ActivitySheet; close: () => void }) {
  const view = context(props)
  const { space, origin, update, show } = view
  if (detail.kind === 'decision') return <DecisionCheck item={detail} view={view} close={close} />
  if (detail.kind === 'clear')
    return (
      <div className="ma-stack">
        <h3 id="mp-caption">Clear offline cache?</h3>
        <p>
          Remove approved summaries for {space} on <Origin value={origin} /> and turn off offline reading.
          Private notes and server data stay in place.
        </p>
        <button
          className="ma-primary"
          onClick={() => {
            update({ cache: 'cleared' })
            show('Cleared')
          }}
        >
          <Trash2 />
          Clear summaries
        </button>
        <button className="ma-secondary" onClick={close}>
          Cancel
        </button>
      </div>
    )
  if (detail.kind === 'about')
    return (
      <div className="ma-stack">
        <h3 id="mp-caption">About</h3>
        <div className="ma-card">
          <Line icon={Smartphone} title={brand + ' for mobile'} detail="Design preview · 0.1 demo" />
          <Line icon={Server} title={origin} detail={'Server ' + serverVersion + ' · cd.v1'} />
        </div>
        <p>Sample data only. Reloading the gallery resets this phone.</p>
        <button className="ma-secondary" onClick={close}>
          Done
        </button>
      </div>
    )
  return (
    <div className="ma-stack">
      <h3 id="mp-caption">Continue on desktop</h3>
      <p>
        Open <Origin value={origin} /> in your desktop client and select {space}. Check the workspace before
        making changes.
      </p>
      <div className="ma-card">
        <Line icon={BrainCircuit} title="Models" detail="Review provider settings on the host." />
        <Line
          icon={Database}
          title="Sources and import"
          detail="Check connector access, indexing and skipped items."
        />
        <Line icon={Gauge} title="Quality" detail="Inspect coverage for this revision." />
      </div>
      <button className="ma-secondary" onClick={close}>
        Done
      </button>
    </div>
  )
}
