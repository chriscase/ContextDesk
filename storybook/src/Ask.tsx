import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CornerDownRight,
  FileSearch,
  History,
  Layers3,
  LockKeyhole,
  PanelRight,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { brand } from './brand'
import { Mark, SourceIcon, Modal } from './ui'
import { Composer } from './Composer'
import { evidence, questions, topicOf, topics } from './knowledge'
import { examples, models, type DeskProps } from './workspace'
import './styles/ask.css'

function Citation({ number, select }: { number: number; select: () => void }) {
  return (
    <button className="cd-citation" onClick={select} aria-label={'Show citation ' + number}>
      {number}
    </button>
  )
}

export function Ask(props: DeskProps) {
  const { desk, go } = props
  const { thread, setThread } = desk
  const question = thread.at(-1) ?? ''
  const topic = topicOf(question)
  const [selected, setSelected] = useState(0)
  const [details, setDetails] = useState(true)
  const [trail, setTrail] = useState(false)
  const [previous, setPrevious] = useState(false)
  const [preview, setPreview] = useState(false)
  const [note, setNote] = useState(false)
  const [scope, setScope] = useState('Engineering')
  const [draft, setDraft] = useState('')
  // Keep the evidence for this answer stable while the user adjusts the next turn.
  const [turn, setTurn] = useState({ model: desk.model, enabled: desk.enabled })
  useEffect(() => {
    setTurn({ model: desk.model, enabled: desk.enabled })
    setSelected(0)
    setTrail(false)
    setPrevious(false)
    document.querySelector('.cd-main')?.scrollTo(0, 0)
  }, [thread])
  const recall = question.startsWith('Recall memory · ')
  const record = desk.saved.find((n) => 'Recall memory · ' + n.title === question)
  const hits = record
    ? [
        {
          source: 'Memory' as const,
          title: record.title,
          excerpt: record.content,
          updated: record.scope,
          path: record.origin,
        },
      ]
    : evidence.filter((doc) => doc.topic === (recall ? -1 : topic))
  const matched = hits.filter((doc) => doc.source === 'Memory' || turn.enabled.includes(doc.source))
  const active = matched[selected] ?? matched[0]
  const local = turn.model === models[0]
  const pending = desk.inbox.some((entry) => entry.title === topics[topic])
  const saved = desk.saved.some((entry) => entry.title === topics[topic])
  const show = (index: number) => {
    setSelected(index)
    setDetails(true)
    if (window.innerWidth < 990) setPreview(true)
  }
  const cite = (index: number) => <Citation number={index + 1} select={() => show(index)} />
  const response = () => {
    if (record)
      return (
        <p>
          {record.content} {cite(0)}
        </p>
      )
    if (topic === 0)
      return (
        <>
          <p>
            Request a Copilot seat through the <strong>IT service catalog</strong>. Your manager approves
            access. {cite(0)}
          </p>
          <ol>
            <li>
              Open <strong>Engineering Tools</strong> and choose <strong>GitHub Copilot</strong>.
            </li>
            <li>Enter your company GitHub handle and team, then submit the request. {cite(0)}</li>
            <li>
              After approval, sign in from your editor and authorize your organization with SSO. {cite(1)}
            </li>
          </ol>
          <p className="cd-unknown">Neither page gives an approval time.</p>
        </>
      )
    if (topic === 1)
      return (
        <>
          <p>
            The payments pool ran out of connections <strong>377 ms before</strong> the gateway returned a
            504. Both events share trace <code>8fa21d</code>.
          </p>
          <div className="cd-sequence">
            <p>
              <code>14:32:02.104</code> Payments reported 40 of 40 connections in use. {cite(0)}
            </p>
            <p>
              <code>14:32:02.481</code> The API gateway timed out on <code>POST /checkout</code>. {cite(1)}
            </p>
          </div>
          <p>
            The timing makes pool saturation a plausible contributor. These logs alone cannot tell us what
            filled the pool.
          </p>
          <div className="row cd-answer-actions">
            <button className="btn" onClick={() => go('logs')}>
              <Activity />
              Compare both logs
            </button>
            <button className="btn" onClick={() => go('map')}>
              View evidence map <ArrowRight />
            </button>
          </div>
        </>
      )
    return (
      <p>
        {active.excerpt} {cite(0)}
      </p>
    )
  }
  const excerpt = active && (
    <div className="stack cd-excerpt">
      <div className="row">
        <SourceIcon source={active.source} size={20} />
        <strong>{active.source}</strong>
        <small>{active.updated}</small>
      </div>
      <p className="muted">{active.path}</p>
      <blockquote>{active.excerpt}</blockquote>
      <button
        className="btn"
        onClick={() => go(record ? 'memory' : active.source === 'Logs' ? 'logs' : 'research')}
      >
        <FileSearch />
        Browse {record ? 'memory' : active.source === 'Logs' ? 'logs' : 'evidence'}
        <ArrowRight />
      </button>
    </div>
  )
  const followUps = (
    <div className="cd-examples">
      {examples.map((q) => (
        <button key={q} onClick={() => setThread((prev) => [...prev, q])}>
          <CornerDownRight />
          {q}
        </button>
      ))}
    </div>
  )
  return (
    <div className={'cd-chat ' + (details && active ? 'has-evidence' : '')}>
      <section className="cd-conversation">
        <header className="between">
          <h2>{question ? (record?.title ?? topics[topic] ?? 'Workspace question') : 'New chat'}</h2>
          <div className="row">
            <button className="icon-btn" title="History" aria-label="History" onClick={() => go('archive')}>
              <History size={18} />
            </button>
            {active && (
              <button
                className="icon-btn"
                title="Show evidence"
                aria-label="Toggle evidence"
                onClick={() => (window.innerWidth < 990 ? setPreview(true) : setDetails(!details))}
              >
                <PanelRight size={18} />
              </button>
            )}
          </div>
        </header>
        {!question && (
          <div className="cd-empty stack">
            <Mark size={46} />
            <h1>What are you looking for?</h1>
            <p className="muted">Try one of these questions from the sample workspace.</p>
            {followUps}
          </div>
        )}
        {question && (
          <article className="cd-thread">
            {thread.length > 1 && (
              <div className="cd-earlier">
                <button onClick={() => setPrevious(!previous)} className="btn small ghost">
                  <History />
                  {thread.length - 1} earlier {thread.length === 2 ? 'question' : 'questions'}
                  <ChevronDown size={14} />
                </button>
                {previous &&
                  thread.slice(0, -1).map((q, i) => (
                    <button key={i} onClick={() => setThread([...thread, q])}>
                      {q}
                      <ArrowRight />
                    </button>
                  ))}
              </div>
            )}
            <div className="cd-question">{question}</div>
            <div className="cd-byline row">
              <Mark size={25} />
              <strong>{brand}</strong>
              <span>{turn.model}</span>
            </div>
            {active ? (
              <>
                <button className="cd-trail row" onClick={() => setTrail(!trail)} aria-expanded={trail}>
                  <CircleCheck size={15} />
                  {matched.length} {matched.length === 1 ? 'source' : 'sources'} cited <span>·</span> View
                  search trail <ChevronDown size={13} />
                </button>
                {trail && (
                  <div className="cd-trail-box">
                    <span>
                      <Search />
                      Matched {active.source} in {turn.enabled.length} enabled sources
                    </span>
                    <span>
                      <Layers3 />
                      Selected {matched.length} excerpts for this question
                    </span>
                    <span>
                      <LockKeyhole />
                      {local ? 'On-device model' : 'Hosted profile'} · {turn.model} · simulated
                    </span>
                  </div>
                )}
                <div className="cd-reply">{response()}</div>
                <div className="cd-answer-actions row">
                  {record || pending || saved ? (
                    <button className="btn small" onClick={() => go('memory')}>
                      <Check />
                      {pending ? 'Review in Memory' : 'Saved to Memory'}
                      <ChevronRight size={13} />
                    </button>
                  ) : (
                    <button
                      className="btn small"
                      onClick={() => {
                        setNote(true)
                        setDraft(matched.map((s) => s.excerpt).join(' '))
                      }}
                    >
                      <BookmarkPlus size={15} />
                      Save to memory
                    </button>
                  )}
                  <button className="btn small ghost" onClick={() => go('research')}>
                    <Search size={15} />
                    Search sources
                  </button>
                </div>
              </>
            ) : (
              <div className="cd-reply">
                {hits.length ? (
                  <>
                    <p>
                      The supporting {hits[0].source} source is outside your search scope. Enable it in the
                      composer and retry.
                    </p>
                    <button
                      className="btn"
                      disabled={!desk.enabled.includes(hits[0].source)}
                      onClick={() => setThread([...thread])}
                    >
                      Retry question
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      I can’t verify that from this sample workspace. Try a question the demo has evidence
                      for.
                    </p>
                    {followUps}
                  </>
                )}
              </div>
            )}
          </article>
        )}
        <div className="cd-chat-footer">
          <Composer {...props} />
          <p>
            <LockKeyhole size={12} /> {desk.model === models[0] ? 'On device' : 'Hosted profile'} · Sample
            data only
          </p>
        </div>
      </section>
      {details && active && (
        <aside className="cd-evidence">
          <div className="between">
            <h2 className="row">
              <BookOpen size={17} />
              Evidence
            </h2>
            <button className="icon-btn" aria-label="Hide evidence" onClick={() => setDetails(false)}>
              <X size={16} />
            </button>
          </div>
          <p className="eyebrow">Cited passages · {matched.length}</p>
          {matched.map((doc, i) => (
            <button key={doc.title} aria-pressed={doc === active} onClick={() => show(i)}>
              <span>{i + 1}</span>
              {doc.title}
              <ChevronRight size={15} />
            </button>
          ))}
          {excerpt}
          <div className="cd-budget stack">
            <div className="between">
              <strong>Context budget</strong>
              <span>12%</span>
            </div>
            <div>
              <i />
            </div>
            <p>3,840 of 32,000 tokens · sample</p>
          </div>
        </aside>
      )}
      {note && (
        <Modal title="Review memory" onClose={() => setNote(false)}>
          <div className="stack cd-note">
            <h3>{topics[topic]}</h3>
            <textarea
              className="field"
              rows={6}
              aria-label="Memory content"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <label className="between">
              Save in
              <select className="field" value={scope} onChange={(e) => setScope(e.target.value)}>
                <option>Engineering</option>
                <option>Personal</option>
              </select>
            </label>
            <p className="muted">Review this draft in Memory before it can be recalled.</p>
            <div className="between">
              <button className="btn" onClick={() => setNote(false)}>
                Discard
              </button>
              <button
                className="btn primary"
                disabled={!draft.trim()}
                onClick={() => {
                  desk.setInbox((old) => [
                    {
                      title: topics[topic],
                      content: draft.trim(),
                      scope,
                      origin: matched.map((s) => s.title).join(' · '),
                    },
                    ...old,
                  ])
                  setNote(false)
                  go('memory')
                }}
              >
                <Plus />
                Add to review
              </button>
            </div>
          </div>
        </Modal>
      )}
      {preview && active && (
        <Modal title={active.title} onClose={() => setPreview(false)}>
          {excerpt}
        </Modal>
      )}
    </div>
  )
}

export function Research({ go, desk }: DeskProps) {
  const [filter, setFilter] = useState('')
  const [kind, setKind] = useState('All sources')
  const [selection, setSelection] = useState(0)
  const matches = evidence.filter(
    (e) =>
      (kind === 'All sources' || kind === e.source) &&
      [e.title, e.excerpt, e.source, e.path, questions[e.topic]]
        .join(' ')
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  )
  const selected = matches[selection] ?? matches[0]
  return (
    <div className="screen stack cd-research">
      <header className="between">
        <h1>Search knowledge</h1>
        <button className="btn" onClick={() => go('sources')}>
          <Layers3 />
          Sources
        </button>
      </header>
      <div className="panel row cd-search">
        <Search size={19} />
        <input
          value={filter}
          placeholder="Find a document, service or trace…"
          aria-label="Search evidence"
          onChange={(e) => {
            setFilter(e.target.value)
            setSelection(0)
          }}
        />
        <select
          value={kind}
          aria-label="Filter by source"
          onChange={(e) => {
            setKind(e.target.value)
            setSelection(0)
          }}
        >
          <option>All sources</option>
          {Array.from(new Set(evidence.map((e) => e.source))).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <p className="eyebrow">{matches.length} passages found</p>
      {!selected ? (
        <div className="panel cd-no-hits">
          <h2>No matching evidence</h2>
          <button
            className="btn"
            onClick={() => {
              setFilter('')
              setKind('All sources')
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="cd-research-columns">
          <section className="panel">
            {matches.map((e, i) => (
              <button
                key={e.title}
                aria-pressed={e === selected}
                onClick={() => {
                  setSelection(i)
                  if (window.innerWidth < 880)
                    document.querySelector('.cd-research article')?.scrollIntoView({ block: 'center' })
                }}
              >
                <SourceIcon source={e.source} size={22} />
                <div>
                  <strong>{e.title}</strong>
                  <p>
                    {e.source} · {e.path}
                  </p>
                </div>
                <ChevronRight />
              </button>
            ))}
          </section>
          <article className="panel stack">
            <div className="row">
              <SourceIcon source={selected.source} />
              {selected.source}
            </div>
            <p>{selected.path}</p>
            <h1>{selected.title}</h1>
            <small>{selected.updated}</small>
            <blockquote>{selected.excerpt}</blockquote>
            <button
              className="btn primary"
              onClick={() => {
                desk.setThread([questions[selected.topic]])
                go('ask')
              }}
            >
              <Sparkles />
              {questions[selected.topic]} <ArrowRight />
            </button>
          </article>
        </div>
      )}
    </div>
  )
}
