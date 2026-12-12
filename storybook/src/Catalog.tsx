import { useEffect, useRef } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Compass,
  Database,
  Grid2X2,
  Maximize2,
  Moon,
  Play,
  Radio,
  Search,
  Smartphone,
  Sun,
  X,
} from 'lucide-react'
import { brand } from './brand'
import type { Page, ScreenProps } from './model'
import { chapters, pages, stories } from './stories'
import { Mark } from './ui'
import './styles/catalog.css'

const thumbnails = import.meta.glob('./previews/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>
const chaptersWithAll = ['All screens', ...chapters]
const icons = [Grid2X2, Compass, Database, Activity, Radio, Bot, Smartphone]
const tours: { name: string; steps: Page[] }[] = [
  { name: 'From question to memory', steps: ['home', 'ask', 'memory', 'archive'] },
  { name: 'Investigate a timeout', steps: ['import', 'logs', 'map', 'war', 'review', 'build'] },
  { name: 'Review a remote run', steps: ['agents', 'service', 'watch', 'approval', 'run'] },
]
type CatalogProps = {
  light: boolean
  toggleTheme: () => void
  open: (page: Page, range: Page[]) => void
  chapter: string
  setChapter: (chapter: string) => void
  query: string
  setQuery: (query: string) => void
}

export function Catalog({ light, toggleTheme, open, chapter, setChapter, query, setQuery }: CatalogProps) {
  const input = useRef<HTMLInputElement>(null)
  const section = (title: string) =>
    pages.filter((id) => title === 'All screens' || stories[id].chapter === title)
  const matches = section(chapter).filter((id) => {
    const story = stories[id]
    return [story.name, story.chapter, story.tryIt, id]
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase().trim())
  })
  useEffect(() => {
    function slash(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement !== input.current) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', slash)
    return () => window.removeEventListener('keydown', slash)
  }, [])
  const select = (name: string) => {
    setQuery('')
    setChapter(name)
    window.scrollTo(0, 0)
  }
  return (
    <div className="sb-catalog">
      <aside>
        <button className="sb-logo" onClick={() => open('home', [])}>
          <Mark size={32} />
          {brand}
        </button>
        <nav aria-label="Chapters">
          {chaptersWithAll.map((name, i) => {
            const Icon = icons[i]
            return (
              <button
                key={name}
                onClick={() => select(name)}
                aria-current={chapter === name ? 'page' : undefined}
              >
                <Icon size={17} />
                {name}
                <span>{section(name).length}</span>
              </button>
            )
          })}
        </nav>
        <div className="sb-guides">
          <p className="eyebrow">Guided reviews</p>
          {tours.map(({ name, steps }) => (
            <button key={name} onClick={() => open(steps[0], steps)}>
              <Play size={14} />
              {name}
            </button>
          ))}
        </div>
        <button className="btn sb-open" onClick={() => open('home', [])}>
          <ArrowLeft />
          Open workspace
        </button>
      </aside>
      <main>
        <header className="between">
          <div>
            <h1>Design Storybook</h1>
            <p>Interactive mockups with sample data. Refresh to reset.</p>
          </div>
          <div className="row">
            <button className="icon-btn" aria-label="Toggle theme" onClick={toggleTheme}>
              {light ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <button className="btn primary" onClick={() => open('home', [])}>
              Open workspace <ArrowUpRight />
            </button>
          </div>
        </header>
        <div className="between sb-filter">
          <h2>
            {chapter}
            <span>{matches.length}</span>
          </h2>
          <label className="row field">
            <Search />
            <input
              ref={input}
              type="search"
              aria-label="Find a screen"
              placeholder="Find a screen…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) open(matches[0], matches)
              }}
            />
            {!query && <kbd>/</kbd>}
          </label>
        </div>
        {!matches.length && (
          <div className="stack sb-none">
            <h2>No screens found</h2>
            <button className="btn" onClick={() => select('All screens')}>
              Clear filters
            </button>
          </div>
        )}
        <div className="sb-grid">
          {matches.map((key) => {
            const { name, chapter, tryIt, icon: Icon, proposal } = stories[key]
            const url = thumbnails['./previews/' + key + '.webp']
            return (
              <button key={key} className="sb-tile panel" data-story={key} onClick={() => open(key, matches)}>
                <span className="sb-preview">{url ? <img src={url} alt="" /> : <Icon size={48} />}</span>
                <div>
                  <div className="between eyebrow">
                    <span>
                      {chapter}
                      {proposal ? ' · Concept' : ''}
                    </span>
                    <code>{String(pages.indexOf(key) + 1).padStart(2, '0')}</code>
                  </div>
                  <h3>
                    {name}
                    <ArrowUpRight />
                  </h3>
                  <p>{tryIt}</p>
                </div>
              </button>
            )
          })}
        </div>
      </main>
    </div>
  )
}

export function ReviewBar({ page, go, tour, close }: ScreenProps & { tour: Page[]; close: () => void }) {
  const index = tour.indexOf(page)
  const move = (step: number) => go(tour[index + step] ?? 'catalog')
  useEffect(() => {
    const arrow = (e: KeyboardEvent) => {
      if (
        !(e.target instanceof HTMLElement) ||
        e.target.closest('input,textarea,select,dialog,[contenteditable]') ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (e.key === 'ArrowLeft') move(-1)
      if (e.key === 'ArrowRight') move(1)
    }
    window.addEventListener('keydown', arrow)
    return () => window.removeEventListener('keydown', arrow)
  })
  return (
    <nav className="sb-review between" aria-label="Storybook review">
      <button onClick={() => go('catalog')}>
        <BookOpen size={17} />
        <span>Storybook</span>
      </button>
      <div className="row">
        <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous screen">
          <ChevronLeft size={18} />
        </button>
        <label>
          <select aria-label="Jump to screen" value={page} onChange={(e) => go(e.target.value as Page)}>
            {tour.map((id, i) => (
              <option value={id} key={id}>
                {i + 1} / {tour.length}　 {stories[id].name}
              </option>
            ))}
          </select>
          <ChevronsUpDown size={13} />
        </label>
        <button className="icon-btn" onClick={() => move(1)} aria-label="Next screen">
          {index === tour.length - 1 ? <X /> : <ChevronRight size={18} />}
        </button>
      </div>
      <button title="Hide review controls" onClick={close} aria-label="Hide review controls">
        <Maximize2 size={16} />
        <span>Focus view</span>
      </button>
    </nav>
  )
}
