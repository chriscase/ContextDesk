import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Command,
  ExternalLink,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { PtahMark } from './PtahMark'
import { Modal, Mark } from './ui'
import { pages, stories } from './stories'
import { brand } from './brand'
import { useApproval } from './Agents'
import type { Page, ScreenProps } from './model'
import './styles/ptah.css'

const sections: { label: string; items: Page[] }[] = [
  { label: 'Workspace', items: ['command', 'conversations', 'agents', 'queue', 'routines'] },
  { label: 'Resources', items: ['projects', 'knowledge', 'tools'] },
  { label: 'Monitor', items: ['approvals', 'costs', 'service'] },
]
const aliases: Partial<Record<Page, Page>> = { builder: 'agents', run: 'queue', build: 'projects' }
const names: Partial<Record<Page, string>> = { service: 'Infrastructure' }
export function PtahShell({
  page,
  go,
  light,
  toggleTheme,
  children,
}: ScreenProps & {
  children: ReactNode
  light: boolean
  toggleTheme: () => void
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [popup, setPopup] = useState<'search' | 'account' | null>(null)
  const [query, setQuery] = useState('')
  const [decision] = useApproval()
  const pending = decision === 'pending'
  const visit = (key: Page) => {
    setDrawer(false)
    setPopup(null)
    go(key)
  }
  const find = () => {
    setQuery('')
    setPopup('search')
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false)
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) find()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    setPopup(null)
    setDrawer(false)
  }, [page])
  const results = pages.filter(
    (id) =>
      stories[id].chapter === 'GrokPtah' &&
      [stories[id].name, names[id], stories[id].tryIt]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return (
    <div className={'ptah cd-frame' + (collapsed ? ' cd-small' : '') + (drawer ? ' cd-drawer' : '')}>
      {drawer && (
        <button className="cd-scrim" aria-label="Close navigation" onClick={() => setDrawer(false)} />
      )}
      <aside className="cd-sidebar">
        <div className="cd-brand between">
          <button onClick={() => visit('command')} aria-label="GrokPtah">
            <PtahMark size={34} />
            <span>GrokPtah</span>
          </button>
          <button className="icon-btn cd-close" onClick={() => setDrawer(false)} aria-label="Close menu">
            <X />
          </button>
        </div>
        <div className="cd-sidebar-nav">
          <button className="cd-create" title="Build an agent" onClick={() => visit('builder')}>
            <Plus size={18} />
            <span>Build an agent</span>
          </button>
          <nav aria-label="GrokPtah">
            {sections.map(({ label, items }) => (
              <section key={label}>
                <h3 className="eyebrow">{label}</h3>
                {items.map((id) => {
                  const { icon: Icon, name } = stories[id]
                  return (
                    <button
                      key={id}
                      className="cd-nav"
                      title={names[id] ?? name}
                      aria-current={id === (aliases[page] ?? page) ? 'page' : undefined}
                      onClick={() => visit(id)}
                    >
                      <Icon size={18} />
                      <span>{names[id] ?? name}</span>
                      {pending && id === 'approvals' && <b>1</b>}
                    </button>
                  )
                })}
              </section>
            ))}
          </nav>
        </div>
        <div className="cd-foot">
          <button className="cd-nav" title={brand} onClick={() => visit('home')}>
            <Mark size={18} />
            <span>{brand}</span>
            <span className="pt-out">
              <ExternalLink size={12} />
            </span>
          </button>
          <button className="cd-nav cd-book" title="Storybook" onClick={() => visit('catalog')}>
            <BookOpen size={18} />
            <span>Storybook</span>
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
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={18} />
            </button>
            <i />
            <button className="cd-workspace" onClick={() => visit('service')}>
              <span className="pt-led" />
              studio-01
              <ChevronDown size={13} />
            </button>
            <ChevronRight size={14} />
            <span>{stories[page].name}</span>
          </div>
          <div className="row cd-tools">
            <button className="cd-find" aria-label="Search GrokPtah" onClick={find}>
              <Search size={15} />
              <span>Find anything</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </button>
            <button className="icon-btn cd-theme" onClick={toggleTheme} aria-label="Toggle theme">
              {light ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="icon-btn cd-bell"
              aria-label="Review notifications"
              onClick={() => visit('approvals')}
            >
              <Bell size={18} />
              {pending && <i />}
            </button>
            <button className="cd-avatar" aria-label="Operator profile" onClick={() => setPopup('account')}>
              CC
            </button>
          </div>
        </header>
        <main className="cd-main">{children}</main>
      </div>
      {popup === 'account' && (
        <Modal title="Chris Case" onClose={() => setPopup(null)}>
          <div className="stack">
            <p>Operator · studio-01</p>
            <p className="muted">Private service preview. All activity in this Storybook is simulated.</p>
            <button className="btn" onClick={() => visit('service')}>
              Service and devices
            </button>
            <button className="btn" onClick={() => visit('setup')}>
              Set up another host
            </button>
          </div>
        </Modal>
      )}
      {popup === 'search' && (
        <Modal title="Find in GrokPtah" onClose={() => setPopup(null)}>
          <div className="stack">
            <input
              className="field"
              autoFocus
              type="search"
              value={query}
              aria-label="Search"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks, agents and tools…"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results[0]) visit(results[0])
              }}
            />
            <div className="cd-results">
              {results.map((id) => {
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
              {!results.length && <p className="muted">No matches. Try “tasks” or “agents”.</p>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
