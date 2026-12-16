import { useRef, useState } from 'react'
import {
  Archive as ArchiveBox,
  ArchiveRestore,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  MessageSquare,
  MessagesSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type { Source } from './model'
import { Modal, SourceIcon } from './ui'
import type { DeskProps } from './workspace'
import { evidence, questions, topics } from './knowledge'
import './styles/archive.css'

const scopes = ['Chats', 'Archived', 'Trash'] as const
type Scope = (typeof scopes)[number]
type Task = { text: string; done: boolean }
type Session = {
  id: number
  title: string
  time: string
  question: string
  sources: Source[]
  tasks: Task[]
  scope: Scope
  pinned?: boolean
}

function session(topic: number, time: string, scope: Scope, tasks: Task[] = []): Session {
  return {
    id: topic,
    title: topics[topic],
    question: questions[topic],
    time,
    scope,
    tasks,
    sources: [...new Set(evidence.filter((doc) => doc.topic === topic).map((doc) => doc.source))],
  }
}

// Keep the synthetic history when reopening a question. Refresh resets the preview.
let historyRows: Session[] = [
  {
    ...session(0, '18m ago', 'Chats', [
      { text: 'Find the Engineering Tools catalog', done: true },
      { text: 'Submit a seat request for manager approval', done: false },
      { text: 'Authorize the organization with SSO', done: false },
    ]),
    pinned: true,
  },
  session(1, '2m ago', 'Chats', [
    { text: 'Confirm the pool size before v2.18.4', done: false },
    { text: 'Compare trace 8fa21d across both services', done: true },
  ]),
  session(2, 'Yesterday', 'Chats', [{ text: 'Check the enrollment deadline', done: false }]),
  session(3, 'Dec 9', 'Chats'),
  session(5, 'Dec 8', 'Chats', [{ text: 'Check the retry count', done: true }]),
  session(4, 'Dec 5', 'Archived', [{ text: 'Confirm ownership with the on-call team', done: true }]),
  session(6, 'Dec 1', 'Archived'),
  {
    ...session(0, 'Nov 28', 'Trash', [{ text: 'Try signing in from the editor', done: false }]),
    id: 7,
    title: 'SSO setup',
    question: 'How do I sign in to GitHub Copilot?',
  },
]

function FollowUps({ tasks, update }: { tasks: Task[]; update: (tasks: Task[]) => void }) {
  const [draft, setDraft] = useState('')
  const [previous, setPrevious] = useState<Task[]>()
  const done = tasks.filter((task) => task.done).length
  const change = (items: Task[], reversible = false) => {
    setPrevious(reversible ? tasks : undefined)
    update(items)
  }
  return (
    <section className="hist-tasks">
      <div className="between">
        <h3 className="row">
          <ClipboardList />
          My follow-ups
        </h3>
        <span className="hist-count" aria-live="polite">
          {tasks.length - done} open · {done} done
        </span>
      </div>
      <ul>
        {tasks.map((task, i) => (
          <li key={i}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => change(tasks.map((t) => (t === task ? { ...t, done: !t.done } : t)))}
              />
              <span>{task.text}</span>
            </label>
            <button
              className="icon-btn"
              aria-label={'Remove ' + task.text}
              onClick={() =>
                change(
                  tasks.filter((t) => t !== task),
                  true,
                )
              }
            >
              <X />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault()
          if (!draft.trim()) return
          change([...tasks, { text: draft.trim(), done: false }])
          setDraft('')
        }}
      >
        <input
          className="field"
          placeholder="Add a follow-up…"
          aria-label="New follow-up"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={140}
        />
        <button className="btn" disabled={!draft.trim()}>
          <Plus />
          Add
        </button>
      </form>
      <div className="between hist-foot">
        <span>Only in this session</span>
        {previous ? (
          <button onClick={() => change(previous)}>Undo removal</button>
        ) : (
          done > 0 && (
            <button
              onClick={() =>
                change(
                  tasks.filter((t) => !t.done),
                  true,
                )
              }
            >
              Clear done
            </button>
          )
        )}
      </div>
    </section>
  )
}

export function Archive({ go, desk }: DeskProps) {
  const [rows, setRows] = useState(historyRows)
  const [scope, setScope] = useState<Scope>('Chats')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<number>()
  const [modal, setModal] = useState<'rename' | 'trash' | 'delete'>()
  const [pending, setPending] = useState(false)
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const detail = useRef<HTMLElement>(null)
  const term = query.trim().toLowerCase()
  const matches = (row: Session) =>
    [row.title, row.question, ...row.sources, ...row.tasks.map((t) => t.text)]
      .join(' ')
      .toLowerCase()
      .includes(term)
  const filtered = rows
    .filter((row) => row.scope === scope && matches(row))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
  const item = filtered.find((row) => row.id === selected) ?? filtered[0]
  function save(items: Session[]) {
    historyRows = items
    setRows(items)
    setModal(undefined)
  }
  function patch(updates: Partial<Session>) {
    const next = { ...item, ...updates }
    if (!matches(next)) setQuery('')
    setSelected(item.id)
    save(rows.map((row) => (row === item ? next : row)))
  }
  function move(next: Scope) {
    setNotice('“' + item.title + '” moved to ' + next + '.')
    patch({ scope: next, pinned: false })
    if (next === 'Chats') {
      setScope(next)
      setQuery('')
    }
  }
  function open(question: string) {
    desk.setThread([question])
    go('ask')
  }
  const openTasks = rows
    .filter((row) => row.scope !== 'Trash')
    .flatMap((row) => row.tasks.filter((task) => !task.done).map((task) => ({ row, task })))
  const trashed = scope === 'Trash'
  const active = scope === 'Chats'
  return (
    <div className="screen hist">
      <div className="between hist-heading">
        <h1>Session history</h1>
        <button className="btn" onClick={() => setPending(true)}>
          <ClipboardList />
          Follow-ups <span className="hist-badge">{openTasks.length}</span>
        </button>
      </div>
      <div className="hist-grid">
        <section className="hist-browse">
          <div className="row hist-tabs" role="group" aria-label="History filters">
            {scopes.map((key) => (
              <button
                key={key}
                aria-pressed={scope === key}
                onClick={() => {
                  setScope(key)
                  setSelected(undefined)
                  setNotice('')
                  setQuery('')
                }}
              >
                {key}
                <span>{rows.filter((row) => row.scope === key).length}</span>
              </button>
            ))}
          </div>
          <label className="row field hist-search">
            <Search />
            <input
              type="search"
              aria-label="Search sessions"
              placeholder="Search sessions and follow-ups…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setNotice('')
              }}
            />
          </label>
          {notice && (
            <div role="status" className="row hist-notice">
              <Check />
              {notice}
            </div>
          )}
          <div className="hist-list">
            {filtered.map((row) => {
              const openCount = row.tasks.filter((t) => !t.done).length
              return (
                <button
                  key={row.id}
                  aria-pressed={row === item}
                  onClick={() => {
                    setSelected(row.id)
                    setNotice('')
                    requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }))
                  }}
                >
                  <span className="between">
                    <b>
                      {row.pinned && <Pin />}
                      {row.title}
                    </b>
                    <time>{row.time}</time>
                  </span>
                  <span className="hist-question">{row.question}</span>
                  <span className="row hist-line">
                    {row.sources.map((source) => (
                      <SourceIcon source={source} key={source} size={15} />
                    ))}
                    <span>{row.sources.join(' · ')}</span>
                    {openCount > 0 && (
                      <small className="row">
                        <CircleCheck />
                        {openCount} open
                      </small>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
        {item ? (
          <article ref={detail} className="panel hist-detail">
            <header className="between">
              <span className="row">
                <MessageSquare />
                {active ? 'Chat' : scope} · {item.time}
              </span>
              {!trashed && (
                <div className="row">
                  <button
                    className="icon-btn"
                    aria-label="Rename chat"
                    title="Rename chat"
                    onClick={() => {
                      setName(item.title)
                      setModal('rename')
                    }}
                  >
                    <Pencil />
                  </button>
                  {active && (
                    <button
                      className="icon-btn"
                      title={item.pinned ? 'Unpin chat' : 'Pin chat'}
                      aria-label={item.pinned ? 'Unpin chat' : 'Pin chat'}
                      onClick={() => patch({ pinned: !item.pinned })}
                    >
                      {item.pinned ? <PinOff /> : <Pin />}
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    title="Move to Trash"
                    aria-label="Move to Trash"
                    onClick={() => setModal('trash')}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
            </header>
            <h2>{item.title}</h2>
            <p>{item.question}</p>
            <div className="row hist-sources">
              {item.sources.map((source) => (
                <button
                  className="pill"
                  key={source}
                  onClick={() => go(source === 'Logs' ? 'logs' : 'sources')}
                >
                  <SourceIcon source={source} size={16} />
                  {source}
                  <ChevronRight />
                </button>
              ))}
            </div>
            {trashed ? (
              <>
                <p>Restore this chat to open it and its follow-ups.</p>
                <div className="row hist-buttons">
                  <button className="btn primary" onClick={() => move('Chats')}>
                    <ArchiveRestore />
                    Restore
                  </button>
                  <button className="btn" onClick={() => setModal('delete')}>
                    <Trash2 />
                    Delete forever
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="row hist-buttons">
                  <button className="btn primary" onClick={() => open(item.question)}>
                    Open chat
                    <ArrowUpRight />
                  </button>
                  <button className="btn" onClick={() => move(active ? 'Archived' : 'Chats')}>
                    {active ? (
                      <>
                        <ArchiveBox />
                        Archive
                      </>
                    ) : (
                      <>
                        <ArchiveRestore />
                        Unarchive
                      </>
                    )}
                  </button>
                </div>
                <FollowUps key={item.id} tasks={item.tasks} update={(tasks) => patch({ tasks })} />
              </>
            )}
          </article>
        ) : (
          <div className="panel hist-empty">
            <MessagesSquare />
            <h2>
              {term
                ? 'No matching sessions'
                : scope === 'Trash'
                  ? 'Trash is empty'
                  : active
                    ? 'No active chats'
                    : 'No archived chats'}
            </h2>
            {query && (
              <button className="btn" onClick={() => setQuery('')}>
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
      {pending && (
        <Modal title="Open follow-ups" onClose={() => setPending(false)}>
          <div className="hist-open">
            {openTasks.length === 0 && (
              <p className="muted">All caught up. Add a follow-up in any session.</p>
            )}
            {openTasks.map(({ row, task }, i) => (
              <button
                key={i}
                onClick={() => {
                  setPending(false)
                  setQuery('')
                  setNotice('')
                  setScope(row.scope)
                  setSelected(row.id)
                  requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }))
                }}
              >
                <span>
                  {task.text}
                  <small>{row.title}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal && item && (
        <Modal
          title={
            modal === 'rename' ? 'Rename chat' : modal === 'trash' ? 'Move chat to Trash?' : 'Delete forever?'
          }
          onClose={() => setModal(undefined)}
        >
          <form
            className="stack hist-dialog"
            onSubmit={(event) => {
              event.preventDefault()
              if (modal === 'rename') {
                if (name.trim()) {
                  patch({ title: name.trim() })
                  setQuery('')
                }
              } else if (modal === 'trash') move('Trash')
              else {
                save(rows.filter((row) => row !== item))
                setNotice('Deleted “' + item.title + '”.')
              }
            }}
          >
            {modal === 'rename' ? (
              <input
                aria-label="Chat title"
                className="field"
                value={name}
                maxLength={56}
                onChange={(e) => setName(e.target.value)}
              />
            ) : (
              <p>
                {modal === 'trash'
                  ? 'You can restore “' + item.title + '” and its follow-ups from Trash.'
                  : 'This removes “' + item.title + '” and its follow-ups for the rest of this demo.'}
              </p>
            )}
            <div className="between">
              <button type="button" className="btn" onClick={() => setModal(undefined)}>
                Cancel
              </button>
              <button className="btn primary" disabled={modal === 'rename' && !name.trim()}>
                {modal === 'rename' ? 'Save' : modal === 'trash' ? 'Move to Trash' : 'Delete forever'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
