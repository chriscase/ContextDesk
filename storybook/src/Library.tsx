import { useState } from 'react'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  ChevronRight,
  FileCheck2,
  History,
  Inbox,
  Lightbulb,
  LockKeyhole,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { Modal } from './ui'
import { playbooks, type DeskProps, type Note } from './workspace'
import './styles/library.css'

const blank: Note = { title: '', content: '', scope: 'Personal', origin: 'Manual note' }

export function Memory({ desk, go }: DeskProps) {
  const { saved, setSaved, inbox, setInbox, setThread } = desk
  const [review, setReview] = useState(inbox.length > 0)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState<Note>()
  const [editing, setEditing] = useState<Note>()
  const [discarding, setDiscarding] = useState(false)
  const [removed, setRemoved] = useState<Note[]>([])
  const collection = review ? inbox : saved
  const filtered = collection.filter((n) =>
    Object.values(n).join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const entry = target && filtered.includes(target) ? target : filtered[0]
  const choose = (note?: Note) => {
    setTarget(note)
    setDiscarding(false)
  }
  const change = (toReview: boolean, note?: Note) => {
    setQuery('')
    setReview(toReview)
    choose(note)
  }
  const accept = (record: Note) => {
    setInbox(inbox.filter((note) => note !== record))
    setSaved([record, ...saved])
    change(false, record)
  }
  return (
    <div className="screen stack cd-library">
      <header className="between">
        <div>
          <h1>Memory</h1>
          <p>Keep useful answers ready for your next question.</p>
        </div>
        <button className="btn primary" onClick={() => setEditing(blank)}>
          <Plus />
          New memory
        </button>
      </header>
      <div className="cd-library-tabs row">
        <button aria-pressed={!review} onClick={() => change(false)}>
          <BookOpen />
          Saved <span>{saved.length}</span>
        </button>
        <button aria-pressed={review} onClick={() => change(true)}>
          <Inbox />
          Review <span>{inbox.length}</span>
        </button>
      </div>
      <div className="cd-library-columns">
        <div className="stack">
          <label className="cd-library-filter row field">
            <Search />
            <input
              value={query}
              placeholder="Find a memory…"
              onChange={(e) => {
                setQuery(e.target.value)
                choose()
              }}
              aria-label="Find a memory"
            />
          </label>
          {filtered.map((n) => (
            <button
              className="cd-note-item panel"
              key={n.title + n.content}
              aria-pressed={entry === n}
              onClick={() => choose(n)}
            >
              <span className="row">
                {review ? <Lightbulb /> : <FileCheck2 />}
                {n.scope}
              </span>
              <strong>{n.title}</strong>
              <p>{n.content}</p>
            </button>
          ))}
          {!filtered.length && (
            <div className="panel cd-empty-library">
              <Inbox size={29} />
              <h2>{query ? 'No matching memories' : review ? 'All caught up' : 'No saved memories'}</h2>
              {query ? (
                <button className="btn" onClick={() => setQuery('')}>
                  Clear search
                </button>
              ) : (
                <button className="btn" onClick={() => go('ask')}>
                  Back to chat
                </button>
              )}
            </div>
          )}
          {removed.length > 0 && (
            <button
              className="btn ghost"
              onClick={() => {
                const record = removed.at(-1)!
                setRemoved(removed.slice(0, -1))
                setSaved([record, ...saved])
                change(false, record)
              }}
            >
              <History />
              Undo retraction
            </button>
          )}
        </div>
        {entry && (
          <article className="panel stack">
            <div className="between">
              <span className="row eyebrow">
                {review ? (
                  <>
                    <Inbox />
                    Awaiting review
                  </>
                ) : (
                  <>
                    <Check />
                    Active memory
                  </>
                )}
              </span>
              <button className="btn small" onClick={() => setEditing(entry)}>
                <Pencil size={14} />
                Edit
              </button>
            </div>
            <h2>{entry.title}</h2>
            <p className="cd-note-body">{entry.content}</p>
            <dl>
              <div>
                <dt>Scope</dt>
                <dd>{entry.scope}</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>{entry.origin}</dd>
              </div>
              <div>
                <dt>Storage</dt>
                <dd>{review ? 'Review inbox' : 'Local memory'}</dd>
              </div>
            </dl>
            <div className="cd-guard">
              <LockKeyhole size={17} />
              {review
                ? 'Only accepted memories can be used in future answers.'
                : 'This fact is available for recall. Retract it to exclude it from future answers.'}
            </div>
            <div className="between cd-lib-buttons">
              <button className="btn ghost" onClick={() => setDiscarding(true)}>
                {review ? (
                  <>
                    <X />
                    Discard
                  </>
                ) : (
                  'Retract'
                )}
              </button>
              {review ? (
                <button className="btn primary" onClick={() => accept(entry)}>
                  <Check />
                  Accept memory
                </button>
              ) : (
                <button
                  className="btn primary"
                  onClick={() => {
                    setThread(['Recall memory · ' + entry.title])
                    go('ask')
                  }}
                >
                  <Sparkles />
                  Recall in chat
                </button>
              )}
            </div>
          </article>
        )}
      </div>
      {editing && (
        <Modal title={editing === blank ? 'New memory' : 'Edit memory'} onClose={() => setEditing(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const next = {
                title: String(data.get('title')).trim(),
                content: String(data.get('content')).trim(),
                scope: String(data.get('scope')),
                origin: editing.origin,
              }
              if (!next.title || !next.content) return
              if (editing === blank) accept(next)
              else {
                const update = review ? setInbox : setSaved
                update(collection.map((n) => (n === entry ? next : n)))
                change(review, next)
              }
              setEditing(undefined)
            }}
          >
            <input
              required
              name="title"
              aria-label="Title"
              className="field"
              placeholder="Title"
              defaultValue={editing.title}
            />
            <textarea
              required
              rows={6}
              name="content"
              aria-label="Memory"
              className="field"
              placeholder="What should be remembered?"
              defaultValue={editing.content}
            />
            <label className="between">
              Scope
              <select name="scope" className="field" defaultValue={editing.scope}>
                <option>Personal</option>
                <option>Engineering</option>
              </select>
            </label>
            <p className="muted">Use fictional details only. This demo resets on refresh.</p>
            <button className="btn primary">
              {editing === blank ? 'Save memory' : review ? 'Update draft' : 'Save changes'}
            </button>
          </form>
        </Modal>
      )}
      {discarding && entry && (
        <Modal
          title={review ? 'Discard this draft?' : 'Retract this memory?'}
          onClose={() => setDiscarding(false)}
        >
          <div className="stack">
            <p>{entry.title}</p>
            <button
              className="btn primary"
              onClick={() => {
                if (review) setInbox(inbox.filter((n) => n !== entry))
                else {
                  setRemoved([...removed, entry])
                  setSaved(saved.filter((n) => n !== entry))
                }
                choose()
              }}
            >
              {review ? 'Confirm discard' : 'Confirm retraction'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function Skills({ desk, go }: DeskProps) {
  const [current, setCurrent] = useState(playbooks.findIndex((p) => p.id === desk.pinned))
  const index = Math.max(current, 0)
  const skill = playbooks[index]
  const pinned = desk.pinned === skill.id
  return (
    <div className="screen stack cd-library">
      <header className="between">
        <div>
          <h1>Skills</h1>
          <p>Reusable playbooks for a single conversation.</p>
        </div>
        <button className="btn" onClick={() => go('access')}>
          <ShieldCheck />
          Permissions
        </button>
      </header>
      <div className="cd-library-columns">
        <div className="stack">
          {playbooks.map(({ name, id, summary }, i) => {
            const Icon = [Activity, BookOpen, Box][i]
            return (
              <button
                key={id}
                className="panel cd-skill"
                onClick={() => setCurrent(i)}
                aria-pressed={i === index}
              >
                <span>
                  <Icon size={20} />
                </span>
                <div>
                  <strong>
                    {name} {desk.pinned === id && <Pin size={14} />}
                  </strong>
                  <p>{summary}</p>
                </div>
                <ChevronRight />
              </button>
            )
          })}
        </div>
        <article className="panel stack">
          <div className="between">
            <span className="row eyebrow">
              <FileCheck2 />
              Workspace skill
            </span>
            <code>SKILL.md</code>
          </div>
          <h2>{skill.name}</h2>
          <p>{skill.summary}</p>
          <ol>
            {skill.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <code>/skill {skill.id}</code>
          <div className="cd-guard">
            <LockKeyhole size={17} />
            Pin one playbook at a time. Its instructions cannot grant access to any files or tools.
          </div>
          <div className="between cd-lib-buttons">
            <button className="btn" onClick={() => desk.setPinned(pinned ? '' : skill.id)}>
              {pinned ? (
                <>
                  <PinOff />
                  Unpin skill
                </>
              ) : (
                <>
                  <Pin />
                  Pin to chat
                </>
              )}
            </button>
            <button
              className="btn primary"
              onClick={() => {
                desk.setPinned(skill.id)
                desk.setThread([])
                go('ask')
              }}
            >
              New chat with skill <ArrowRight />
            </button>
          </div>
        </article>
      </div>
    </div>
  )
}
