import './styles/tokens.css'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, type ComponentType } from 'react'
import { brand } from './brand'
import type { Page } from './model'
import { useDesk, examples, type DeskProps } from './workspace'
import { pages, stories } from './stories'
import { Shell } from './Shell'
import { Personal } from './Personal'
import { Home } from './Home'
import { Ask, Research } from './Ask'
import { Archive } from './Archive'
import { Memory, Skills } from './Library'
import { FirstRun } from './FirstRun'
import { Connections } from './Connections'
import { EvidenceMap } from './EvidenceMap'
import { Console } from './Console'
import { Team } from './Team'
import { Incident } from './Incident'
import { Agents, useApproval } from './Agents'
import { Mobile } from './Mobile'
import { Catalog, ReviewBar } from './Catalog'

const screens: Record<Exclude<Page, 'catalog' | 'personal'>, ComponentType<DeskProps>> = {
  home: Home,
  ask: Ask,
  research: Research,
  archive: Archive,
  memory: Memory,
  skills: Skills,
  welcome: FirstRun,
  sources: Connections,
  connect: Connections,
  models: Connections,
  access: Connections,
  map: EvidenceMap,
  import: Incident,
  logs: Incident,
  quality: Incident,
  console: Console,
  team: Team,
  war: Incident,
  review: Incident,
  agents: Agents,
  run: Agents,
  build: Agents,
  service: Agents,
  mobile: Mobile,
  answer: Mobile,
  alert: Mobile,
  watch: Mobile,
  approval: Mobile,
}

function route(): Page {
  const key = location.hash.slice(1)
  return Object.hasOwn(stories, key) ? (key as Page) : 'home'
}
function go(id: Page) {
  location.hash = id
}

function App() {
  const [page, setPage] = useState(route)
  const [light, setLight] = useState(false)
  const [tour, setTour] = useState<Page[]>([])
  const [chapter, setChapter] = useState('All screens')
  const [query, setQuery] = useState('')
  const [decision] = useApproval()
  const desk = useDesk()

  useEffect(() => {
    const navigate = () => {
      setPage(route())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = stories[page].name + ' · ' + brand + ' Storybook'
    document.querySelector('.cd-main')?.scrollTo(0, 0)
  }, [page])
  const theme = { light, toggleTheme: () => setLight(!light) }
  const visit = (key: Page) => {
    if (key === 'ask') desk.setThread([examples[0]])
    go(key)
  }
  const screenProps = { page, go, desk }
  const Screen = page !== 'catalog' && page !== 'personal' ? screens[page] : null
  const reviewing = tour.length > 0 && page !== 'catalog'
  const screen = Screen && <Screen {...screenProps} />
  return (
    <div data-page={page} data-theme={light ? 'light' : 'dark'} className={reviewing ? 'cd-reviewing' : ''}>
      {reviewing && (
        <ReviewBar
          page={page}
          go={visit}
          tour={tour.includes(page) ? tour : pages}
          close={() => setTour([])}
        />
      )}
      {page === 'catalog' ? (
        <Catalog
          {...theme}
          chapter={chapter}
          setChapter={setChapter}
          query={query}
          setQuery={setQuery}
          open={(key, range) => {
            setTour(range)
            visit(key)
          }}
        />
      ) : page === 'personal' ? (
        <Personal {...screenProps} {...theme} />
      ) : stories[page].chapter === 'Mobile' ? (
        screen
      ) : (
        <Shell
          page={page}
          go={go}
          recentChat={() => visit('ask')}
          pending={decision === 'pending'}
          newChat={() => {
            desk.setThread([])
            go('ask')
          }}
          {...theme}
        >
          {screen}
        </Shell>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
