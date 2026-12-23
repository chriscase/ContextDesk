import './styles/tokens.css'
import { Spaces } from './Spaces'
import { Setup } from './Setup'
import { Operations } from './Operations'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, type ComponentType } from 'react'
import { brand } from './brand'
import type { Page } from './model'
import { useDesk, examples, type DeskProps } from './workspace'
import { chapters, pages, stories } from './stories'
import { PtahShell } from './PtahShell'
import { CommandCenter } from './CommandCenter'
import { Builder } from './Builder'
import { Foundations } from './Foundations'
import { Plan } from './Plan'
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
import { MobileApp } from './MobileApp'
import { Catalog, ReviewBar } from './Catalog'

const screens: Record<
  Exclude<Page, 'catalog' | 'personal' | 'plan' | 'foundations'>,
  ComponentType<DeskProps>
> = {
  setup: Setup,
  server: Setup,
  join: Setup,
  spaces: Spaces,
  scope: Spaces,
  members: Spaces,
  sync: Spaces,
  web: Spaces,
  command: CommandCenter,
  builder: Builder,
  conversations: Operations,
  queue: Operations,
  routines: Operations,
  projects: Operations,
  knowledge: Operations,
  tools: Operations,
  approvals: Operations,
  costs: Operations,
  inbox: Mobile,
  pocket: Mobile,
  pair: Mobile,
  capture: Mobile,
  assign: Mobile,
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
  'app-welcome': MobileApp,
  'app-add-server': MobileApp,
  'app-verify': MobileApp,
  'app-sign-in': MobileApp,
  'app-browser': MobileApp,
  'app-spaces': MobileApp,
  'app-accounts': MobileApp,
  'app-devices': MobileApp,
  'app-access': MobileApp,
  'app-sign-out': MobileApp,
  'app-home': MobileApp,
  'app-search': MobileApp,
  'app-results': MobileApp,
  'app-passage': MobileApp,
  'app-ask': MobileApp,
  'app-history': MobileApp,
  'app-sources': MobileApp,
  'app-source': MobileApp,
  'app-skills': MobileApp,
  'app-memory': MobileApp,
  'app-note': MobileApp,
  'app-sync': MobileApp,
  'app-activity': MobileApp,
  'app-request': MobileApp,
  'app-watchers': MobileApp,
  'app-watcher': MobileApp,
  'app-incidents': MobileApp,
  'app-trace': MobileApp,
  'app-more': MobileApp,
  'app-status': MobileApp,
  'app-notify': MobileApp,
  'app-settings': MobileApp,
  'app-cache': MobileApp,
  approval: Mobile,
}

const startPage = document.querySelector<HTMLMetaElement>('meta[name="start-page"]')?.content
const startPtah = startPage === 'command'
function chapterRoute() {
  return (
    chapters.find((c) => encodeURIComponent(c) === location.hash.split('/')[1]) ??
    (startPtah ? 'GrokPtah' : 'All screens')
  )
}
function route(): Page {
  const key = location.hash.slice(1).split('/')[0]
  if (Object.hasOwn(stories, key)) return key as Page
  if (startPtah) return 'command'
  return startPage === 'home' ? 'home' : 'catalog'
}
function go(id: Page) {
  location.hash = id
}

function App() {
  const [page, setPage] = useState(route)
  const [light, setLight] = useState(false)
  const [tour, setTour] = useState<Page[]>([])
  const [chapter, setChapter] = useState<string>(chapterRoute)
  const [query, setQuery] = useState('')
  const [decision] = useApproval()
  const desk = useDesk()

  useEffect(() => {
    const navigate = () => {
      setPage(route())
      if (route() === 'catalog' && location.hash.includes('/')) {
        setChapter(chapterRoute())
        setQuery('')
      }
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title =
      stories[page].name + ' · ' + (stories[page].chapter === 'GrokPtah' ? 'GrokPtah' : brand) + ' Storybook'
    document.querySelector('.cd-main')?.scrollTo(0, 0)
  }, [page])
  const theme = { light, toggleTheme: () => setLight(!light) }
  const visit = (key: Page) => {
    if (key === 'ask') desk.setThread([examples[0]])
    go(key)
  }
  const screenProps = { page, go, desk }
  const Screen =
    page !== 'catalog' && page !== 'personal' && page !== 'plan' && page !== 'foundations'
      ? screens[page]
      : null
  const reviewing = tour.length > 0 && page !== 'catalog' && page !== 'plan'
  const screen =
    page === 'foundations' ? (
      <Foundations {...screenProps} {...theme} />
    ) : (
      Screen && <Screen {...screenProps} />
    )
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
      {page === 'plan' ? (
        <Plan
          {...screenProps}
          {...theme}
          open={(key) => {
            setTour(pages)
            visit(key)
          }}
        />
      ) : page === 'catalog' ? (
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
      ) : stories[page].chapter === 'GrokPtah' ? (
        <PtahShell {...screenProps} {...theme}>
          {screen}
        </PtahShell>
      ) : ['Mobile', 'Mobile app'].includes(stories[page].chapter) ||
        ['setup', 'server', 'join', 'foundations'].includes(page) ? (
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
