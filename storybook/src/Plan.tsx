import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Download,
  FileDown,
  Layers,
  Milestone,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { backlog, epics, type Ticket } from './backlog'
import { stories } from './stories'
import { Mark } from './ui'
import type { Page, ScreenProps } from './model'
import './styles/plan.css'

// Keep the five tracking groups in the portable JSON. E6 has its own gallery
// tab and story IDs, but shares Mobile's tracking group. Preserve both headers.
function exportGroups() {
  const { items, ...app } = epics.find((epic) => epic.id === 'E6')!
  return epics.flatMap((epic) => {
    if (epic.id === app.id) return []
    if (epic.id !== 'E5') return [epic]
    return [{ ...epic, subgroups: [app], items: [...epic.items, ...items] }]
  })
}

function download(file: string, data: string, mime: string) {
  const anchor = document.createElement('a')
  anchor.download = file
  anchor.href = URL.createObjectURL(new Blob([data], { type: mime + ';charset=utf-8' }))
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000)
}
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`|\[[^\]]+\]\(https:\/\/github\.com\/[^)]+\))/g).map((value, i) => {
        if (value.startsWith('`')) return <code key={i}>{value.slice(1, -1)}</code>
        const link = value.match(/^\[(.+)\]\((https:\/\/github\.com\/.+)\)$/)
        if (link)
          return (
            <a key={i} href={link[2]} rel="noreferrer" target="_blank">
              {link[1]}
            </a>
          )
        return value
      })}
    </>
  )
}
type Review = { light: boolean; toggleTheme: () => void; open: (id: Page) => void }
function Detail({
  item,
  open,
  select,
}: {
  item: Ticket
  open: Review['open']
  select: (id: string) => void
}) {
  const { data, dependencies, screens, id, title } = item
  const criteria = data.Acceptance.split(/(?:^| )\d+\. (?=[A-Z])/).filter(Boolean)
  const epic = epics.find((e) => e.id === item.epic)!
  const body = [
    '# ' + id + ' ' + title,
    '**Epic** ' + epic.title,
    ...epic.body,
    item.markdown.slice(item.markdown.indexOf('\n') + 1),
  ].join('\n\n')
  return (
    <article className="pl-detail" data-ticket={id}>
      <div className="between">
        <span className="row">
          <code>{id}</code>
          <span className={'pill pl-' + data.Fit}>
            {data.Fit === 'New' ? 'New capability' : data.Fit + ' existing'}
          </span>
        </span>
        <button className="btn small" onClick={() => download(id + '.md', body, 'text/markdown')}>
          <FileDown />
          Story .md
        </button>
      </div>
      <h2>{title}</h2>
      <p className="pl-intent">{data.Story}</p>
      <div className="pl-metadata">
        <div>
          <span>Owner</span>
          <b>{data.Owner}</b>
        </div>
        <div>
          <span>Requires</span>
          {dependencies.length ? (
            <div className="row">
              {dependencies.map((d) => (
                <button key={d} onClick={() => select(d)}>
                  {d}
                </button>
              ))}
            </div>
          ) : (
            <b>None</b>
          )}
        </div>
      </div>
      <div className="row pl-links">
        {screens.map((key) => {
          const { icon: Icon, name } = stories[key]
          return (
            <button key={key} className="btn" data-target={key} onClick={() => open(key)}>
              <Icon />
              {name}
              <ArrowUpRight size={13} />
            </button>
          )
        })}
      </div>
      <h3>What exists today</h3>
      <p>
        <Inline text={data.Today} />
      </p>
      <h3>Proposed change</h3>
      <p>
        <Inline text={data.Change} />
      </p>
      <h3>Acceptance criteria</h3>
      <ol>
        {criteria.map((c, i) => (
          <li key={i}>
            <Inline text={c} />
          </li>
        ))}
      </ol>
      <h3>Verification</h3>
      <p>
        <Inline text={data.Verify} />
      </p>
      <h3>Rollout and recovery</h3>
      <p>
        <Inline text={data.Rollout} />
      </p>
      <details>
        <summary>Epic context and references</summary>
        {epic.body.map((line, i) => (
          <p key={i}>
            <Inline text={line} />
          </p>
        ))}
      </details>
    </article>
  )
}

const slug = () => location.hash.slice(1).split('/')[1] ?? ''
export function Plan({ light, toggleTheme, open, go }: ScreenProps & Review) {
  const [key, change] = useState(slug)
  const [chosen, choose] = useState('')
  const [query, search] = useState('')
  const [fit, filter] = useState('')
  const [expanded, expand] = useState(() => backlog.some((t) => t.id === slug()))
  const list = useRef<HTMLDivElement>(null)
  const ticket = backlog.find((t) => t.id === key)
  const epic = epics.find((e) => e.id === (ticket?.epic ?? key))
  const screen = key.startsWith('screen-') ? (key.slice(7) as Page) : undefined
  const results = (epic?.items ?? backlog).filter(
    (t) =>
      (!fit || fit === t.data.Fit) &&
      (!screen || t.screens.includes(screen)) &&
      t.markdown.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const item = results.find((t) => t.id === (chosen || ticket?.id)) ?? results[0]
  useEffect(() => {
    const sync = () => {
      choose('')
      filter('')
      search('')
      change(slug())
      expand(backlog.some((t) => t.id === slug()))
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [item?.id])
  function visit(id: string) {
    filter('')
    search('')
    choose('')
    change(id)
    expand(backlog.some((t) => t.id === id))
    location.hash = 'plan' + (id ? '/' + id : '')
  }
  const count = backlog.filter((t) => t.data.Fit === 'New').length
  return (
    <div className={'pl' + (expanded && item ? ' pl-expanded' : '')}>
      <header className="between">
        <button onClick={() => go('catalog')}>
          <Mark size={27} />
          <BookOpen />
          Storybook
        </button>
        <div className="row">
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {light ? <Moon /> : <Sun />}
          </button>
          <button
            className="btn"
            onClick={() =>
              download(
                'implementation-plan.json',
                JSON.stringify(exportGroups(), null, 2),
                'application/json',
              )
            }
          >
            <Download />
            Export JSON
          </button>
        </div>
      </header>
      <div className="pl-top">
        <h1>Implementation plan</h1>
        <p>
          {epics.length} epics · {backlog.length} proposed stories · {backlog.length - count} extend existing
          work · {count} new capabilities
        </p>
        <nav aria-label="Epics">
          <button aria-current={!epic && !screen ? 'page' : undefined} onClick={() => visit('')}>
            <Layers />
            All epics
          </button>
          {epics.map((e) => (
            <button key={e.id} aria-current={epic === e ? 'page' : undefined} onClick={() => visit(e.id)}>
              <code>{e.id}</code>
              {e.name}
              <small>{e.items.length}</small>
            </button>
          ))}
        </nav>
      </div>
      <main>
        <aside>
          <div className="pl-filter">
            {screen && stories[screen] && (
              <button className="pill" onClick={() => visit('')}>
                {stories[screen].name}
                <X size={13} />
              </button>
            )}
            <div className="row">
              <label className="row field">
                <Search />
                <input
                  type="search"
                  placeholder="Find a story…"
                  value={query}
                  aria-label="Find a story"
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select
                className="field"
                aria-label="Implementation fit"
                value={fit}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">All work</option>
                <option value="Extend">Extend</option>
                <option value="New">New</option>
              </select>
            </div>
            <div className="between">
              <h3>{epic?.name ?? (screen ? 'Related stories' : 'All stories')}</h3>
              <span>{results.length} results</span>
            </div>
          </div>
          <div ref={list} className="pl-list">
            {results.map((t) => (
              <button
                key={t.id}
                data-id={t.id}
                aria-current={t.id === item.id ? 'page' : undefined}
                onClick={() => {
                  // Retain filters while inspecting the matches for a screen or keyword.
                  choose(t.id)
                  expand(true)
                  history.replaceState(null, '', '#plan/' + t.id)
                }}
              >
                <span>
                  <code>{t.id}</code> <small className={'pl-' + t.data.Fit}>{t.data.Fit}</small>
                </span>
                {t.title}
                <ChevronRight size={16} />
              </button>
            ))}
            {!item && (
              <button className="btn" onClick={() => visit('')}>
                No matches · Clear filters
              </button>
            )}
          </div>
        </aside>
        <section key={item?.id}>
          <button className="pl-back btn" onClick={() => expand(false)}>
            <ArrowLeft />
            Stories
          </button>
          {item ? (
            <Detail item={item} open={open} select={visit} />
          ) : (
            <div className="pl-empty">
              <Milestone size={32} />
              <h2>Try a different search</h2>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
