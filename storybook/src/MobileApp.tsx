import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import {
  Activity,
  ArrowLeft,
  BatteryFull,
  ChevronLeft,
  ChevronsUpDown,
  Ellipsis,
  House,
  Layers3,
  MessageCircle,
  Monitor,
  RotateCcw,
  Search,
  Signal,
  SlidersHorizontal,
  Wifi,
  X,
} from 'lucide-react'
import tokens from '../design/tokens.json'
import { brand } from './brand'
import type { ScreenProps } from './model'
import { stories } from './stories'
import { Mark, Modal } from './ui'
import { PhoneSheet } from './Mobile'
import { Connect, DeviceDetail, Origin, Outcome } from './MobileAppConnect'
import { Workspace, WorkspaceDetail, SavedSummary } from './MobileAppWorkspace'
import { ActivityScreens, ActivityDetail, LockScreen, handsetStyle } from './MobileAppActivity'
import {
  asRole,
  hasCase,
  hasSummary,
  isActivityPage,
  reviewFor,
  type ActivitySheet,
  type DecisionGrant,
  emptyWorkspace,
  isEntry,
  isPermittedAdmin,
  isSearch,
  isWorkspace,
  owningTab,
  selection,
  work,
  type Session,
  type WorkspaceSheet,
  reviewSession,
  sampleSession,
  studies,
  updateAccount,
  useAppSession,
  type AppPage,
  type Variant,
  type Role,
} from './mobileAppData'
import './styles/mobile-app.css'

// Share the studio scale without importing production styles into the gallery.
// Relative type follows the gallery root's body size and browser text scaling.
const style = Object.fromEntries([
  ...tokens.space.map((n, i) => ['--studio-space-' + (i + 1), n + 'px']),
  ...Object.entries(tokens.radius).map(([name, n]) => ['--studio-radius-' + name, n + 'px']),
  ...Object.entries(tokens.type).map(([name, t]) => [
    '--studio-type-' + name,
    t.weight + ' ' + t.size / tokens.type.body.size + 'rem/' + t.lineHeight + ' var(--' + t.family + ')',
  ]),
  ['--studio-target-touch', tokens.target.touch + 'px'],
  ['--studio-focus-width', tokens.focus.width + 'px'],
  ['--studio-focus-offset', tokens.focus.offset + 'px'],
  ['--studio-motion', tokens.motion.duration + 'ms'],
  ['--studio-on-primary', tokens.base.dark['on-primary']],
]) as CSSProperties

const tabs = [
  ['Home', House],
  ['Search', Search],
  ['Ask', MessageCircle],
  ['Activity', Activity],
  ['More', Ellipsis],
] as const
type Tray = { target: 'app-more' | 'app-activity'; from: AppPage; previous: Variant }

function keepSheetFocus(e: KeyboardEvent) {
  if (e.key !== 'Tab') return
  const buttons = e.currentTarget.querySelectorAll<HTMLElement>(
    'button:enabled,input:enabled,textarea:enabled,select:enabled',
  )
  const first = buttons[0],
    last = buttons[buttons.length - 1]
  if (document.activeElement === (e.shiftKey ? first : last)) {
    e.preventDefault()
    ;(e.shiftKey ? last : first)?.focus()
  }
}

export function MobileApp({ page: route, go }: ScreenProps) {
  const page = route as AppPage
  const [session, write] = useAppSession()
  const [detail, setDetail] = useState<WorkspaceSheet>()
  const [activitySheet, setActivitySheet] = useState<ActivitySheet>()
  const [tray, setTray] = useState<Tray>()
  const restoreTab = useRef<Tray | undefined>(undefined)
  const opener = useRef<HTMLElement | null>(null)
  const stacks = useRef(new Map<string, { page: AppPage; state: Variant }>())
  const offsets = useRef(new Map<AppPage, number>())
  const resume = useRef(false)
  function clearNavigation() {
    stacks.current.clear()
    offsets.current.clear()
    resume.current = false
  }
  function save(next: Session) {
    if (selection(session) !== selection(next) || next.blocked) {
      clearNavigation()
      setDetail(undefined)
      setActivitySheet(undefined)
      setTray(undefined)
      setPanel(undefined)
      const sameAccount = session.active === next.active && !next.blocked && !next.browser
      write({ ...next, workspace: emptyWorkspace(), privateText: sameAccount ? next.privateText : '' })
    } else {
      if (next.locked) {
        clearNavigation()
        setTray(undefined)
        setActivitySheet(undefined)
        setPanel(undefined)
        setDetail(undefined)
      }
      write(next)
    }
  }
  const [step, setStep] = useState<{ page: AppPage; state: Variant }>()
  const [panel, setPanel] = useState<'review' | 'desktop'>()
  const nav = useRef<HTMLElement>(null)
  const content = useRef<HTMLElement>(null)
  const study = studies[page]
  const state =
    session.blocked ??
    session.locked ??
    (step?.page === page
      ? step.state
      : session.browser && page === 'app-browser'
        ? 'Active'
        : study.states[0])
  const browser = session.browser
  const workspacePage = isWorkspace(page)
  const activityPage = isActivityPage(page)
  const protectedPage = workspacePage || activityPage
  const current = session.accounts.find((item) => item.origin === session.active)
  const space = current?.space
  const role = space && current.roles[space]
  const disconnected = protectedPage && ['Offline', 'Cached', 'Cached summary', 'Lease ended'].includes(state)
  const signed =
    !disconnected &&
    !session.locked &&
    state !== 'Incompatible' &&
    !isEntry(page) &&
    !browser &&
    !!space &&
    !!role &&
    !session.blocked &&
    (!session.remove || session.remove === session.active) &&
    !['Offline', 'Loading', 'Acknowledged', 'Lost reply', 'Other accounts remain'].includes(state)
  const atHome = page === 'app-home'
  const trayOpen = tray?.target === page && signed
  const savedTab = trayOpen && owningTab(tray.from) !== owningTab(page) && stacks.current.get(owningTab(page))
  const activityDetail =
    signed &&
    activityPage &&
    (page === 'app-settings' && state === 'About' ? ({ kind: 'about' } as const) : activitySheet)
  const deviceOpen =
    page === 'app-devices' &&
    current?.otherDevice === 'active' &&
    (state === 'Other device detail' || state === 'Lost')
  const inScope = browser ? isSearch(page) : !!role && !!space
  const workspaceDetail =
    workspacePage && inScope && !session.blocked && !disconnected && !session.locked && detail
  const sheetOpen = trayOpen || deviceOpen || !!workspaceDetail || !!activityDetail
  const surface = deviceOpen
    ? 'This phone'
    : activityDetail && activityDetail.kind === 'about'
      ? session.settings.theme
      : state

  // A summary disappears at its lease boundary even on a stationary screen.
  // Re-evaluate counts when the synthetic five-minute decision window ends.
  const scope = reviewFor(session)
  const cacheUntil = scope.cacheUntil
  const [, tick] = useState(0)
  useEffect(() => {
    const now = Date.now()
    const alarms = [session.decisionDeadline, cacheUntil].flatMap((end) =>
      end && end > now ? [setTimeout(() => tick((t) => t + 1), end - now)] : [],
    )
    return () => alarms.forEach((timer) => clearTimeout(timer))
  }, [session.decisionDeadline, cacheUntil])

  useEffect(() => {
    setPanel(undefined)
    setDetail(undefined)
    setActivitySheet(undefined)
    setTray((previous) => (previous?.target === page ? previous : undefined))
    if (page !== 'app-ask' && session.workspace.pending)
      save({ ...session, workspace: { ...session.workspace, pending: undefined } })
    if (page !== 'app-sign-out' && session.remove) save({ ...session, remove: undefined })
    setStep((prev) => (prev?.page === page ? prev : undefined))
  }, [page])
  useEffect(() => {
    // Wait for the destination hash before restoring focus to the invoking tab.
    if (restoreTab.current && restoreTab.current.from !== page) return
    if (content.current) {
      content.current.scrollTop = resume.current ? (offsets.current.get(page) ?? 0) : 0
      resume.current = false
      if (restoreTab.current) {
        nav.current
          ?.querySelector<HTMLButtonElement>('[data-tab="' + owningTab(restoreTab.current.target) + '"]')
          ?.focus()
        restoreTab.current = undefined
      } else if (!sheetOpen && !document.activeElement?.closest('.ma-review-controls'))
        content.current.focus({ preventScroll: true })
    }
  }, [page, surface, space, session.active, browser, trayOpen])

  function open(next: AppPage, variant: Variant = studies[next].states[0]) {
    setPanel(undefined)
    setDetail(undefined)
    setActivitySheet(undefined)
    setTray(undefined)
    if (next === 'app-ask' && !browser && session.workspace.compare) {
      // A comparison is never evidence for Ask. A single, fresh selection is required.
      save({
        ...session,
        workspace: {
          ...session.workspace,
          compare: undefined,
          results: undefined,
          passage: undefined,
          query: '',
          evidence: undefined,
          prompt: undefined,
        },
      })
      clearNavigation()
      open('app-spaces')
      return
    }
    resume.current =
      (page === 'app-passage' && next === 'app-results') ||
      (page === 'app-source' && next === 'app-sources') ||
      (page === 'app-note' && next === 'app-memory') ||
      (page === 'app-watcher' && next === 'app-watchers') ||
      (activityPage && next === 'app-activity' && page !== 'app-activity') ||
      (activityPage && next === 'app-more' && page !== 'app-more')
    setStep({ page: next, state: variant })
    if (page !== next) go(next)
  }
  const show = (next: Variant) => open(page, next)
  function tab(label: string) {
    const parent = owningTab(page)
    if (protectedPage && !browser && parent !== label && state !== 'In progress')
      stacks.current.set(parent, { page, state })
    const last = label !== parent && stacks.current.get(label)
    // The two list tabs retain the companion's dismissible sheet affordance.
    // Their actual route is also directly reviewable full-height.
    if (label === 'More' || label === 'Activity') {
      const target = label === 'More' ? 'app-more' : 'app-activity'
      open(target)
      setTray({ target, from: page, previous: state })
    } else if (last) {
      open(last.page, last.state)
      resume.current = true
    } else if (label === 'Search') open('app-search', 'Blank')
    else if (label === 'Ask') open('app-ask', 'Blank')
    else open('app-home')
  }
  function present(value: ActivitySheet) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setActivitySheet(value)
  }
  function sheet(value: WorkspaceSheet) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setDetail(value)
  }
  function cancel() {
    save({ ...session, browser: false, adding: false, invitation: undefined, remove: undefined })
    if (page === 'app-browser') open('app-welcome', session.accounts.length ? 'Returning' : 'First launch')
    else if (isEntry(page) && !session.adding) open('app-welcome', 'Cancelled setup')
    else if (page === 'app-accounts') {
      if (current) open(space ? 'app-home' : 'app-spaces')
      else open('app-welcome')
    } else open('app-accounts')
  }
  function back() {
    if (page === 'app-passage' && session.workspace.fromHome) open('app-home')
    else if (page === 'app-passage')
      open('app-results', browser ? 'Browser' : session.workspace.compare ? 'Two lists' : 'Hits')
    else if (page === 'app-results')
      open(
        'app-search',
        browser
          ? 'Browser'
          : session.workspace.compare
            ? 'Compare'
            : session.workspace.filter
              ? 'Filtered'
              : 'Single',
      )
    else if (page === 'app-search' && browser) open('app-browser', 'Active')
    else if (page === 'app-note') open('app-memory')
    else if (page === 'app-source') open('app-sources')
    else if (page === 'app-history') open('app-ask', session.workspace.turns.length ? 'Cited' : 'Blank')
    else if (page === 'app-trace') open('app-incidents')
    else if (page === 'app-watcher') open('app-watchers')
    else if (page === 'app-cache') open('app-settings')
    else if (page === 'app-activity' || page === 'app-more') open('app-home')
    else if (activityPage) open(owningTab(page) === 'Activity' ? 'app-activity' : 'app-more')
    else if (workspacePage) open('app-home')
    else if (page === 'app-verify') {
      save({ ...session, invitation: undefined })
      open('app-add-server', 'Manual')
    } else if (page === 'app-sign-in') {
      const previous = session.invitation
      save({ ...session, invitation: previous && { ...previous, verified: false } })
      open('app-verify')
    } else if (page === 'app-access' && current) open('app-spaces')
    else cancel()
  }
  function review(variant: Variant) {
    clearNavigation()
    if (
      browser &&
      isSearch(page) &&
      ['Session expired', 'Device revoked', 'Server incompatible', 'Permission denied'].includes(variant)
    ) {
      save({ ...session, browser: false })
      open('app-browser', 'Expired')
      return
    }
    const next = reviewSession(session, page, variant)
    save(next)
    if (next.blocked === 'Session expired') open('app-sign-in', next.blocked)
    else if (next.blocked === 'Device revoked') open('app-accounts', next.blocked)
    else if (next.blocked === 'Server incompatible') open('app-verify', next.blocked)
    else show(variant)
  }
  function reset() {
    clearNavigation()
    save(sampleSession())
    open(page)
  }
  function leave() {
    setPanel(undefined)
    go('catalog')
  }
  function dismissSheet() {
    if (trayOpen) {
      restoreTab.current = tray
      open(tray.from, tray.previous)
      resume.current = true
    } else if (activityDetail && activityDetail.kind === 'about') {
      show(session.settings.theme)
      requestAnimationFrame(() =>
        content.current?.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.focus(),
      )
    } else if (workspaceDetail || activityDetail) {
      setActivitySheet(undefined)
      setDetail(undefined)
      requestAnimationFrame(() => opener.current?.focus())
    } else if (deviceOpen) {
      show('This phone')
      requestAnimationFrame(() =>
        content.current?.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')?.focus(),
      )
    }
  }
  const baseProps = { page, state, session, current, save, open, show, cancel }
  const workspaceProps = {
    ...baseProps,
    space: browser ? session.workspace.index : (space ?? ('Engineering' as const)),
    origin: browser ? work : (current?.origin ?? work),
    sheet,
  }
  const activityProps = { ...workspaceProps, present }
  const reviewingMemory = page === 'app-note' || page === 'app-memory'
  const reviewer = (
    <div className="ma-review-controls">
      <label>
        Screen
        <select value={page} onChange={(e) => open(e.target.value as AppPage)}>
          {Object.keys(studies).map((key) => (
            <option value={key} key={key}>
              {stories[key as AppPage].name}
            </option>
          ))}
        </select>
      </label>
      <p>{stories[page].tryIt}</p>
      <div className="ma-review-fields">
        <label>
          Review state
          <select
            value={state}
            disabled={!!session.blocked || !!session.locked}
            onChange={(e) => review(e.target.value as Variant)}
          >
            {!(study.states as readonly string[]).includes(state) && <option>{state}</option>}
            {study.states.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Role
          <select
            value={session.locked ? 'Member' : (role ?? 'Member')}
            disabled={
              browser ||
              !current ||
              isEntry(page) ||
              !!session.blocked ||
              !!session.locked ||
              disconnected ||
              state === 'Loading' ||
              space === 'Personal' ||
              !role
            }
            onChange={(e) => {
              clearNavigation()
              const role = e.target.value as Role
              // The Admin review fixture supplies a distinct, removable grant.
              const next = asRole(session, role)
              save({
                ...next,
                workspace: {
                  ...next.workspace,
                  grant: reviewingMemory && role === 'Admin' && state !== 'Publish blocked',
                  pending: undefined,
                  results: undefined,
                  turns: [],
                  history: undefined,
                  evidence: undefined,
                  prompt: undefined,
                  passage: undefined,
                  opened: undefined,
                },
              })
              if (protectedPage) {
                open(page, state === 'In progress' ? 'Cancel' : state)
                return
              }
              // A role change cannot remove a separate grant or policy restriction.
              open(page, state === 'Restricted grant' || state === 'Policy unavailable' ? state : undefined)
            }}
          >
            <option>Member</option>
            <option>Admin</option>
          </select>
        </label>
      </div>
      {page === 'app-request' && signed && space !== 'Personal' && (
        <label>
          Decision grant
          <select
            aria-label="Decision grant"
            value={session.workspace.decisionGrant ?? 'none'}
            onChange={(e) => {
              const grant = e.target.value as DecisionGrant
              save({
                ...session,
                workspace: {
                  ...session.workspace,
                  decisionGrant: grant,
                  grant: grant === 'shared' && role === 'Admin',
                },
              })
              setPanel(undefined)
            }}
          >
            <option value="none">Read only</option>
            <option value="draft">Private draft</option>
            <option value="shared" disabled={role !== 'Admin'}>
              Reviewed publication
            </option>
          </select>
          <small>Changing role clears this separate right. Reset for a fresh request after a decision.</small>
        </label>
      )}
      {reviewingMemory && signed && space !== 'Personal' && (
        <label>
          Device grant
          <select
            aria-label="Device grant"
            disabled={role !== 'Admin' || state === 'Publish blocked'}
            value={isPermittedAdmin(session) ? 'publish' : 'read'}
            onChange={(e) => {
              save({ ...session, workspace: { ...session.workspace, grant: e.target.value === 'publish' } })
              setPanel(undefined)
            }}
          >
            <option value="read">Read and search</option>
            <option value="publish">Shared publication permitted</option>
          </select>
          <small>Admin loads a permitted grant for this review. Switch to read-only to test the limit.</small>
        </label>
      )}
      <p className="ma-scope">
        {session.locked
          ? 'Phone locked'
          : session.blocked
            ? 'Access blocked'
            : browser
              ? 'Private gateway · ' + work + ' · keyword search only'
              : isEntry(page)
                ? 'This step has no workspace role.'
                : current
                  ? [
                      current.origin,
                      space,
                      isPermittedAdmin(session)
                        ? 'Shared publication permitted'
                        : activityPage && session.workspace.decisionGrant === 'draft'
                          ? 'Private draft decisions permitted'
                          : 'Read-only device grant',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'No active account'}
      </p>
      <div className="ma-methods">
        {'today' in study && (
          <p>
            <b>Today</b>
            {study.today}
          </p>
        )}
        {'proposed' in study && (
          <p>
            <b>Proposed</b>
            {study.proposed}
          </p>
        )}
      </div>
      {page === 'app-incidents' &&
        signed &&
        hasCase(space, current.origin) &&
        scope.snapshot === '04' &&
        !scope.caseAccess &&
        !scope.traceAccess &&
        ['Frozen', 'Newer snapshot'].includes(state) && (
          <button className="ma-secondary" onClick={() => go('alert')}>
            See companion brief #04
          </button>
        )}
      {page === 'app-activity' && signed && state !== 'Withdrawn link' && (
        <button className="ma-secondary" onClick={() => go('inbox')}>
          See companion inbox
        </button>
      )}
      {workspacePage &&
        !browser &&
        !session.blocked &&
        !session.locked &&
        (reviewingMemory || page === 'app-ask') && (
          <button className="ma-secondary" onClick={() => go(reviewingMemory ? 'capture' : 'answer')}>
            {reviewingMemory ? 'See companion media capture' : 'See companion answer'}
          </button>
        )}
      {page === 'app-devices' && signed && current?.otherDevice === 'active' && (
        <button className="ma-secondary" onClick={() => setPanel('desktop')}>
          <Monitor />
          Simulate trusted desktop
        </button>
      )}
      <button className="ma-link" onClick={reset}>
        <RotateCcw />
        Reset this study
      </button>
    </div>
  )
  return (
    <main className="mp-stage ma-stage" style={style}>
      <aside className="mp-review" aria-label="Mobile app reviewer" inert={sheetOpen}>
        <nav>
          <button onClick={leave}>
            <ChevronLeft />
            Storybook
          </button>
          <span>
            {activityPage
              ? 'Batch 3 · Activity and settings'
              : workspacePage
                ? 'Batch 2 · Workspace'
                : 'Batch 1 · Account'}
          </span>
        </nav>
        <div className="mp-review-title">
          <h1>Mobile app</h1>
          <p>Explore {brand} on a phone. All data and actions are simulated.</p>
        </div>
        {reviewer}
      </aside>
      <div className="mp-frame">
        <section
          className="mp-phone"
          aria-label="Mobile app prototype"
          data-appearance={session.settings.theme}
          style={handsetStyle(session)}
        >
          <div className="mp-content" inert={sheetOpen}>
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
              {session.blocked ||
              session.locked ||
              state === 'Incompatible' ||
              page === 'app-welcome' ||
              atHome ||
              disconnected ||
              state === 'Acknowledged' ||
              state === 'Lost reply' ||
              state === 'Other accounts remain' ? (
                <div className="ma-brand">
                  <Mark />
                  {brand}
                </div>
              ) : (
                <button onClick={back} aria-label="Back">
                  <ArrowLeft />
                  Back
                </button>
              )}
              <div>
                <button
                  aria-label="Review settings"
                  aria-haspopup="dialog"
                  onClick={() => setPanel('review')}
                >
                  <SlidersHorizontal />
                </button>
                <button className="mp-exit" aria-label="Stories" onClick={leave}>
                  <Layers3 />
                </button>
              </div>
            </header>
            {browser && isSearch(page) && !session.blocked && !session.locked && (
              <div className="mw-browser">
                <span>
                  Private browser<small>{work}</small>
                </span>
                <button
                  className="ma-link"
                  onClick={() => {
                    save({ ...session, browser: false })
                    open('app-browser', 'Signed out')
                  }}
                >
                  Sign out
                </button>
              </div>
            )}
            {signed && (
              <button className="ma-current" onClick={() => open('app-spaces')}>
                <span>
                  <b>{space}</b>
                  <small>
                    {current?.name} · {current && <Origin value={current.origin} />}
                  </small>
                </span>
                <ChevronsUpDown />
              </button>
            )}
            <section
              className="mp-page"
              key={page + surface + selection(session)}
              ref={content}
              onScroll={(e) => {
                if (protectedPage && inScope && !session.blocked && !session.locked && !trayOpen)
                  offsets.current.set(page, e.currentTarget.scrollTop)
              }}
              tabIndex={-1}
              aria-label={session.locked ? 'App locked' : atHome ? 'Home' : stories[page].name}
            >
              {session.blocked ? (
                <Connect {...baseProps} />
              ) : session.locked ? (
                <LockScreen {...activityProps} />
              ) : browser && !isSearch(page) && page !== 'app-browser' ? (
                <Outcome
                  title="Browser search only"
                  action="Return to search"
                  next={() => open('app-search', 'Browser')}
                >
                  This session has no native workspace access.
                </Outcome>
              ) : protectedPage ? (
                inScope ? (
                  trayOpen ? null : state === 'Cached' ||
                    state === 'Cached summary' ||
                    state === 'Lease ended' ||
                    (state === 'Offline' && hasSummary(session, page)) ? (
                    <SavedSummary {...workspaceProps} />
                  ) : activityPage ? (
                    <ActivityScreens {...activityProps} />
                  ) : (
                    <Workspace {...workspaceProps} />
                  )
                ) : (
                  <Outcome
                    title="Outside this scope"
                    action="View accounts"
                    next={() => open('app-accounts')}
                  >
                    Choose a connected server and workspace first.
                  </Outcome>
                )
              ) : (
                <Connect {...baseProps} />
              )}
            </section>
            {signed && (
              <nav className="mp-tabs" aria-label="Mobile app navigation" ref={nav}>
                {tabs.map(([label, Icon]) => (
                  <button
                    key={label}
                    data-tab={label}
                    aria-current={label === owningTab(page) ? 'page' : undefined}
                    aria-haspopup={label === 'More' || label === 'Activity' ? 'dialog' : undefined}
                    onClick={() => tab(label)}
                  >
                    <Icon />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>
          {sheetOpen && (
            <div onKeyDown={keepSheetFocus}>
              <PhoneSheet key={state} close={dismissSheet}>
                {activityDetail ? (
                  <ActivityDetail {...activityProps} detail={activityDetail} close={dismissSheet} />
                ) : workspaceDetail ? (
                  <WorkspaceDetail {...workspaceProps} detail={workspaceDetail} close={dismissSheet} />
                ) : deviceOpen && current ? (
                  <DeviceDetail
                    current={current}
                    state={state}
                    show={show}
                    desktop={() => setPanel('desktop')}
                    close={dismissSheet}
                  />
                ) : (
                  trayOpen && (
                    <div className="ma-stack mx-tray">
                      <h3 id="mp-caption">{stories[page].name}</h3>
                      <small>
                        {space} · <Origin value={current.origin} />
                      </small>
                      <button className="ma-link" onClick={() => setTray(undefined)}>
                        View full page
                      </button>
                      {savedTab && savedTab.page !== page && (
                        <button
                          className="ma-secondary"
                          onClick={() => {
                            open(savedTab.page, savedTab.state)
                            resume.current = true
                          }}
                        >
                          Resume {stories[savedTab.page].name}
                        </button>
                      )}
                      <ActivityScreens {...activityProps} />
                      {page === 'app-activity' && (
                        <button className="ma-secondary" onClick={dismissSheet}>
                          Done
                        </button>
                      )}
                    </div>
                  )
                )}
              </PhoneSheet>
            </div>
          )}
        </section>
      </div>
      {panel === 'review' && (
        <Modal title="Review settings" onClose={() => setPanel(undefined)}>
          {reviewer}
        </Modal>
      )}
      {panel === 'desktop' && current && signed && current.otherDevice === 'active' && (
        <Modal title="Trusted desktop" onClose={() => setPanel(undefined)}>
          <div className="ma-stack">
            <div className="ma-kicker">
              <Monitor />
              Desktop simulation
            </div>
            <p>
              Revoke Travel tablet for {current.name} on {current.origin}? Access and renewal will stop. An
              offline copy may last until its lease ends.
            </p>
            <button
              className="ma-primary"
              onClick={() => {
                save(updateAccount(session, { ...current, otherDevice: 'revoked' }))
                show('Revocation receipt')
              }}
            >
              Revoke on desktop
            </button>
            <button className="ma-link" onClick={() => setPanel(undefined)}>
              <X />
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
