import { useState } from 'react'
import {
  ArrowUp,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  Folder,
  LockKeyhole,
  Moon,
  Sun,
  TrainFront,
  UserRound,
} from 'lucide-react'
import { Mark, Modal } from './ui'
import { brand } from './brand'
import type { ScreenProps } from './model'
import './styles/personal.css'

const material = [
  {
    name: 'Train reservation',
    file: 'Travel / Friday.pdf',
    text: 'Friday · Northbound express · Depart Union Station at 8:40 AM. Door to door travel time from home to the station is approximately 25 minutes.',
    icon: TrainFront,
  },
  {
    name: 'Travel preferences',
    file: 'Personal memory',
    text: 'Leave a 20-minute buffer at the station. Keep the return ticket available offline.',
    icon: Bookmark,
  },
  {
    name: 'Packing list',
    file: 'Notes / Weekend.md',
    text: 'Pack a rain jacket, charger and water bottle. Download the return ticket before leaving home.',
    icon: FileText,
  },
]
const prompts = ['When should I leave for the train?', 'What should I pack?', 'Where is my ticket?']

function Hills() {
  return (
    <svg className="ps-hills" viewBox="0 0 1100 248" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="ps-sky" x1="0" y1=".5" x2="1" y2=".5">
          <stop stopColor="#2e244d" />
          <stop offset=".64" stopColor="#745ca7" />
          <stop offset="1" stopColor="#ffc496" />
        </linearGradient>
        <radialGradient id="ps-light">
          <stop stopColor="#ffd38b" />
          <stop offset="1" stopColor="#f3908300" />
        </radialGradient>
      </defs>
      <path fill="url(#ps-sky)" d="M0 0h1100v248H0z" />
      <circle cx="850" cy="110" r="200" fill="url(#ps-light)" />
      <circle cx="850" cy="81" r="46" fill="#fff3cf" />
      {Array.from({ length: 5 }, (_, i) => {
        const line = Array.from({ length: 120 }, (_, j) => {
          const x = j * 10
          const y =
            106 +
            i * 28 +
            Math.sin(x * 0.014 + i * 1.5) * 32 +
            Math.cos(x * 0.038 + i * 3) * 4 +
            Math.sin(x * 0.005 + i * 0.5) * 18
          return x + ',' + y
        })
        return (
          <polyline
            key={i}
            points={line.join(' ') + ' 1200,255 0,255'}
            fill={['#c9828d', '#81507b', '#553967', '#33264e', '#211e3e'][i]}
          />
        )
      })}
      <g fill="none" stroke="#392147" strokeWidth="1.5">
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${748 + 20 * i} ${60 - i * 6}q6 1 8 5q3 -5 8 -4`} />
        ))}
      </g>
    </svg>
  )
}

export function Personal({
  go,
  light,
  toggleTheme,
}: ScreenProps & { light: boolean; toggleTheme: () => void }) {
  const [question, setQuestion] = useState('')
  const [topic, setTopic] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [saved, setSaved] = useState(false)
  const [workspaces, setWorkspaces] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [extra, setExtra] = useState(true)
  const leave = extra ? '7:55 AM' : '8:15 AM'
  function ask(input: string) {
    setTopic(
      /pack|bag|bring|jacket/i.test(input)
        ? 1
        : /ticket|reservation/i.test(input)
          ? 2
          : /train|when|time|depart|leave/i.test(input)
            ? 0
            : -1,
    )
    setQuestion('')
  }
  const cite = (i: number) => (
    <button className="cd-citation" aria-label={'Show source ' + (i + 1)} onClick={() => setSelected(i)}>
      {i + 1}
    </button>
  )
  return (
    <div className="ps-frame">
      <header className="between">
        <button className="sb-logo" onClick={() => go('home')}>
          <Mark />
          {brand}
        </button>
        <div className="row">
          <button className="btn ghost ps-engineering" onClick={() => go('home')}>
            Engineering <ChevronRight />
          </button>
          <button className="btn" onClick={() => setWorkspaces(true)} title="Switch workspace">
            <UserRound />
            Personal
            <ChevronDown size={14} />
          </button>
          <button className="icon-btn" aria-label="Toggle theme" onClick={toggleTheme}>
            {light ? <Moon /> : <Sun />}
          </button>
          <button className="icon-btn" aria-label="Storybook" onClick={() => go('catalog')}>
            <BookOpen />
          </button>
        </div>
      </header>
      <main className="stack">
        <div className="ps-hero">
          <Hills />
          <div>
            <span className="row">
              <LockKeyhole size={15} /> Private workspace
            </span>
            <h1>Weekend away</h1>
            <p>Friday · Union Station</p>
          </div>
        </div>
        <div className="ps-contents">
          <div className="stack">
            <form
              className="panel row"
              onSubmit={(e) => {
                e.preventDefault()
                if (question.trim()) ask(question)
              }}
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                aria-label="Personal question"
                placeholder="Ask about your trip…"
              />
              <button className="cd-send" aria-label="Ask" disabled={!question.trim()}>
                <ArrowUp />
              </button>
            </form>
            <article className="panel stack">
              <h2>{prompts[topic] ?? 'No matching travel notes'}</h2>
              <div className="row">
                <Mark size={20} />
                <span>Qwen 3 · On this device</span>
              </div>
              {topic === 0 ? (
                <>
                  <p>
                    Leave home by <strong>{leave}</strong> for the 8:40 train. Allow 25 minutes to reach Union
                    Station {cite(0)}
                    {extra ? <> and your usual 20 minutes to board {cite(1)}</> : null}.
                  </p>
                  <div className="ps-route">
                    <span>
                      {leave}
                      <small>Leave home</small>
                    </span>
                    <span>
                      {extra ? '8:20 AM' : '8:40 AM'}
                      <small>Arrive</small>
                    </span>
                    <span>
                      8:40 AM<small>Departure</small>
                    </span>
                  </div>
                  <label className="row">
                    <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
                    Use my 20-minute buffer
                  </label>
                  {!extra && (
                    <p className="ps-caution">That leaves no time to board. Plan an earlier arrival.</p>
                  )}
                </>
              ) : topic === 1 ? (
                <p>
                  Take a rain jacket, a charger and a water bottle. Download the return ticket before you
                  leave. {cite(2)}
                </p>
              ) : topic === 2 ? (
                <p>
                  Your reservation is in <strong>Travel / Friday.pdf</strong>. {cite(0)} Keep the return
                  ticket available offline. {cite(1)}
                </p>
              ) : (
                <p>Only the three personal sources are available here. Try a sample question below.</p>
              )}
              <div className="ps-prompts">
                {prompts.map(
                  (p, i) =>
                    i !== topic && (
                      <button key={p} onClick={() => ask(p)}>
                        {p}
                        <ChevronRight />
                      </button>
                    ),
                )}
              </div>
            </article>
          </div>
          <aside className="panel stack">
            <h2>Personal sources</h2>
            {material.map(({ name, file, icon: Icon }, i) => (
              <button key={name} onClick={() => setSelected(i)}>
                <Icon size={19} />
                <span>
                  {name}
                  <small>{file}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
            <div className="ps-privacy row">
              <LockKeyhole />
              Local files and memory only. Work connections are excluded.
            </div>
            <h3 className="row">
              <Clock3 />
              Trip reminder
            </h3>
            {saved ? (
              <p role="status" className="row">
                <Check />
                Download ticket · Thursday at 7 PM
              </p>
            ) : (
              <button className="btn" onClick={() => setConfirm(true)}>
                Remind me about my ticket
              </button>
            )}
          </aside>
        </div>
      </main>
      {selected !== undefined && (
        <Modal title={material[selected].name} onClose={() => setSelected(undefined)}>
          <div className="stack">
            <p className="row muted">
              <Folder />
              {material[selected].file}
            </p>
            <p>{material[selected].text}</p>
          </div>
        </Modal>
      )}
      {workspaces && (
        <Modal title="Switch workspace" onClose={() => setWorkspaces(false)}>
          <div className="cd-results">
            <button onClick={() => go('home')}>
              <Folder />
              Engineering
            </button>
            <button onClick={() => setWorkspaces(false)}>
              <Check />
              Personal<small>Current</small>
            </button>
          </div>
        </Modal>
      )}
      {confirm && (
        <Modal title="Add a personal reminder?" onClose={() => setConfirm(false)}>
          <div className="stack">
            <p>Download the return ticket on Thursday at 7 PM.</p>
            <p className="muted">Preview only. No notification will be scheduled.</p>
            <button
              className="btn primary"
              onClick={() => {
                setSaved(true)
                setConfirm(false)
              }}
            >
              Confirm reminder
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
