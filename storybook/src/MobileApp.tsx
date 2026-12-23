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
import { Connect, DeviceDetail, Origin } from './MobileAppConnect'
import {
  asRole,
  isEntry,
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
const menu = [
  ['app-spaces', 'Switch workspace'],
  ['app-accounts', 'Servers and accounts'],
  ['app-devices', 'Devices'],
  ['app-access', 'Workspace access'],
  ['app-sign-out', 'Sign out'],
] as const

function keepSheetFocus(e: KeyboardEvent) {
  if (e.key !== 'Tab') return
  const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')
  const first = buttons[0],
    last = buttons[buttons.length - 1]
  if (document.activeElement === (e.shiftKey ? first : last)) {
    e.preventDefault()
    ;(e.shiftKey ? last : first)?.focus()
  }
}

export function MobileApp({ page: route, go }: ScreenProps) {
  const page = route as AppPage
  const [session, save] = useAppSession()
  const [step, setStep] = useState<{ page: AppPage; state: Variant }>()
  const [panel, setPanel] = useState<'review' | 'menu' | 'desktop'>()
  const menuButton = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLElement>(null)
  const study = studies[page]
  const state = session.blocked ?? (step?.page === page ? step.state : study.states[0])
  const current = session.accounts.find((item) => item.origin === session.active)
  const space = current?.space
  const role = space && current.roles[space]
  const signed =
    !isEntry(page) &&
    !!space &&
    !!role &&
    !session.blocked &&
    (!session.remove || session.remove === session.active) &&
    !['Offline', 'Loading', 'Acknowledged', 'Lost reply', 'Other accounts remain'].includes(state)
  const atHome = page === 'app-spaces' && state === 'Home'
  const menuOpen = panel === 'menu' && signed
  const deviceOpen =
    page === 'app-devices' &&
    current?.otherDevice === 'active' &&
    (state === 'Other device detail' || state === 'Lost')
  const sheetOpen = menuOpen || deviceOpen
  const surface = deviceOpen ? 'This phone' : state

  useEffect(() => {
    setPanel(undefined)
    if (page !== 'app-sign-out' && session.remove) save({ ...session, remove: undefined })
    setStep((prev) => (prev?.page === page ? prev : undefined))
  }, [page])
  useEffect(() => {
    if (content.current) {
      content.current.scrollTop = 0
      if (!document.activeElement?.closest('.ma-review-controls'))
        content.current.focus({ preventScroll: true })
    }
  }, [page, surface])

  function open(next: AppPage, variant: Variant = studies[next].states[0]) {
    setPanel(undefined)
    setStep({ page: next, state: variant })
    if (page !== next) go(next)
  }
  const show = (next: Variant) => open(page, next)
  function cancel() {
    save({ ...session, adding: false, invitation: undefined, remove: undefined })
    if (page === 'app-browser') open('app-welcome', session.accounts.length ? 'Returning' : 'First launch')
    else if (isEntry(page) && !session.adding) open('app-welcome', 'Cancelled setup')
    else if (page === 'app-accounts') {
      if (current) open('app-spaces', space ? 'Home' : 'Several')
      else open('app-welcome')
    } else open('app-accounts')
  }
  function back() {
    if (page === 'app-verify') {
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
    const next = reviewSession(session, page, variant)
    save(next)
    if (next.blocked === 'Session expired') open('app-sign-in', next.blocked)
    else if (next.blocked === 'Device revoked') open('app-accounts', next.blocked)
    else if (next.blocked === 'Server incompatible') open('app-verify', next.blocked)
    else show(variant)
  }
  function reset() {
    save(sampleSession())
    open(page)
  }
  function leave() {
    setPanel(undefined)
    go('catalog')
  }
  function dismissSheet() {
    if (deviceOpen) {
      show('This phone')
      requestAnimationFrame(() =>
        content.current?.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')?.focus(),
      )
    } else {
      setPanel(undefined)
      requestAnimationFrame(() => menuButton.current?.focus())
    }
  }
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
            disabled={!!session.blocked}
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
            value={role ?? 'Member'}
            disabled={!current || isEntry(page) || !!session.blocked || space === 'Personal' || !role}
            onChange={(e) => {
              save(asRole(session, e.target.value as Role))
              // A role change cannot remove a separate grant or policy restriction.
              open(page, state === 'Restricted grant' || state === 'Policy unavailable' ? state : undefined)
            }}
          >
            <option>Member</option>
            <option>Admin</option>
          </select>
        </label>
      </div>
      <p className="ma-scope">
        {session.blocked
          ? 'Access blocked'
          : isEntry(page)
            ? 'This step has no workspace role.'
            : current
              ? [current.origin, space, 'Read-only device grant'].filter(Boolean).join(' · ')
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
          <span>Batch 1 · Account</span>
        </nav>
        <div className="mp-review-title">
          <h1>Mobile app</h1>
          <p>Explore {brand} on a phone. All data and actions are simulated.</p>
        </div>
        {reviewer}
      </aside>
      <div className="mp-frame">
        <section className="mp-phone" aria-label="Mobile app prototype">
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
              page === 'app-welcome' ||
              atHome ||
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
              key={page + surface}
              ref={content}
              tabIndex={-1}
              aria-label={atHome ? 'Home' : stories[page].name}
            >
              <Connect
                page={page}
                state={state}
                session={session}
                current={current}
                save={save}
                open={open}
                show={show}
                cancel={cancel}
              />
            </section>
            {signed && (
              <nav className="mp-tabs" aria-label="Mobile app navigation">
                {tabs.map(([label, Icon]) => (
                  <button
                    key={label}
                    ref={label === 'More' ? menuButton : undefined}
                    disabled={label !== 'Home' && label !== 'More'}
                    aria-current={label === (atHome ? 'Home' : 'More') ? 'page' : undefined}
                    onClick={() => (label === 'Home' ? open('app-spaces', 'Home') : setPanel('menu'))}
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
                {deviceOpen && current ? (
                  <DeviceDetail
                    current={current}
                    state={state}
                    show={show}
                    desktop={() => setPanel('desktop')}
                    close={dismissSheet}
                  />
                ) : (
                  <>
                    <h3 id="mp-caption">More</h3>
                    {menu.map(([id, title]) => (
                      <button key={id} className="ma-menu" onClick={() => open(id)}>
                        {title}
                      </button>
                    ))}
                  </>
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
