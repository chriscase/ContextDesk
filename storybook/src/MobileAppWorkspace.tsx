import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  CloudOff,
  Columns2,
  Database,
  FileText,
  Filter,
  GitBranch,
  History,
  Layers3,
  LockKeyhole,
  MessageCircle,
  Monitor,
  NotebookPen,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Send,
  Server,
  ShieldCheck,
  Smartphone,
  Square,
  Trash2,
  WifiOff,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { Heading, Line, Message, Origin, Outcome } from './MobileAppConnect'
import {
  availableIndexes,
  cacheDeadline,
  pendingRequests,
  reviewFor,
  corpus,
  isPermittedAdmin,
  matchIndex,
  type Draft,
  type Passage,
  type Source,
  type Space,
  type Turn,
  type WorkspaceData,
  type WorkspaceProps,
  type WorkspaceSheet,
} from './mobileAppData'

function context(props: WorkspaceProps) {
  const { session, save, space, origin } = props
  const data = session.workspace
  const sample = corpus(space, origin)
  function update(changes: Partial<WorkspaceData>) {
    save({ ...session, workspace: { ...data, ...changes } })
  }
  return { ...props, data, update, sample, browser: session.browser }
}
type View = ReturnType<typeof context>
const sourceIcons = { Confluence: BookOpen, GitHub: GitBranch }
const sources: Source[] = ['Confluence', 'GitHub']
const pendingLabel = (count: number) => (count === 1 ? '1 pending item' : (count || 'No') + ' pending items')
const format = (hit: Passage) => hit.file + ' · lines ' + hit.lines

function Row({
  icon,
  title,
  detail,
  run,
  badge,
}: {
  icon: LucideIcon
  title: string
  detail: string
  run: () => void
  badge?: string
}) {
  return (
    <button className="ma-menu mw-row" onClick={run}>
      <Line icon={icon} title={title} detail={detail}>
        {badge && <span className="ma-badge">{badge}</span>}
        <ChevronRight />
      </Line>
    </button>
  )
}

function reopenThread({ update, open }: View, turns: Turn[], degraded: boolean) {
  update({ turns, prompt: undefined, evidence: undefined })
  open('app-ask', degraded ? 'Retrieval only' : turns.length > 1 ? 'Follow-up' : 'Cited')
}
function Home(view: View) {
  const { state, space, open, session, origin, current, sample, data, update } = view
  const cache = reviewFor(session)
  const first = state === 'First visit',
    partial = state === 'Partial data',
    degraded = state === 'Degraded'
  const recent = data.history?.slice(0, 2) ?? [[sampleTurn(view)]]
  const opened = data.opened ?? sample.hits[0]
  return (
    <>
      <div className="mw-hero">
        <svg viewBox="0 0 360 124" preserveAspectRatio="none" aria-hidden="true">
          <circle cx="277" cy="38" r="23" fill="var(--accent)" opacity=".42" />
          <path
            d="M0 90L46 56L106 79L160 47L210 64L258 29L315 68L360 44V124H0Z"
            fill="var(--accent)"
            opacity=".28"
          />
          <path
            d="M0 67L72 85L145 65L192 83L236 59L272 78L319 52L360 70V124H0Z"
            fill="var(--primary)"
            opacity=".46"
          />
          <path d="M0 73Q90 108 158 90T286 92T360 84V124H0Z" fill="var(--primary)" opacity=".5" />
        </svg>
        <Heading label={'Home · ' + current?.roles[space]} title={first ? 'Welcome' : 'Welcome back'}>
          You’re signed in as {current?.name}.
        </Heading>
      </div>
      <div className="mw-pair">
        <button className="ma-primary" onClick={() => open('app-search', 'Blank')}>
          <Search />
          Search
        </button>
        <button
          className="ma-secondary"
          onClick={() => open('app-ask', degraded ? 'Retrieval only' : 'Blank')}
        >
          <MessageCircle />
          Ask
        </button>
      </div>
      {degraded && <Message warn>Generation is unavailable. Keyword search still works.</Message>}
      {space === 'Personal' && (
        <Message icon={LockKeyhole}>Hosted Personal is read-only. Your device notes stay separate.</Message>
      )}
      <div className="mw-section">
        <h3>Recent work</h3>
        {!first && (
          <button
            className="ma-link"
            onClick={() => open('app-history', degraded ? 'Degraded turn' : 'Recent')}
          >
            History
            <ChevronRight />
          </button>
        )}
      </div>
      {first ? (
        <Message icon={Bookmark}>
          No recent work yet. Search this workspace or ask your first question.
        </Message>
      ) : (
        <div className="ma-card">
          {recent.map((thread, i) => (
            <Row
              key={i}
              icon={MessageCircle}
              title={thread[0].question}
              detail="Recent question"
              run={() => reopenThread(view, thread, degraded)}
            />
          ))}
          {!partial && (
            <Row
              icon={FileText}
              title={opened.file}
              detail={'Opened · ' + opened.source}
              run={() => {
                update({
                  passage: opened,
                  compare: undefined,
                  fromHome: true,
                  results: undefined,
                  query: '',
                  filter: undefined,
                })
                open('app-passage')
              }}
            />
          )}
        </div>
      )}
      {partial ? (
        <Message warn>Recent sources and activity did not load. Their counts are unavailable.</Message>
      ) : (
        <button className="mw-activity ma-option" onClick={() => open('app-activity')}>
          <Line
            icon={Activity}
            title="Activity"
            detail={pendingLabel(pendingRequests(session, space, origin).length)}
          >
            <ChevronRight />
          </Line>
        </button>
      )}
      <button className="ma-link mw-status" onClick={() => open('app-sync')}>
        <RefreshCcw />
        {partial ? 'Refresh incomplete' : data.pageComplete ? 'Last sync 09:42 UTC' : 'Last sync 09:38 UTC'}
        {' · '}
        {cache.cache === 'available'
          ? 'Available until ' + cacheDeadline(cache.minutes)
          : cache.cache === 'empty'
            ? 'Cache empty'
            : 'Cache off'}
      </button>
      <div className="mw-pair">
        <button className="ma-link" onClick={() => open('app-spaces')}>
          Switch workspace
        </button>
        <button className="ma-link" onClick={() => open('app-accounts')}>
          Servers and accounts
        </button>
      </div>
    </>
  )
}

export function SavedSummary({ page, state, space, origin, open, session }: WorkspaceProps) {
  const data = session.workspace
  const sample = corpus(space, origin)
  const cache = reviewFor(session)
  const expired = state === 'Lease ended' || cache.cache !== 'available'
  return (
    <>
      <Heading label="Offline · Summary" title={expired ? 'Access ended' : 'Saved summary'}>
        {space} · <Origin value={origin} />
      </Heading>
      {expired ? (
        <Message warn>
          Offline access ended. This copy was removed. Reconnect before reopening the workspace.
        </Message>
      ) : (
        <>
          <div className="ma-card">
            <Line
              icon={LockKeyhole}
              title="Unlocked on this phone"
              detail="Last successful update · 09:38 UTC"
            />
            <Line
              icon={Clock3}
              title="Available until"
              detail={cacheDeadline(cache.minutes) + ' · same day'}
            />
          </div>
          <Message icon={CloudOff}>
            Only this approved summary is available. Reconnect to open evidence or make changes.
          </Message>
          <div className="mw-surface">
            <h3>
              {page === 'app-watchers'
                ? 'Last watcher update'
                : page === 'app-activity'
                  ? 'Last activity update'
                  : page === 'app-memory'
                    ? 'Saved memory'
                    : page === 'app-sync'
                      ? 'Last completed page'
                      : page === 'app-history'
                        ? 'Recent question'
                        : 'Recent work'}
            </h3>
            <p>
              {page === 'app-watchers'
                ? 'Scheduled check completed. Current results need a fresh connection.'
                : page === 'app-activity'
                  ? 'Last update received. Reconnect to see new events and requests.'
                  : page === 'app-memory'
                    ? data.retracted
                      ? 'A saved note was withdrawn. No text is available.'
                      : sample.note
                    : page === 'app-sync'
                      ? 'Refresh completed at 09:38 UTC. New changes are unknown.'
                      : sample.question}
            </p>
          </div>
        </>
      )}
      <button className="ma-primary" onClick={() => open(page)}>
        Reconnect and check access
      </button>
    </>
  )
}
function Offline({ page, open, session, save }: View) {
  const search = page === 'app-search' || page === 'app-results'
  const ask = page === 'app-ask'
  return (
    <>
      <Heading label="Connection" title="Offline">
        Reconnect to check access. No actions are queued.
      </Heading>
      <Message icon={WifiOff} warn>
        {search
          ? 'Search results and passages are never cached.'
          : ask
            ? 'Sending questions requires a connection.'
            : 'No approved copy is available on this phone.'}
      </Message>
      {(search || ask) && (
        <button className="ma-primary" disabled>
          {search ? 'Search' : 'Send question'}
        </button>
      )}
      <button
        className="ma-secondary"
        onClick={() => {
          if (session.browser) {
            save({ ...session, browser: false })
            open('app-browser', 'Expired')
          } else if (search) open('app-search', 'Blank')
          else open(page, ask ? 'Blank' : undefined)
        }}
      >
        {session.browser ? 'Return to browser sign-in' : 'Retry'}
      </button>
    </>
  )
}

function SearchForm({ state, space, open, origin, data, browser, update, current }: View) {
  const indexes = availableIndexes(browser, current)
  const second = indexes.find((name) => name !== space)
  const [compare, setCompare] = useState<Space | undefined>(
    state === 'Blank' ? undefined : state === 'Compare' ? second : data.compare,
  )
  const [filter, setFilter] = useState<Source | undefined>(
    state === 'Blank' ? undefined : state === 'Filtered' ? (data.filter ?? 'Confluence') : data.filter,
  )
  const blocked = state === 'Filter unavailable'
  const [query, setQuery] = useState(
    state === 'Blank' ? '' : data.query || (state === 'Compare' ? 'access' : corpus(space, origin).topic),
  )
  function clear(index: Space = space) {
    setQuery('')
    setFilter(undefined)
    setCompare(undefined)
    update({
      index,
      query: '',
      results: undefined,
      passage: undefined,
      compare: undefined,
      filter: undefined,
    })
  }
  function search() {
    if (!query.trim() || !indexes.includes(space) || (compare && !indexes.includes(compare))) return
    const limit = compare ? 6 : 12
    const selected: Space[] = compare ? [space, compare] : [space]
    const results = selected.map((name) => {
      const set = matchIndex(name, origin, query, compare || blocked ? undefined : filter)
      return { ...set, hits: set.hits.slice(0, limit) }
    })
    update({
      query: query.trim(),
      compare,
      filter: compare || blocked ? undefined : filter,
      results,
      passage: undefined,
    })
    open(
      'app-results',
      results.every((set) => !set.hits.length)
        ? 'None'
        : browser
          ? 'Browser'
          : compare
            ? 'Two lists'
            : 'Hits',
    )
  }
  return (
    <>
      <Heading label={browser ? 'Private browser' : 'Workspace'} title="Search">
        Find exact passages without asking a model.
      </Heading>
      <form
        className="ma-stack"
        onSubmit={(e) => {
          e.preventDefault()
          search()
        }}
      >
        <div className="mw-surface">
          {browser ? (
            <label>
              Index
              <select aria-label="Index" value={space} onChange={(e) => clear(e.target.value as Space)}>
                {indexes.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <small>Member · Keyword search only</small>
            </label>
          ) : (
            <Line icon={Layers3} title={space} detail="Active workspace" />
          )}
          {second ? (
            <label>
              Compare with
              <select
                value={compare ?? ''}
                onChange={(e) => {
                  clear()
                  setCompare((e.target.value as Space) || undefined)
                }}
              >
                <option value="">One workspace</option>
                {indexes
                  .filter((name) => name !== space)
                  .map((name) => (
                    <option key={name}>{name}</option>
                  ))}
              </select>
            </label>
          ) : (
            <Message>No second index is available on this server.</Message>
          )}
          {compare ? (
            <Message icon={Columns2}>
              Ranked separately. Both lists stay hidden if either check fails.
            </Message>
          ) : (
            !browser &&
            (blocked ? (
              <Message warn>
                This host cannot filter before ranking. Search all permitted sources or go back.
              </Message>
            ) : (
              <label>
                Source
                <select
                  value={filter ?? ''}
                  onChange={(e) => {
                    setFilter((e.target.value as Source) || undefined)
                    update({
                      results: undefined,
                      passage: undefined,
                      filter: (e.target.value as Source) || undefined,
                    })
                  }}
                >
                  <option value="">All permitted sources</option>
                  {sources.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
            ))
          )}
        </div>
        <label>
          Keywords
          <input
            type="search"
            value={query}
            autoComplete="off"
            placeholder={compare ? 'Try access' : 'Try ' + corpus(space, origin).topic}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button className="ma-primary" disabled={!query.trim()}>
          <Search />
          {blocked ? 'Search all sources' : compare ? 'Compare indexes' : 'Search indexes'}
        </button>
      </form>
      {browser ? (
        <small>
          Up to {compare ? 'six passages per index' : '12 passages'}. Temporary source numbers apply to this
          search.
        </small>
      ) : (
        <button className="ma-link" onClick={() => open('app-sources')}>
          <Database />
          Browse sources
        </button>
      )}
    </>
  )
}

function Results({ state, browser, space, origin, open, data, update, sheet, sample, current }: View) {
  const comparison = state === 'Two lists' || !!data.compare
  const query = data.query || (comparison ? 'access' : sample.topic)
  const edit = () =>
    open('app-search', browser ? 'Browser' : comparison ? 'Compare' : data.filter ? 'Filtered' : 'Single')
  const indexes = availableIndexes(browser, current)
  const second = data.compare ?? indexes.find((index) => index !== space)
  const invalid =
    !indexes.includes(space) ||
    (comparison && (!second || !indexes.includes(second))) ||
    data.results?.some(
      (set) => !indexes.includes(set.space) || (set.space !== space && (!comparison || set.space !== second)),
    )
  if (state === 'One side failed' || state === 'Access lost mid-search' || invalid)
    return (
      <Outcome
        title={state === 'One side failed' ? 'Comparison incomplete' : 'Access changed'}
        action="Change search"
        next={edit}
      >
        {state === 'One side failed'
          ? 'One index did not respond. Both result lists are hidden.'
          : 'The workspace is no longer available. The results have been cleared.'}
      </Outcome>
    )
  if (state === 'None')
    return (
      <Outcome icon={Search} title="No matches" action="Edit keywords" next={edit}>
        No permitted passage matched “{query}”. Try fewer keywords.
      </Outcome>
    )
  const sets =
    data.results ??
    (comparison && second ? [space, second] : [space]).map((index) =>
      matchIndex(index, origin, query, data.filter),
    )
  return (
    <>
      <Heading label={comparison ? 'Compare · Separate rankings' : 'Search'} title="Search results">
        “{query}”{data.filter ? ' · ' + data.filter : ''}
      </Heading>
      <button className="ma-secondary" onClick={edit}>
        <Pencil />
        Edit search
      </button>
      {comparison && (
        <Message icon={Columns2}>
          Scores apply within each index. Choose one workspace before asking a question.
        </Message>
      )}
      {sets.map(({ space: name, hits }) => (
        <section className="ma-stack" key={name}>
          <div className="mw-section">
            <h3>{name}</h3>
            <small>
              {hits.length} {hits.length === 1 ? 'passage' : 'passages'}
            </small>
          </div>
          {!hits.length && <p>No matches in this index.</p>}
          {[...new Set(hits.map((hit) => hit.file))].map((file, i) => {
            const items = hits.filter((hit) => hit.file === file)
            return (
              <div key={file} className="ma-card mw-file">
                <Line
                  icon={FileText}
                  title={file}
                  detail={'Source ' + (i + 1) + (browser ? '' : ' · ' + items[0].source)}
                />
                {items.map((hit) => (
                  <button
                    className="mw-hit"
                    key={hit.lines}
                    aria-haspopup="dialog"
                    onClick={() => {
                      update({
                        query,
                        results: sets,
                        passage: hit,
                        fromHome: false,
                        opened: hit.space === space ? hit : data.opened,
                        compare: comparison ? sets[1]?.space : undefined,
                      })
                      sheet({ kind: 'passage', hit, cited: false })
                    }}
                  >
                    <span className="mw-section">
                      <b>Lines {hit.lines}</b>
                      <small>
                        Rank {hits.indexOf(hit) + 1} · Score {hit.score.toFixed(2)}
                      </small>
                    </span>
                    <span>{hit.excerpt}</span>
                    <span className="mw-caption">
                      Open passage <ChevronRight />
                    </span>
                  </button>
                ))}
              </div>
            )
          })}
        </section>
      ))}
      <small>Source numbers last for this search only.</small>
    </>
  )
}

function PassageView({
  view,
  hit,
  cited = false,
  inSheet = false,
}: {
  view: View
  hit: Passage
  cited?: boolean
  inSheet?: boolean
}) {
  const { state, browser, data, update, open, space, origin } = view
  const [verified, setVerified] = useState(cited || state === 'Verified citation')
  const [handoff, setHandoff] = useState(false)
  const compare = !cited && !!data.compare
  const fromHome = !inSheet && data.fromHome
  const missing = state === 'Missing revision'
  const changed = state === 'Changed digest'
  const denied =
    state === 'Denied' ||
    !availableIndexes(browser, view.current).includes(hit.space) ||
    (hit.space !== space && (!compare || hit.space !== data.compare))
  const unavailable = state === 'Unavailable'
  if (changed || denied || unavailable)
    return (
      <Outcome
        title={changed ? 'Source changed' : denied ? 'Access revoked' : 'Passage unavailable'}
        action="Search again"
        next={() => open('app-search', 'Blank')}
      >
        {changed
          ? 'The content no longer matches the cited revision. Review fresh evidence before continuing.'
          : 'This excerpt is hidden. Check the source and your access before trying again.'}
      </Outcome>
    )
  return (
    <div className="ma-stack">
      {inSheet ? (
        <h3 id="mp-caption">{cited ? 'Cited passage' : 'Source passage'}</h3>
      ) : (
        <Heading label={hit.space} title="Source passage" />
      )}
      <div className="mw-surface">
        <Line icon={FileText} title={hit.file} detail={hit.space + ' · Lines ' + hit.lines} />
        <blockquote className="mw-quote">{hit.excerpt}</blockquote>
        <small>
          {browser
            ? 'Match score ' + hit.score.toFixed(2)
            : hit.source + ' · ' + (verified ? 'Revision ' + hit.revision : 'Revision not supplied')}
        </small>
      </div>
      {!browser && (
        <>
          {missing ? (
            <Message warn>
              The exact revision is missing. You can read this returned excerpt, but cannot attach it as
              verified evidence.
            </Message>
          ) : verified ? (
            <Message icon={ShieldCheck}>
              Location, revision and content match. Access checked for {hit.space}.
            </Message>
          ) : (
            <button className="ma-secondary" onClick={() => setVerified(true)}>
              <ShieldCheck />
              Check revision
            </button>
          )}
          {compare ? (
            <button
              className="ma-secondary"
              onClick={() => {
                update({ compare: undefined, results: undefined, passage: undefined, query: '' })
                open('app-spaces')
              }}
            >
              Choose one workspace
            </button>
          ) : (
            !cited &&
            verified &&
            hit.space === space && (
              <button
                className="ma-primary"
                onClick={() => {
                  update({
                    evidence: hit,
                    prompt: 'What does this passage say?',
                    turns: [],
                    compare: undefined,
                  })
                  open('app-ask', 'Blank')
                }}
              >
                <MessageCircle />
                Ask about this passage
              </button>
            )
          )}
          {verified &&
            (handoff ? (
              <Message icon={Monitor}>
                Desktop handoff prepared for {hit.space} on <Origin value={origin} />. Open the original there
                after a fresh access check.
              </Message>
            ) : (
              <button className="ma-secondary" onClick={() => setHandoff(true)}>
                <Monitor />
                Prepare desktop handoff
              </button>
            ))}
        </>
      )}
      {inSheet && !cited && (
        <button
          className="ma-link"
          onClick={() => {
            update({ passage: hit, fromHome: false })
            open('app-passage', browser ? 'Browser' : verified ? 'Verified citation' : 'Match')
          }}
        >
          View full passage
          <ArrowUpRight />
        </button>
      )}
      {!inSheet && (
        <button
          className="ma-link"
          onClick={() =>
            fromHome
              ? open('app-home')
              : open('app-results', browser ? 'Browser' : compare ? 'Two lists' : 'Hits')
          }
        >
          {fromHome ? 'Back to Home' : 'Back to results'}
        </button>
      )}
    </div>
  )
}

function sampleTurn({ sample }: View): Turn {
  return { question: sample.question, claims: sample.claims, citations: sample.hits.slice(0, 2) }
}
function followUp({ sample }: View): Turn {
  return { question: 'What should I check next?', claims: [sample.claims[1]], citations: [sample.hits[1]] }
}

function Ask(view: View) {
  const { data, space, sample, state, update, show, open, sheet } = view
  const busy = state === 'In progress'
  const degraded = state === 'Retrieval only' || state === 'No provider'
  const missing = state === 'Missing citation'
  const cancelled = state === 'Cancel' || state === 'Late reply'
  const previous = state === 'Follow-up' ? [sampleTurn(view), followUp(view)] : [sampleTurn(view)]
  const turns = state === 'Cited' || state === 'Follow-up' ? (data.turns.length ? data.turns : previous) : []
  const [input, setInput] = useState(data.prompt ?? '')
  const question = data.pending ?? sample.question
  function finish() {
    const attached = data.evidence
    const onTopic = sample.keywords.some((word) => question.toLowerCase().includes(word))
    const follow = data.turns.length > 0
    const related = follow && /\b(then|after|next|more|check|that|this)\b/i.test(question)
    if (!attached && !onTopic && !related) {
      update({ pending: undefined, prompt: question })
      show('Missing citation')
      return
    }
    const prior = data.turns.at(-1)
    const answer: Turn = attached
      ? { question, claims: [attached.excerpt], citations: [attached] }
      : related && prior
        ? { question, claims: prior.claims.slice(-1), citations: prior.citations.slice(-1) }
        : { ...sampleTurn(view), question }
    // Follow-ups share the opening turn with their thread. A new question
    // always gets its own entry, even when two prompts have identical text.
    const completed = [...data.turns, answer]
    const history = [completed, ...(data.history ?? []).filter((thread) => thread[0] !== completed[0])]
    update({ turns: completed, history, pending: undefined, evidence: undefined, prompt: undefined })
    show(follow ? 'Follow-up' : 'Cited')
  }
  // Only a submitted fixture completes automatically. Leaving this turn, cancelling
  // or switching scope disposes of the timer before it can publish a stale reply.
  useEffect(() => {
    if (!busy || !data.pending) return
    const timer = setTimeout(finish, 2200)
    return () => clearTimeout(timer)
  }, [busy, data.pending, space])
  function send() {
    if (!input.trim() || busy || degraded) return
    update({ pending: input.trim(), turns, prompt: undefined })
    show('In progress')
  }
  return (
    <>
      <div className="mw-section">
        <Heading label="One workspace" title="Ask" />
        <button className="ma-link" onClick={() => open('app-history')}>
          <History />
          History
        </button>
      </div>
      {busy ? (
        <div className="ma-stack">
          <div className="mw-question">{question}</div>
          <Message icon={Clock3}>Checking sources in {space}…</Message>
          <button
            className="ma-secondary"
            onClick={() => {
              update({ pending: undefined, prompt: undefined, evidence: undefined })
              show('Cancel')
            }}
          >
            <Square />
            Cancel answer
          </button>
          <button className="ma-link" onClick={finish}>
            Show answer
          </button>
        </div>
      ) : degraded ? (
        <>
          <Message warn>
            {state === 'No provider' ? 'No model provider is configured.' : 'The model is unavailable.'}{' '}
            Retrieval only. No answer was generated.
          </Message>
          <div className="ma-card">
            <Row
              icon={FileText}
              title={sample.hits[0].file}
              detail="Keyword match"
              run={() => sheet({ kind: 'passage', hit: sample.hits[0], cited: false })}
            />
          </div>
          <button className="ma-primary" onClick={() => open('app-search', 'Single')}>
            <Search />
            Use keyword search
          </button>
        </>
      ) : (
        <>
          {cancelled && (
            <Message>
              {state === 'Late reply'
                ? 'A late reply was ignored. Nothing was added to this workspace.'
                : 'Answer cancelled. No answer was saved.'}
            </Message>
          )}
          {missing && (
            <Message warn>
              Evidence is missing for this question. There is no verified answer to show.
            </Message>
          )}
          {turns.map((turn, i) => (
            <article className="ma-stack" key={i}>
              <div className="mw-question">{turn.question}</div>
              <div className="ma-kicker">
                <MessageCircle />
                Cited answer
              </div>
              {turn.claims.map((text, n) => (
                <div className="mw-claim" key={n}>
                  <span>{text}</span>
                  <button
                    className="mw-cite"
                    aria-label={'Citation ' + (n + 1) + ' · ' + turn.citations[n].file}
                    aria-haspopup="dialog"
                    onClick={() => sheet({ kind: 'passage', hit: turn.citations[n], cited: true })}
                  >
                    {n + 1}
                  </button>
                </div>
              ))}
              <div className="ma-card">
                {turn.citations.map((hit, n) => (
                  <Row
                    key={hit.file}
                    icon={sourceIcons[hit.source]}
                    title={n + 1 + ' · ' + hit.file}
                    detail={hit.source + ' · Lines ' + hit.lines}
                    run={() => sheet({ kind: 'passage', hit, cited: true })}
                  />
                ))}
              </div>
              {space !== 'Personal' && (
                <button
                  className="ma-link"
                  onClick={() => {
                    if (data.checkingReceipt) return open('app-note', 'Outcome unknown')
                    stageDraft(view, {
                      title: turn.question,
                      text: turn.claims[0],
                      evidence: turn.citations[0],
                    })
                    open('app-note', 'Review')
                  }}
                >
                  <Bookmark />
                  {data.checkingReceipt ? 'Check publication status' : 'Review as note'}
                </button>
              )}
            </article>
          ))}
          {data.evidence && (
            <Message icon={ShieldCheck}>
              Checked · {format(data.evidence)} · {data.evidence.revision}
            </Message>
          )}
          <form
            className="ma-stack"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <label>
              {turns.length ? 'Follow-up question' : 'Question'}
              <textarea
                autoComplete="off"
                placeholder={'Ask in ' + space}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send()
                  }
                }}
              />
            </label>
            <button className="ma-primary" disabled={!input.trim()}>
              <Send />
              {turns.length ? 'Send follow-up' : 'Send question'}
            </button>
          </form>
          {!turns.length && !data.evidence && (
            <button className="ma-option" onClick={() => setInput(sample.question)}>
              {sample.question}
            </button>
          )}
        </>
      )}
    </>
  )
}
function HistoryList(view: View) {
  const { state, data, open, update } = view
  if (state === 'Withdrawn thread')
    return (
      <Outcome title="Thread no longer available" action="Back to Ask" next={() => open('app-ask', 'Blank')}>
        Access changed. Previous turns and evidence have been removed.
      </Outcome>
    )
  if (state === 'None' || data.history?.length === 0)
    return (
      <Outcome
        title="No questions yet"
        icon={History}
        action="Ask a question"
        next={() => open('app-ask', 'Blank')}
      >
        Start a question in this workspace.
      </Outcome>
    )
  const threads = data.history ?? [data.turns.length ? data.turns : [sampleTurn(view), followUp(view)]]
  const degraded = state === 'Degraded turn'
  return (
    <>
      <Heading label="Ask" title="History">
        Questions and follow-ups in this workspace.
      </Heading>
      {threads.map((current, i) => (
        <article key={i} className="ma-card">
          <Row
            icon={MessageCircle}
            title={current[0].question}
            detail={
              degraded
                ? 'Retrieval only · No generated answer'
                : current.length + (current.length === 1 ? ' turn' : ' turns') + ' · 09:35 UTC'
            }
            run={() => reopenThread(view, current, degraded)}
          />
          <div className="mw-thread ma-stack">
            <h3>{degraded ? 'Retrieval only' : 'Questions in order'}</h3>
            {current.map((turn, i) => (
              <p key={i}>
                {i + 1}. {turn.question}
              </p>
            ))}
          </div>
        </article>
      ))}
      <button
        className="ma-secondary"
        onClick={() => {
          update({ turns: [], history: threads, prompt: undefined, evidence: undefined })
          open('app-ask', 'Blank')
        }}
      >
        <Plus />
        New question
      </button>
    </>
  )
}

function Sources({ state, open, update }: View) {
  if (state === 'Empty')
    return (
      <Outcome
        title="No sources available"
        icon={Database}
        action="Check again"
        next={() => open('app-sources')}
      >
        Ask the owner to connect a source from the desktop.
      </Outcome>
    )
  const partial = state === 'Partial',
    stale = state === 'Stale',
    down = state === 'Disconnected',
    indexing = state === 'Indexing'
  return (
    <>
      <Heading label="Workspace" title="Sources">
        Check the last index update before searching.
      </Heading>
      {partial && (
        <Message warn>
          Only part of the source list is available. Hidden sources are excluded from this count.
        </Message>
      )}
      {(partial ? sources.slice(0, 1) : sources).map((source, i) => {
        const status =
          i === 1 && indexing
            ? 'Indexing'
            : i === 0 && down
              ? 'Disconnected'
              : i === 0 && stale
                ? 'Stale'
                : 'Current'
        return (
          <div className="ma-card" key={source}>
            <Row
              icon={sourceIcons[source]}
              title={source}
              detail={
                status === 'Disconnected'
                  ? 'Last check failed'
                  : status === 'Stale'
                    ? 'Last indexed Monday'
                    : i
                      ? 'Indexed 09:12 UTC'
                      : 'Indexed 09:35 UTC'
              }
              badge={status}
              run={() => {
                update({ source })
                open(
                  'app-source',
                  status === 'Disconnected'
                    ? 'Failed check'
                    : status === 'Stale'
                      ? 'Outdated'
                      : status === 'Indexing' || partial
                        ? 'Limited'
                        : 'Ready',
                )
              }}
            />
          </div>
        )
      })}
      <Message icon={Monitor}>Manage connections, credentials and indexing on the desktop.</Message>
      <button className="ma-link" onClick={() => open('app-skills')}>
        <Workflow />
        Browse skills
      </button>
    </>
  )
}
function SourceDetails({ state, space, open, data, update, sample }: View) {
  const source = data.source ?? 'Confluence'
  const failed = state === 'Failed check',
    limited = state === 'Limited',
    unavailable = state === 'Filter unavailable'
  return (
    <>
      <Heading label="Source details" title={source}>
        {space} · {source === 'GitHub' ? 'Repository documents' : 'Published pages'}
      </Heading>
      {failed ? (
        <Message warn>
          Last check failed. Source coverage is unavailable. Ask the desktop owner to check the connection.
        </Message>
      ) : (
        <>
          <div className="mw-surface">
            <Line
              icon={sourceIcons[source]}
              title={
                state === 'Outdated'
                  ? 'Index may be outdated'
                  : limited
                    ? 'Partial coverage'
                    : 'Ready to search'
              }
              detail={state === 'Outdated' ? 'Last checked Monday' : 'Last checked 09:38 UTC'}
            />
            <h3>Included</h3>
            {sample.hits
              .filter((hit) => hit.source === source)
              .map((hit) => hit.file)
              .filter((file, i, a) => a.indexOf(file) === i)
              .map((file) => (
                <p key={file}>{file}</p>
              ))}
            <h3>Excluded</h3>
            <p>
              {source === 'GitHub'
                ? 'Private forks and unmerged changes'
                : 'Restricted pages and unpublished drafts'}
            </p>
          </div>
          {limited && <Message warn>Indexing is incomplete. Results may omit recent changes.</Message>}
          {unavailable ? (
            <Message warn>Source filtering is unavailable. A broader search requires a new choice.</Message>
          ) : (
            <button
              className="ma-primary"
              onClick={() => {
                update({
                  filter: source,
                  compare: undefined,
                  query: '',
                  passage: undefined,
                  results: undefined,
                })
                open('app-search', 'Filtered')
              }}
            >
              <Filter />
              Search {source}
            </button>
          )}
        </>
      )}
      <button className="ma-link" onClick={() => open('app-sources')}>
        Back to sources
      </button>
    </>
  )
}
function Skills({ state, sample, open, sheet }: View) {
  const restricted = state === 'Restricted'
  if (state === 'None' || restricted)
    return (
      <Outcome
        icon={Workflow}
        title={restricted ? 'Skill restricted' : 'No skills available'}
        action="Return to sources"
        next={() => open('app-sources')}
      >
        {restricted
          ? 'This workspace cannot read that playbook. Its contents are hidden.'
          : 'The owner can make a playbook available from the desktop.'}
      </Outcome>
    )
  return (
    <>
      <Heading label="Workspace" title="Skills">
        Read the current instructions for this workspace.
      </Heading>
      {state === 'Version changed' && (
        <Message warn>
          Version 3 replaced version 2. Review the new instructions before referring to them.
        </Message>
      )}
      <div className="ma-card">
        <Row
          icon={Workflow}
          title={sample.skill}
          detail={'Read only · Version ' + (state === 'Version changed' ? 3 : 2)}
          run={() => sheet({ kind: 'skill' })}
        />
      </div>
      <small>Editing, installing and activating skills stay on the desktop.</small>
    </>
  )
}

function suggested({ sample }: View): Draft {
  return { title: sample.note, text: sample.claims[0], evidence: sample.hits[0] }
}
function savedNotes(view: View): Draft[] {
  const { published, otherSaved } = view.data
  const initial = { title: view.sample.topic + ' checklist', text: view.sample.claims[1] }
  return published ? [published, ...(otherSaved ?? [initial])] : [initial]
}
function drafts(view: View): Draft[] {
  const { draft, otherDrafts, discarded, published } = view.data
  const active = draft ?? (!discarded && !published ? suggested(view) : undefined)
  return active ? [active, ...(otherDrafts ?? [])] : (otherDrafts ?? [])
}
function stageDraft(view: View, draft: Draft, existing = drafts(view)) {
  view.update({ draft, otherDrafts: existing.filter((item) => item !== draft), discarded: false })
}
function publish(view: View, draft: Draft) {
  // A matched receipt and a successful submission both consume the same candidate.
  view.update({
    published: draft,
    otherSaved: view.data.retracted ? [] : savedNotes(view),
    selectedSaved: draft,
    draft: undefined,
    discarded: true,
    checkingReceipt: false,
    retracted: false,
    receiptCount: (view.data.receiptCount ?? 0) + 1,
  })
  view.show('Receipt')
}
function receipt(number: number) {
  return 'DEMO-NOTE-' + String(7 + number).padStart(2, '0')
}
function Memory(view: View) {
  const { data, update, space, open, state, sheet } = view
  const empty = state === 'Empty',
    privateSpace = space === 'Personal'
  const retracted = state === 'Retracted' || data.retracted
  const candidates = drafts(view)
  return (
    <>
      <Heading label={space} title="Memory">
        Only saved workspace notes can be recalled.
      </Heading>
      {state === 'List limit reached' && (
        <Message warn>List limit reached. Older notes may be missing.</Message>
      )}
      <div className="mw-section">
        <h3>Saved</h3>
        <span className="ma-badge">{privateSpace ? 'Hosted' : 'Shared'}</span>
      </div>
      {retracted ? (
        <Message warn>The owner retracted a note. Its text was removed from this device.</Message>
      ) : empty || state === 'Drafts' ? (
        <p>No saved workspace notes.</p>
      ) : (
        <div className="ma-card">
          {savedNotes(view).map((saved, i) => (
            <Row
              key={i}
              icon={Bookmark}
              title={saved.title}
              detail="Saved workspace note"
              run={() => {
                update({ selectedSaved: saved })
                open('app-note', 'Saved')
              }}
            />
          ))}
        </div>
      )}
      {privateSpace ? (
        <Message icon={LockKeyhole}>
          Hosted Personal is read-only. Nothing on this phone is added automatically.
        </Message>
      ) : (
        <>
          <h3>For review</h3>
          {data.checkingReceipt ? (
            <button className="ma-secondary" onClick={() => open('app-note', 'Outcome unknown')}>
              Check publication status
            </button>
          ) : candidates.length && !empty ? (
            <div className="ma-card">
              {candidates.map((candidate, i) => (
                <Row
                  key={i}
                  icon={NotebookPen}
                  title={candidate.title || 'Untitled draft'}
                  detail="Your draft · Excluded from recall"
                  run={() => {
                    stageDraft(view, candidate, candidates)
                    open('app-note', 'Review')
                  }}
                />
              ))}
            </div>
          ) : (
            <p>No drafts to review.</p>
          )}
          <button
            className="ma-primary"
            disabled={!!data.checkingReceipt}
            onClick={() => open('app-note', 'Blank')}
          >
            <Plus />
            New note
          </button>
        </>
      )}
      <div className="mw-private">
        <Row
          icon={Smartphone}
          title="On this phone"
          detail="Private notes · Never synced"
          run={() => sheet({ kind: 'private' })}
        />
      </div>
      <button className="ma-link" onClick={() => open('app-sync')}>
        <RefreshCcw />
        Sync status
      </button>
    </>
  )
}

function Note(view: View) {
  const { data, update, space, origin, session, state, show, sheet, open } = view
  const draft = data.draft ?? suggested(view)
  const [title, setTitle] = useState(state === 'Blank' ? '' : draft.title)
  const [text, setText] = useState(state === 'Blank' ? '' : draft.text)
  const saved = state === 'Saved'
  const allowed = isPermittedAdmin(session) && !data.checkingReceipt && state !== 'Publish blocked'
  const admin = view.current?.roles[space] === 'Admin'
  const exit = () => open('app-memory')
  if (saved) {
    if (data.retracted)
      return (
        <Outcome title="Note retracted" action="Back to memory" next={exit}>
          The previous text is no longer available.
        </Outcome>
      )
    const note = data.selectedSaved ?? savedNotes(view)[0]
    return (
      <>
        <Heading label="Saved memory" title={note.title}>
          {space} · {space === 'Personal' ? 'Hosted' : 'Shared'}
        </Heading>
        <div className="mw-surface">
          <p>{note.text}</p>
        </div>
        <button className="ma-secondary" onClick={exit}>
          Back to memory
        </button>
      </>
    )
  }
  if (space === 'Personal')
    return (
      <Outcome icon={LockKeyhole} title="Hosted Personal is read-only" action="Back to memory" next={exit}>
        Private notes stay on this phone.
      </Outcome>
    )
  if (state === 'Outcome unknown' || data.checkingReceipt)
    return (
      <>
        <Heading label="Publication" title="Outcome unknown">
          The reply was lost. Check this request before trying to publish anything else.
        </Heading>
        <div className="ma-card">
          <Line
            icon={Clock3}
            title={receipt((data.receiptCount ?? 0) + 1)}
            detail="Awaiting the server receipt"
          />
        </div>
        <button className="ma-primary" onClick={() => publish(view, draft)}>
          <RefreshCcw />
          Check receipt
        </button>
      </>
    )
  if (state === 'Receipt')
    return (
      <Outcome
        icon={CircleCheck}
        success
        title="Note published"
        action="View saved note"
        next={() => show('Saved')}
      >
        Receipt {receipt(data.receiptCount ?? 1)} · One confirmed change in {space}.
      </Outcome>
    )
  if (state === 'Changed revision')
    return (
      <Outcome
        title="Revision changed"
        action="Review latest version"
        next={() => {
          update({ draft: suggested(view) })
          show('Review')
        }}
      >
        Publication stopped. Check the new evidence and audience before accepting.
      </Outcome>
    )
  if (state === 'Discard')
    return (
      <>
        <Heading label="Your draft" title="Discard this draft?">
          Only your unpublished changes will be removed.
        </Heading>
        <button
          className="ma-primary"
          onClick={() => {
            update({ draft: undefined, discarded: true })
            exit()
          }}
        >
          <Trash2 />
          Confirm discard
        </button>
        <button className="ma-link" onClick={() => show('Review')}>
          Keep draft
        </button>
      </>
    )
  if (state === 'Blank' || state === 'Edited')
    return (
      <>
        <Heading label="Your draft" title={state === 'Blank' ? 'New note' : 'Edit note'}>
          Review the audience before sharing. Drafts stay out of recall.
        </Heading>
        <form
          className="ma-stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim() || !text.trim()) return
            stageDraft(
              view,
              {
                title: title.trim(),
                text: text.trim(),
                evidence: state === 'Edited' ? draft.evidence : undefined,
              },
              state === 'Edited' ? (data.otherDrafts ?? []) : drafts(view),
            )
            show('Review')
          }}
        >
          <label>
            Note title
            <input autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Note text
            <textarea rows={5} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <small>{text.length} / 500 · Only you until publication</small>
          <button className="ma-primary" disabled={!title.trim() || !text.trim()}>
            {state === 'Blank' ? 'Propose note' : 'Review draft'}
            <ArrowRight />
          </button>
          <button className="ma-link" type="button" onClick={exit}>
            Cancel
          </button>
        </form>
      </>
    )
  if (!data.draft && data.discarded)
    return (
      <Outcome icon={Bookmark} title="Review finished" action="Back to memory" next={exit}>
        Choose another draft or start a new note.
      </Outcome>
    )
  return (
    <>
      <Heading label="Memory · Draft" title="Review note">
        Excluded from recall until publication.
      </Heading>
      <div className="mw-surface">
        <h3>{draft.title}</h3>
        <p>{draft.text}</p>
        {draft.evidence ? (
          <button
            className="ma-link mw-evidence"
            onClick={() => sheet({ kind: 'passage', hit: draft.evidence!, cited: true })}
          >
            <ShieldCheck />
            {format(draft.evidence)} · {draft.evidence.revision}
          </button>
        ) : (
          <small>Typed on this phone · No source attached</small>
        )}
      </div>
      <div className="ma-card">
        <Line icon={Server} title={origin} detail={space} />
        <Line icon={Layers3} title={'All ' + space + ' members'} detail="Audience after publication" />
      </div>
      {allowed ? (
        <button
          className="ma-primary"
          disabled={!draft.text.trim() || !draft.title.trim()}
          onClick={() => sheet({ kind: 'publish', draft })}
        >
          <Check />
          Publish to {space}
        </button>
      ) : (
        <Message icon={LockKeyhole}>
          {admin
            ? 'Publishing is blocked by this device grant.'
            : 'Only a permitted admin can publish. You can keep, edit or discard your draft.'}
        </Message>
      )}
      <div className="mw-pair">
        <button className="ma-secondary" onClick={() => show('Edited')}>
          <Pencil />
          Edit draft
        </button>
        <button className="ma-secondary" onClick={() => show('Discard')}>
          <Trash2 />
          Discard draft
        </button>
      </div>
      <button
        className="ma-link"
        onClick={() => {
          update({ draft, discarded: false })
          exit()
        }}
      >
        Keep as draft
      </button>
    </>
  )
}

function Sync({ data, update, space, open, show, state, session }: View) {
  const cache = reviewFor(session)
  const paused = state === 'Interrupted',
    busy = state === 'Reconnecting',
    more = state === 'More pages'
  const conflict = state === 'Conflict',
    removed = state === 'Retracted'
  return (
    <>
      <Heading label={space} title="Sync status">
        Only complete pages move the last successful update forward.
      </Heading>
      <div className="mw-surface">
        <Line
          icon={RefreshCcw}
          title={
            busy
              ? 'Checking access'
              : paused
                ? 'Refresh interrupted'
                : more
                  ? 'More pages available'
                  : 'Last complete refresh'
          }
          detail={data.pageComplete ? '09:42 UTC' : '09:38 UTC'}
        />
        <div className="mw-progress" aria-hidden="true">
          <i />
          <i />
          <i data-pending={paused || more || busy} />
        </div>
        <p>
          {more
            ? 'More changes are waiting on the server.'
            : paused
              ? 'Page incomplete. Retry from the last complete page.'
              : busy
                ? 'Checking this grant and workspace before resuming.'
                : 'All returned changes accounted for.'}
        </p>
      </div>
      {removed && <Message warn>A retracted record was removed from memory and recall.</Message>}
      {conflict && (
        <div className="mw-surface">
          <h3>Conflict · Both versions preserved</h3>
          <Line icon={GitBranch} title="Earlier revision · 4" detail="Original retained" />
          <Line
            icon={GitBranch}
            title="Superseding revision · 5"
            detail="Review the differences on desktop"
          />
          <Message>No local overwrite. Resolve the conflicting edit on the desktop.</Message>
        </div>
      )}
      <div className="ma-card">
        <Line
          icon={Clock3}
          title="Pending changes"
          detail={data.checkingReceipt ? 'One publication awaiting a receipt' : 'No queued writes'}
        />
        <Line icon={Smartphone} title="Stays on this phone" detail="Private notes and unsubmitted edits" />
        <Line
          icon={LockKeyhole}
          title={
            cache.cache === 'available'
              ? 'Available until ' + cacheDeadline(cache.minutes)
              : cache.cache === 'empty'
                ? 'Offline cache empty'
                : 'Offline cache off'
          }
          detail="No evidence or pending decisions stored"
        />
      </div>
      {!conflict && (
        <button
          className="ma-secondary"
          onClick={() => {
            if (paused || (!busy && !more)) show('Reconnecting')
            else {
              update({ pageComplete: true })
              show('Current')
            }
          }}
        >
          <RefreshCcw />
          {more ? 'Get next page' : paused ? 'Retry last page' : busy ? 'Finish refresh' : 'Refresh'}
        </button>
      )}
      {data.checkingReceipt && (
        <button className="ma-link" onClick={() => open('app-note', 'Outcome unknown')}>
          Check receipt
        </button>
      )}
      <button className="ma-link" onClick={() => open('app-devices')}>
        Devices
        <ChevronRight />
      </button>
    </>
  )
}

function PrivateNote({ view, close }: { view: View; close: () => void }) {
  const { session, save } = view
  const [text, setText] = useState(session.privateText)
  const [saved, setSaved] = useState(false)
  return (
    <div className="ma-stack">
      <h3 id="mp-caption">On this phone</h3>
      <Message icon={LockKeyhole}>
        Private to this device. Never synced, published or used in workspace answers. Reload clears the
        sample.
      </Message>
      <label>
        Private note
        <textarea
          rows={4}
          value={text}
          maxLength={500}
          onChange={(e) => {
            setText(e.target.value)
            setSaved(false)
          }}
        />
      </label>
      {saved && <Message>Saved on this phone only.</Message>}
      <button
        className="ma-secondary"
        disabled={!text.trim() || saved}
        onClick={() => {
          save({ ...session, privateText: text.trim() })
          setSaved(true)
        }}
      >
        Keep on this phone
      </button>
      <button className="ma-link" onClick={close}>
        Done
      </button>
    </div>
  )
}

export function WorkspaceDetail({
  detail,
  close,
  ...props
}: WorkspaceProps & { detail: WorkspaceSheet; close: () => void }) {
  const view = context(props)
  const { session, space, origin, data, sample, state } = view
  if (detail.kind === 'passage')
    return <PassageView view={view} hit={detail.hit} cited={detail.cited} inSheet />
  if (detail.kind === 'private') return <PrivateNote view={view} close={close} />
  if (detail.kind === 'skill')
    return (
      <div className="ma-stack">
        <h3 id="mp-caption">{sample.skill}</h3>
        <small>Version {state === 'Version changed' ? 3 : 2} · Read only</small>
        <p>
          Check the source date, separate confirmed details from open questions and include the original
          evidence.
        </p>
        {state === 'Version changed' && (
          <Message>New in this version · Include the date of the last source check.</Message>
        )}
        <button className="ma-link" onClick={close}>
          Done
        </button>
      </div>
    )
  if (detail.kind === 'publish') {
    const { draft } = detail
    const allowed =
      isPermittedAdmin(session) &&
      state === 'Review' &&
      !data.checkingReceipt &&
      (!data.draft || data.draft === draft)
    return (
      <div className="ma-stack">
        <h3 id="mp-caption">Publish shared note?</h3>
        <div className="mw-surface">
          <b>{draft.title}</b>
          <p>{draft.text}</p>
          {draft.evidence && (
            <small>
              {format(draft.evidence)} · {draft.evidence.revision}
            </small>
          )}
        </div>
        <Message icon={ShieldCheck}>
          All {space} members on <Origin value={origin} /> can read this text after publication.
        </Message>
        <button
          className="ma-primary"
          disabled={!allowed}
          onClick={() => {
            if (!allowed) return
            publish(view, draft)
          }}
        >
          Confirm publication
        </button>
        <button className="ma-link" onClick={close}>
          Cancel
        </button>
      </div>
    )
  }
}
export function Workspace(props: WorkspaceProps) {
  const view = context(props)
  const { page, state, open, data, sample } = view
  if (state === 'Loading')
    return (
      <Outcome icon={Clock3} title="Checking access" action="Show result" next={() => open(page)}>
        Waiting for a fresh check before showing workspace details.
      </Outcome>
    )
  if (state === 'Offline') return <Offline {...view} />
  switch (page) {
    case 'app-home':
      return <Home {...view} />
    case 'app-search':
      return <SearchForm {...view} />
    case 'app-results':
      return <Results {...view} />
    case 'app-passage':
      return <PassageView view={view} hit={data.passage ?? sample.hits[0]} />
    case 'app-ask':
      return <Ask {...view} />
    case 'app-history':
      return <HistoryList {...view} />
    case 'app-sources':
      return <Sources {...view} />
    case 'app-source':
      return <SourceDetails {...view} />
    case 'app-skills':
      return <Skills {...view} />
    case 'app-memory':
      return <Memory {...view} />
    case 'app-note':
      return <Note {...view} />
    case 'app-sync':
      return <Sync {...view} />
  }
}
