import { useSpace } from './Spaces'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Command,
  GalleryVerticalEnd,
  Menu,
  Moon,
  PanelLeft,
  PanelsTopLeft,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import { brand } from './brand'
import type { Page, ScreenProps } from './model'
import { pages, stories, recent } from './stories'
import { Mark, Modal } from './ui'
import './styles/shell.css'

const activeParent: Partial<Record<Page, Page>> = {
  scope: 'spaces',
  members: 'spaces',
  sync: 'spaces',
  web: 'spaces',
  map: 'logs',
  archive: 'ask',
  team: 'war',
  welcome: 'models',
  import: 'logs',
  quality: 'logs',
  review: 'war',
  connect: 'sources',
  access: 'models',
  run: 'agents',
  build: 'agents',
  service: 'agents',
}
const sections: { label: string; items: Page[] }[] = [
  { label: 'Workspace', items: ['home', 'ask', 'logs', 'war', 'agents', 'console'] },
  { label: 'Library', items: ['spaces', 'sources', 'memory', 'skills'] },
]

export function Shell({
  page,
  go,
  children,
  light,
  toggleTheme,
  newChat,
  recentChat,
  pending = true,
}: ScreenProps & {
  children: ReactNode
  light: boolean
  toggleTheme: () => void
  newChat: () => void
  recentChat: () => void
  pending?: boolean
}) {
  const [spaceName] = useSpace()
  const [small, setSmall] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [popup, setPopup] = useState<'search' | 'inbox' | 'workspace' | 'help' | 'settings' | null>(null)
  const [query, setQuery] = useState('')
  const openSearch = () => {
    setQuery('')
    setPopup('search')
  }
  const current = stories[page]
  const parent = activeParent[page] ?? page
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) openSearch()
      }
      if (e.key === 'Escape') setDrawer(false)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  useEffect(() => {
    setPopup(null)
    setDrawer(false)
  }, [page])
  const visit = (target: Page) => {
    setPopup(null)
    setDrawer(false)
    go(target)
  }
  const results = [...pages, 'catalog' as const].filter((key) => {
    const { name, chapter, tryIt } = stories[key]
    return [name, chapter, tryIt, recent.find((s) => s.page === key)?.title]
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase())
  })
  return (
    <div className={`cd-frame ${small ? 'cd-small' : ''} ${drawer ? 'cd-drawer' : ''}`}>
      {drawer && (
        <button className="cd-scrim" aria-label="Close navigation" onClick={() => setDrawer(false)} />
      )}
      <aside className="cd-sidebar">
        <div className="cd-brand between">
          <button onClick={() => visit('home')} aria-label={brand}>
            <Mark size={32} />
            <span>{brand}</span>
          </button>
          <button
            className="icon-btn cd-close"
            aria-label="Close navigation"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        <div className="cd-sidebar-nav">
          <button
            className="cd-create"
            title="New chat"
            onClick={() => {
              setDrawer(false)
              newChat()
            }}
          >
            <Plus size={18} />
            <span>New chat</span>
          </button>
          <nav aria-label="Main">
            {sections.map(({ label, items }) => (
              <section key={label}>
                <h3 className="eyebrow">{label}</h3>
                {items.map((key) => {
                  const { name, icon: Icon } = stories[key]
                  return (
                    <button
                      className="cd-nav"
                      key={key}
                      title={name}
                      onClick={() => visit(key === 'war' ? 'team' : key === 'agents' ? 'command' : key)}
                      aria-current={key === parent ? 'page' : undefined}
                    >
                      <Icon size={18} />
                      <span>{key === 'agents' ? 'GrokPtah' : name}</span>
                      {key === 'agents' && pending && <b>1</b>}
                    </button>
                  )
                })}
              </section>
            ))}
            <section className="cd-recent">
              <h3 className="eyebrow">Recent</h3>
              {recent.map(({ title, icon: Icon, page }) => (
                <button
                  key={page}
                  className="cd-nav"
                  onClick={() => {
                    if (page === 'ask') {
                      recentChat()
                      setDrawer(false)
                    } else visit(page)
                  }}
                >
                  <Icon size={15} />
                  <span>{title}</span>
                </button>
              ))}
            </section>
          </nav>
        </div>
        <div className="cd-foot">
          <button className="cd-nav cd-book" title="Storybook" onClick={() => visit('catalog')}>
            <BookOpen size={18} />
            <span>Storybook</span>
            <b>{pages.length}</b>
          </button>
          <button
            className="cd-nav"
            title="Settings"
            onClick={() => setPopup('settings')}
            aria-current={parent === 'models' ? 'page' : undefined}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </aside>
      <div className="cd-content">
        <header className="cd-bar between">
          <div className="cd-crumb row">
            <button className="icon-btn cd-menu" aria-label="Navigation" onClick={() => setDrawer(true)}>
              <Menu size={19} />
            </button>
            <button
              className="icon-btn cd-toggle"
              aria-label="Toggle sidebar"
              onClick={() => setSmall(!small)}
            >
              <PanelLeft size={18} />
            </button>
            <i />
            <button className="cd-workspace" onClick={() => setPopup('workspace')}>
              {['spaces', 'scope', 'web'].includes(page)
                ? spaceName
                : page === 'sync'
                  ? 'Devices'
                  : 'Engineering'}{' '}
              <ChevronDown size={13} />
            </button>
            <ChevronRight size={14} />
            {current.chapter === 'GrokPtah' && (
              <>
                <b className="cd-product">GrokPtah</b>
                <ChevronRight size={14} />
              </>
            )}
            <span>{current.name}</span>
          </div>
          <div className="row cd-tools">
            <button className="cd-find" aria-label="Search anything" onClick={openSearch}>
              <Search size={15} />
              <span>Search anything</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </button>
            <button
              className="icon-btn cd-theme"
              onClick={toggleTheme}
              title={light ? 'Dark theme' : 'Light theme'}
              aria-label="Toggle theme"
            >
              {light ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="icon-btn cd-bell"
              onClick={() => setPopup('inbox')}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {pending && <i />}
            </button>
            <button
              className="cd-avatar"
              onClick={() => setPopup('workspace')}
              aria-label="Profile and workspace"
            >
              CC
            </button>
          </div>
        </header>
        <main className="cd-main" id="main">
          {children}
        </main>
      </div>
      {popup && (
        <Modal
          title={
            {
              search: 'Search your workspace',
              inbox: 'Notifications',
              settings: 'Settings',
              workspace: 'Engineering',
              help: 'About this prototype',
            }[popup]
          }
          onClose={() => setPopup(null)}
        >
          {popup === 'search' && (
            <div className="stack">
              <input
                autoFocus
                className="field"
                type="search"
                aria-label="Search"
                placeholder="Search work, tools and screens…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results[0]) visit(results[0])
                }}
              />
              <div className="cd-results">
                {results.map((key) => {
                  const { icon: Icon, name, chapter } = stories[key]
                  return (
                    <button key={key} onClick={() => visit(key)}>
                      <Icon />
                      {name}
                      <small>{chapter}</small>
                    </button>
                  )
                })}
                {!results.length && (
                  <p className="muted">No matching screens. Try “logs”, “Copilot” or “mobile”.</p>
                )}
              </div>
              <button className="btn" onClick={() => visit('research')}>
                <Search />
                Search connected sources
              </button>
            </div>
          )}
          {popup === 'inbox' && (
            <div className="cd-results">
              <button onClick={() => visit('run')}>
                <stories.run.icon />
                {pending ? 'Atlas is waiting for approval' : 'Atlas · Request reviewed'}
                <small>Run #184</small>
              </button>
              <button onClick={() => visit('war')}>
                <stories.war.icon />
                New evidence in Checkout latency<small>INC-248</small>
              </button>
              <button onClick={() => visit('memory')}>
                <stories.memory.icon />
                Review captured knowledge
              </button>
            </div>
          )}
          {popup === 'workspace' && (
            <div className="stack">
              <div className="row">
                <span className="cd-avatar">CC</span> Chris Case <span className="pill">Demo workspace</span>
              </div>
              <div className="cd-results">
                <button onClick={() => visit('home')}>
                  <Check />
                  Engineering<small>Team</small>
                </button>
                <button onClick={() => visit('spaces')}>
                  <stories.spaces.icon />
                  All spaces
                </button>
                <button onClick={() => visit('sync')}>
                  <stories.sync.icon />
                  Sync & devices
                </button>
                <button onClick={() => visit('personal')}>
                  <stories.personal.icon />
                  Personal<small>On device</small>
                </button>
                <button onClick={() => visit('setup')}>
                  <Plus />
                  Set up a workspace
                </button>
                <button onClick={() => visit('sources')}>
                  <GalleryVerticalEnd />
                  Manage connections
                </button>
                <button onClick={() => visit('catalog')}>
                  <PanelsTopLeft />
                  Browse the Storybook
                </button>
                <button onClick={() => setPopup('help')}>
                  <CircleHelp />
                  About this prototype
                </button>
              </div>
            </div>
          )}
          {popup === 'settings' && (
            <div className="cd-results">
              {(['models', 'access', 'sources', 'members', 'sync', 'setup', 'service'] as const).map((id) => {
                const { icon: Icon, name } = stories[id]
                return (
                  <button key={id} onClick={() => visit(id)}>
                    <Icon />
                    {name}
                    <small>
                      <ChevronRight />
                    </small>
                  </button>
                )
              })}
              <button onClick={toggleTheme}>
                {light ? <Moon /> : <Sun />}Switch to {light ? 'dark' : 'light'} theme
              </button>
              <button onClick={() => setPopup('help')}>
                <CircleHelp />
                About this prototype
              </button>
            </div>
          )}
          {popup === 'help' && (
            <div className="stack">
              <p>
                This interactive Storybook uses synthetic examples. Searches, commands, approvals and
                connections happen in memory. Refresh to restart.
              </p>
              <button className="btn primary" onClick={() => visit('catalog')}>
                Explore all screens
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
