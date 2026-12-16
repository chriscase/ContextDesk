import { useState } from 'react'
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Bot,
  ChevronRight,
  Compass,
  FileText,
  GitBranch,
  MessageSquare,
  Radio,
  Search,
  Sparkles,
  SquareTerminal,
  Waypoints,
} from 'lucide-react'
import { Composer } from './Composer'
import { Landscape } from './Landscape'
import { examples, sources, type DeskProps } from './workspace'
import { Modal, SourceIcon } from './ui'
import { stories } from './stories'
import { useApproval } from './Agents'
import './styles/home.css'

const actions = [
  { name: 'Search knowledge', icon: Search, page: 'research' },
  { name: 'Analyze logs', icon: Activity, page: 'import' },
  { name: 'Start an agent', icon: Bot, page: 'agents' },
] as const
const cards = [
  { label: 'War Room', title: 'Checkout latency', icon: Radio, page: 'war', meta: 'INC-248', ago: '2m ago' },
  {
    label: 'Chat',
    title: 'GitHub Copilot access',
    icon: MessageSquare,
    page: 'ask',
    meta: '2 citations',
    ago: '18m ago',
  },
  {
    label: 'Agent run',
    title: 'Pool regression test',
    icon: Bot,
    page: 'run',
    meta: 'Atlas',
    ago: '32m ago',
  },
] as const
const events = [
  {
    icon: Bot,
    tone: 'amber',
    title: 'Atlas requested approval',
    detail: 'Run checkout regression tests',
    ago: 'Just now',
    page: 'run',
  },
  {
    icon: Waypoints,
    tone: 'accent',
    title: 'New correlation found',
    detail: 'API gateway and payments service',
    ago: '2m ago',
    page: 'map',
  },
  {
    icon: ArrowDownToLine,
    tone: 'green',
    title: 'Log import complete',
    detail: '28,128 events from 2 files',
    ago: '15m ago',
    page: 'quality',
  },
  {
    icon: GitBranch,
    tone: 'blue',
    title: 'Vega started a review',
    detail: 'checkout-api · Pull requests',
    ago: '21m ago',
    page: 'agents',
  },
  {
    icon: FileText,
    tone: 'green',
    title: 'Engineering wiki checked',
    detail: '2 spaces available',
    ago: '38m ago',
    page: 'sources',
  },
  {
    icon: SquareTerminal,
    tone: 'accent',
    title: 'Sample corpus prepared',
    detail: 'CLI playground',
    ago: '1h ago',
    page: 'console',
  },
] as const

function Etching({ index }: { index: number }) {
  return (
    <svg className="cd-etch" viewBox="0 0 190 100" fill="none" aria-hidden="true">
      {index === 0 &&
        Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            stroke="currentColor"
            strokeWidth=".9"
            opacity={0.9 - i * 0.03}
            d={`M 0 ${64 + i} C35 ${64 + i}, 51 ${17 + i}, 74 ${49 + i} S104 ${97 - i * 2}, 126 ${46 + i * 0.4} S159 ${17 + i * 3}, 199 ${44 + i}`}
          />
        ))}
      {index === 1 &&
        Array.from({ length: 16 }, (_, i) => (
          <rect
            key={i}
            x={46 + i * 4}
            y={-33 - i * 2}
            width="60"
            height="60"
            rx={10}
            transform="matrix(.98 -.48 .98 .48 53 111)"
            stroke="currentColor"
            opacity={0.08 + i * 0.04}
          />
        ))}
      {index === 2 &&
        Array.from({ length: 23 }, (_, i) => (
          <ellipse
            key={i}
            cx="135"
            cy="44"
            rx="52"
            ry="24"
            transform={`rotate(${i * 8} 135 44)`}
            stroke="currentColor"
            opacity=".55"
            strokeWidth=".9"
          />
        ))}
    </svg>
  )
}

export function Home(props: DeskProps) {
  const { go, desk } = props
  const [modal, setModal] = useState<'recent' | 'activity' | null>(null)
  const [decision] = useApproval()
  const selectChat = () => {
    desk.setThread([examples[0]])
    go('ask')
  }
  const activity = events.map(({ icon: Icon, tone, title, detail, ago, page }) => (
    <button className="cd-event" key={title} onClick={() => go(page)}>
      <span className={'cd-dot cd-' + tone}>
        <Icon size={16} />
      </span>
      <div>
        <strong>{page === 'run' && decision !== 'pending' ? 'Atlas request ' + decision : title}</strong>
        <span>{detail}</span>
      </div>
      <time>{ago}</time>
    </button>
  ))
  return (
    <div className="cd-home">
      <div className="cd-sky">
        <Landscape />
      </div>
      <div className="cd-home-body">
        <div className="cd-intro">
          <h1>Good afternoon, Chris</h1>
          <p>What would you like to explore?</p>
        </div>
        <Composer {...props} />
        <div className="cd-actions row">
          {actions.map(({ name, icon: Icon, page }) => (
            <button key={page} onClick={() => go(page)}>
              <Icon size={15} />
              {name}
            </button>
          ))}
        </div>
        <section className="cd-continue">
          <div className="between cd-section">
            <h2>Recent work</h2>
            <button onClick={() => setModal('recent')}>
              View all <ChevronRight size={14} />
            </button>
          </div>
          <div className="cd-cards">
            {cards.map(({ label, title, icon: Icon, page, meta, ago }, i) => (
              <button
                className={'panel cd-card cd-' + ['blue', 'accent', 'green'][i]}
                key={title}
                onClick={page === 'ask' ? selectChat : () => go(page)}
              >
                <Etching index={i} />
                <span className="row">
                  <Icon size={16} />
                  {label}
                </span>
                <strong>{title}</strong>
                <div className="row">
                  {page === 'war' && <i />}
                  {meta}
                  <span>·</span>
                  {ago}
                </div>
              </button>
            ))}
          </div>
        </section>
        <div className="cd-widgets">
          <section className="panel">
            <div className="between cd-section">
              <h2>Connected sources</h2>
              <button onClick={() => go('sources')}>
                Manage <ChevronRight size={14} />
              </button>
            </div>
            {sources.slice(0, 4).map((s, i) => (
              <button key={s} className="cd-source" onClick={() => go('sources')}>
                <SourceIcon source={s} size={21} />
                <strong>{s}</strong>
                <span>{['Engineering wiki', 'checkout-api', 'orders', 'Workspace index'][i]}</span>
                <small>
                  <i />
                  Active
                </small>
              </button>
            ))}
            <button className="cd-more" onClick={() => go('sources')}>
              View all 6 sources <ArrowUpRight size={14} />
            </button>
          </section>
          <section className="panel">
            <div className="between cd-section">
              <h2>Activity</h2>
              <button onClick={() => setModal('activity')}>
                View all <ChevronRight size={14} />
              </button>
            </div>
            {activity.slice(0, 4)}
          </section>
        </div>
        <button className="cd-design-link" onClick={() => go('catalog')}>
          <Compass />
          Explore the design Storybook
          <ChevronRight size={14} />
        </button>
      </div>
      {modal && (
        <Modal title={modal === 'activity' ? 'Activity' : 'Recent work'} onClose={() => setModal(null)}>
          {modal === 'activity' ? (
            <div>{activity}</div>
          ) : (
            <div className="cd-results">
              {cards.map(({ page, icon: Icon, title, ago }) => (
                <button key={title} onClick={page === 'ask' ? selectChat : () => go(page)}>
                  <Icon />
                  {title}
                  <small>{ago}</small>
                </button>
              ))}
              <button onClick={() => go('quality')}>
                <stories.quality.icon />
                Log quality report<small>1h ago</small>
              </button>
              <button onClick={() => go('skills')}>
                <Sparkles />
                Developer onboarding<small>Yesterday</small>
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
