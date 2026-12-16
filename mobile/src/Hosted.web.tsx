import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Gateway, hostedRoute, initial, sourceKey, type Active, type Hit, type State } from './gateway'
import { ArrowRight, BookOpen, ChevronRight, LockKeyhole, LogOut, Moon, Search, Server, Sun } from './icons'
import { Mark, Orbit, brand, dark, useTheme } from './ui'
import { styles } from './hostedStyles'

// Finish clearing private DOM before the browser freezes the document.
const { flushSync } = require('react-dom') as { flushSync: (run: () => void) => void }

export const isHosted =
  typeof document !== 'undefined' &&
  hostedRoute(
    window.location,
    document.querySelector<HTMLMetaElement>('meta[name="contextdesk-companion"]')?.content,
  )

function Login({ client, state }: { client: Gateway; state: Extract<State, { stage: 'login' }> }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('code')
    if (!(input instanceof HTMLInputElement)) return
    const code = input.value
    input.value = ''
    void client.connect(code)
  }
  return (
    <section className="host-gate">
      <div className="host-hero">
        <div>
          <span className="host-kicker">PRIVATE GATEWAY</span>
          <h1>
            Open your
            <br />
            workspace
          </h1>
        </div>
        <Orbit size={124} />
      </div>
      <div className="host-line">
        <Server size={16} />
        <bdi>{location.host}</bdi>
      </div>
      <form id="login" onSubmit={submit} autoComplete="off">
        <label htmlFor="code">One-time code</label>
        <input
          autoFocus
          name="code"
          id="code"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="hint"
          placeholder="Paste your code"
        />
        <p id="hint">Use the 24-character code from your private server terminal within five minutes.</p>
        <button type="submit" className="host-primary">
          Sign in <ArrowRight size={18} />
        </button>
        <div role="status" id="notice">
          {state.message}
        </div>
      </form>
      {state.retry && (
        <button id="retry" className="host-retry" onClick={() => void client.connect()}>
          Check session again
        </button>
      )}
      <div className="host-note">
        <LockKeyhole size={18} />
        <div>
          <strong>Read-only session</strong>
          <p>Search your approved indexes and inspect the original passages. Sign out when you finish.</p>
        </div>
      </div>
    </section>
  )
}

function Passage({ hit, index, expanded }: { hit: Hit; index: number; expanded: boolean }) {
  const range =
    hit.start_line === hit.end_line
      ? 'Line ' + hit.start_line
      : 'Lines ' + hit.start_line + '–' + hit.end_line
  return (
    <details open={expanded}>
      <summary>
        <span className="host-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="host-origin">
          <bdi>{hit.path}</bdi>
          <small>{range}</small>
        </span>
        <ChevronRight size={17} />
      </summary>
      <blockquote>{hit.excerpt}</blockquote>
      <footer>
        <bdi>{hit.workspace_id}</bdi> · Source {hit.source} · Match score {hit.score.toFixed(3)}
      </footer>
    </details>
  )
}

function Results({ hits }: { hits: Hit[] }) {
  const [grouped, setGrouped] = useState(false)
  const groups = new Map<string, { hit: Hit; index: number }[]>()
  hits.forEach((hit, index) => {
    const key = grouped ? sourceKey(hit) : String(index)
    const rows = groups.get(key) ?? []
    rows.push({ hit, index })
    groups.set(key, rows)
  })
  return (
    <>
      <div className="host-toggle" role="group" aria-label="Group results by">
        <button id="passages" aria-pressed={!grouped} onClick={() => setGrouped(false)}>
          Passages
        </button>
        <button id="sources" aria-pressed={grouped} onClick={() => setGrouped(true)}>
          Sources
        </button>
      </div>
      <ol id="results">
        {[...groups].map(([key, rows]) => {
          const first = rows[0]!.hit
          return (
            <li key={key}>
              {grouped && (
                <h2>
                  <bdi>{first.workspace_id}</bdi> · <bdi>{first.path}</bdi> · Source {first.source}
                </h2>
              )}
              {rows.map(({ hit, index }) => (
                <Passage key={index} hit={hit} index={index} expanded={!grouped} />
              ))}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function SearchWorkspace({ state, client }: { state: Active; client: Gateway }) {
  const { session, space, compare, query, hits, status } = state
  const selected = [space, compare].map((id) => session.workspaces.find((w) => w.workspace_id === id))
  const expires = new Date(session.expiresAt)
  const roles =
    selected
      .map((w) => w?.role)
      .filter(Boolean)
      .join(' + ') || '—'
  return (
    <section id="workspace">
      <div className="host-line host-endpoint">
        <Server size={16} />
        <bdi id="upstream">{session.upstream}</bdi>
      </div>
      <h1>Search knowledge</h1>
      <div className="host-choices">
        <div>
          <label htmlFor="space">Workspace</label>
          <select
            id="space"
            value={space}
            disabled={!space}
            onChange={(e) => client.select(e.target.value)}
          >
            {session.workspaces.map((w) => (
              <option key={w.workspace_id} value={w.workspace_id}>
                {w.workspace_id}
              </option>
            ))}
          </select>
        </div>
        {session.workspaces.length > 1 && (
          <div>
            <label htmlFor="compare">Compare with</label>
            <select id="compare" value={compare} onChange={(e) => client.select(e.target.value, true)}>
              <option value="">None</option>
              {session.workspaces
                .filter((w) => w.workspace_id !== space)
                .map((w) => (
                  <option key={w.workspace_id} value={w.workspace_id}>
                    {w.workspace_id}
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>
      <div className="host-scope">
        <LockKeyhole size={15} />
        <span>
          Read-only · <span id="role">{roles}</span>
        </span>
      </div>
      <form
        id="search"
        autoComplete="off"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          void client.search()
        }}
      >
        <input
          type="search"
          aria-label="Search knowledge"
          id="query"
          disabled={!space}
          value={query}
          onChange={(e) => client.edit(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={512}
          placeholder="Enter keywords"
        />
        <button type="submit" className="host-primary" disabled={!space}>
          <Search size={17} />
          Search
        </button>
      </form>
      {space && (
        <p className="host-limit">
          {compare ? '6 per workspace · separate rankings' : 'Up to 12 passages'}
        </p>
      )}
      <div id="status" role="status">
        {status}
      </div>
      {hits.length ? (
        <Results hits={hits} />
      ) : (
        <>
          {!status && (
            <div className="host-empty">
              <BookOpen size={24} />
              <h2>Start with a keyword</h2>
              <p>Try a project name, an error message or a document title.</p>
            </div>
          )}
          <ol id="results" />
        </>
      )}
      <section className="host-session" aria-label="Browser session">
        <h2>Browser session</h2>
        <p>
          Gateway · <bdi>{location.host}</bdi>
        </p>
        <p>
          Workspace · <bdi id="scope">{[space, compare].filter(Boolean).join(' + ') || 'None'}</bdi>
        </p>
        <p>
          Expires ·{' '}
          <time id="expiry" dateTime={expires.toISOString()}>
            {expires.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </time>
        </p>
        <p>Changing either workspace clears this search. Signing out ends the session in all tabs.</p>
      </section>
    </section>
  )
}

export function Hosted({ toggleTheme }: { toggleTheme: () => void }) {
  const c = useTheme()
  const [state, setState] = useState<State>(initial)
  const [client, setClient] = useState<Gateway>()
  useEffect(() => {
    const channel =
      typeof BroadcastChannel === 'function' ? new BroadcastChannel('workspace-session') : null
    const api = new Gateway({
      request: window.fetch.bind(window),
      publish: setState,
      broadcast: (data) => channel?.postMessage(data),
      sessionChanged: (version) => window.dispatchEvent(new CustomEvent('cd-session', { detail: version })),
    })
    const hide = () => flushSync(() => api.hide())
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) void api.restore()
    }
    const revoke = () => flushSync(() => api.watchFailed())
    const visible = () => {
      if (!document.hidden) api.visible()
    }
    if (channel) channel.onmessage = (event) => api.receive(event.data)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', restore)
    window.addEventListener('cd-revoke', revoke)
    document.addEventListener('visibilitychange', visible)
    setClient(api)
    void api.connect()
    return () => {
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('cd-revoke', revoke)
      document.removeEventListener('visibilitychange', visible)
      channel?.close()
      api.hide()
    }
  }, [])
  const variables = Object.fromEntries(
    Object.entries(c).map(([key, value]) => ['--' + key, value]),
  ) as CSSProperties
  return (
    <div className="cd-hosted" style={{ ...variables, colorScheme: c === dark ? 'dark' : 'light' }}>
      <style>{styles}</style>
      <header>
        <Mark />
        <strong>{brand}</strong>
        <button
          className="host-theme"
          type="button"
          aria-label={c === dark ? 'Use light theme' : 'Use dark theme'}
          onClick={toggleTheme}
        >
          {c === dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        {state.stage === 'active' && (
          <button id="logout" onClick={() => void client?.logout()}>
            <LogOut size={16} />
            Sign out
          </button>
        )}
      </header>
      <main key={state.stage}>
        {state.stage === 'pending' && <p role="status">{state.message}</p>}
        {client && state.stage === 'login' && (
          <Login key={state.generation} client={client} state={state} />
        )}
        {client && state.stage === 'active' && <SearchWorkspace client={client} state={state} />}
      </main>
    </div>
  )
}
