// Web-only adapter for the gateway in web/server.mjs. Its HttpOnly cookie stays
// with the browser. The in-memory version fences requests to one session.
export function hostedRoute(
  location: Pick<Location, 'protocol' | 'hostname' | 'pathname'>,
  marker?: string | null,
) {
  return (
    marker === 'search-v1' &&
    location.pathname === '/companion/' &&
    (location.protocol === 'https:' || (location.protocol === 'http:' && location.hostname === '127.0.0.1'))
  )
}

type Workspace = { workspace_id: string; role: 'member' | 'admin' }
export type Hit = {
  workspace_id: string
  source: number
  path: string
  start_line: number
  end_line: number
  score: number
  excerpt: string
}
type Session = { version: string; expiresAt: number; workspaces: Workspace[]; upstream: string }
export type Active = {
  stage: 'active'
  session: Session
  space: string
  compare: string
  query: string
  hits: Hit[]
  status: string
}
export type State =
  | Active
  | { stage: 'pending'; message: string }
  | { stage: 'login'; message: string; retry: boolean; generation: number }

const ended = 'Your session ended. Sign in again.'
const unavailable = 'The server is unavailable. Try again shortly.'
const empty = { query: '', hits: [], status: '' }
const object = (val: unknown): val is Record<string, unknown> => typeof val === 'object' && !!val
const integer = (val: unknown): val is number => Number.isSafeInteger(val)

function sessionData(data: unknown): Session | undefined {
  if (
    !object(data) ||
    typeof data.version !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(data.version) ||
    !integer(data.expiresAt) ||
    !Number.isFinite(new Date(data.expiresAt).valueOf()) ||
    !Array.isArray(data.workspaces) ||
    typeof data.upstream !== 'string'
  )
    return
  try {
    const url = new URL(data.upstream)
    if (
      url.origin !== data.upstream ||
      !(url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === '127.0.0.1'))
    )
      return
  } catch {
    return
  }
  const workspaces: Workspace[] = []
  for (const row of data.workspaces) {
    if (
      !object(row) ||
      typeof row.workspace_id !== 'string' ||
      !row.workspace_id.trim() ||
      (row.role !== 'member' && row.role !== 'admin') ||
      workspaces.some((space) => space.workspace_id === row.workspace_id)
    )
      return
    workspaces.push({ workspace_id: row.workspace_id, role: row.role })
  }
  return { version: data.version, expiresAt: data.expiresAt, upstream: data.upstream, workspaces }
}

function passages(data: unknown, selected: string[]): Hit[] | undefined {
  if (!object(data) || !Array.isArray(data.hits) || data.hits.length > 12) return
  const hits: Hit[] = []
  for (const hit of data.hits) {
    if (!object(hit)) return
    const { workspace_id, source, path, start_line, end_line, score, excerpt } = hit
    if (
      typeof workspace_id !== 'string' ||
      !selected.includes(workspace_id) ||
      hits.filter((row) => row.workspace_id === workspace_id).length >= 12 / selected.length ||
      !integer(source) ||
      source < 1 ||
      typeof path !== 'string' ||
      !path ||
      path.length > 4096 ||
      /[\\/]/.test(path) ||
      !integer(start_line) ||
      start_line < 0 ||
      !integer(end_line) ||
      end_line < start_line ||
      typeof score !== 'number' ||
      !Number.isFinite(score) ||
      typeof excerpt !== 'string' ||
      Array.from(excerpt).length > 240
    )
      return
    hits.push({ workspace_id, source, path, start_line, end_line, score, excerpt })
  }
  return hits
}

export function sourceKey(hit: Hit) {
  return JSON.stringify([hit.workspace_id, hit.source])
}

export function resultStatus(hits: Hit[], selected: string[]) {
  const count = (n: number) => n + (n === 1 ? ' passage' : ' passages')
  if (selected.length === 2)
    return selected
      .map((id) => id + ' · ' + count(hits.filter((hit) => hit.workspace_id === id).length))
      .join('   /   ')
  const sources = new Set(hits.map(sourceKey)).size
  return hits.length
    ? count(hits.length) + ' across ' + sources + (sources === 1 ? ' source' : ' sources')
    : 'No matches. Try a shorter phrase or select another workspace.'
}

type Options = {
  request: typeof fetch
  publish: (state: State) => void
  broadcast: (data: 'changed' | { revoked: string }) => void
  sessionChanged: (version: string | null) => void
}
type ResponseData = { status: number; data: unknown }
export const initial: State = { stage: 'pending', message: 'Checking browser session…' }

export class Gateway {
  private state: State = initial
  private generation = 0
  private current?: AbortController
  private expiry?: ReturnType<typeof setTimeout>
  private suspendedVersion?: string
  private options: Options

  constructor(options: Options) {
    this.options = options
  }

  private update(state: State) {
    this.state = state
    this.options.publish(state)
  }

  private cancel() {
    this.current?.abort()
    this.current = undefined
  }

  private reset() {
    this.cancel()
    clearTimeout(this.expiry)
    this.suspendedVersion = undefined
    this.generation++
    this.state = initial
    this.options.sessionChanged(null)
  }

  hide() {
    const version = this.state.stage === 'active' ? this.state.session.version : undefined
    this.reset()
    this.suspendedVersion = version
    this.update(initial)
  }

  async restore() {
    // A different tab may now own the cookie. Never resume that session.
    const version = this.suspendedVersion
    if (!version) return this.login()
    await this.connect(undefined, version)
  }

  private login(message = '', retry = false) {
    this.reset()
    this.update({ stage: 'login', message, retry, generation: this.generation })
  }

  revoke() {
    this.login(ended)
  }

  watchFailed() {
    this.login('Session unavailable. Check your connection or sign in again.', true)
  }

  receive(message: unknown) {
    const version = this.state.stage === 'active' ? this.state.session.version : this.suspendedVersion
    if (message === 'changed' || (version && object(message) && message.revoked === version)) this.revoke()
  }

  private active() {
    if (this.state.stage !== 'active') return
    if (this.state.session.expiresAt > Date.now()) return this.state
    this.revoke()
  }

  private monitor() {
    clearTimeout(this.expiry)
    const state = this.active()
    if (state)
      this.expiry = setTimeout(
        () => this.monitor(),
        Math.min(2147483647, state.session.expiresAt - Date.now()),
      )
  }

  visible() {
    // The gateway's visibility guard checks the exact active version.
    this.monitor()
  }

  // Keep the identity check through body parsing. Invalidating a request also
  // fences late errors so they cannot clear a newer session or scope.
  private async send(
    path: 'session' | 'search',
    payload?: object,
    version?: string,
  ): Promise<ResponseData | undefined> {
    this.cancel()
    const request = new AbortController()
    this.current = request
    const timeout = setTimeout(() => request.abort(), 30000)
    const headers: Record<string, string> = { 'X-ContextDesk': 'web' }
    if (payload) headers['Content-Type'] = 'application/json'
    if (version) headers['X-Workspace-Session'] = version
    try {
      const response = await this.options.request('/api/' + path, {
        method: payload ? 'POST' : 'GET',
        headers,
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        signal: request.signal,
        body: JSON.stringify(payload),
      })
      if (this.current !== request) return
      const data = response.ok && response.status !== 204 ? await response.json() : null
      if (this.current === request) return { status: request.signal.aborted ? 0 : response.status, data }
    } catch {
      if (this.current === request) return { status: 0, data: null }
    } finally {
      clearTimeout(timeout)
      if (this.current === request) this.current = undefined
    }
  }

  async connect(code?: string, version?: string) {
    if (code !== undefined && !/^[A-Za-z0-9_-]{24}$/.test(code.trim()))
      return this.login('Enter a valid 24-character code.')
    this.reset()
    const generation = this.generation
    this.update(code ? { stage: 'pending', message: 'Signing in…' } : initial)
    const result = await this.send('session', code ? { code: code.trim() } : undefined, version)
    if (!result || generation !== this.generation) return
    if (version && [401, 403].includes(result.status)) return this.revoke()
    if (result.status === 401 && !code) return this.login()
    if ([400, 401, 403].includes(result.status)) return this.login('Sign-in failed. Request a new code.')
    const session = sessionData(result.data)
    if (result.status !== 200 || !session) return this.login(unavailable, !version)
    if ((version && session.version !== version) || session.expiresAt <= Date.now()) return this.revoke()
    if (code) this.options.broadcast('changed')
    const space = session.workspaces[0]?.workspace_id ?? ''
    this.update({
      stage: 'active',
      session,
      space,
      compare: '',
      ...empty,
      status: space ? '' : 'No workspaces available. Ask your administrator for access.',
    })
    this.options.sessionChanged(session.version)
    this.monitor()
  }

  async logout() {
    const version = this.active()?.session.version
    if (!version) return
    this.reset()
    const generation = this.generation
    this.update({ stage: 'pending', message: 'Signing out…' })
    this.options.broadcast('changed')
    const finish = (status: number) => {
      if (generation !== this.generation) return
      if (status === 204) return this.login('Signed out.')
      this.login(
        [401, 403].includes(status)
          ? ended
          : 'This tab was cleared. Server sign-out could not be confirmed. Close the browser.',
        true,
      )
    }
    // Time out the display only. Closing the page or replacing its session
    // must never cancel a request to revoke the previous cookie.
    const timeout = setTimeout(() => finish(0), 30000)
    try {
      const response = await this.options.request('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        keepalive: true,
        headers: {
          'X-ContextDesk': 'web',
          'X-Workspace-Session': version,
          'Content-Type': 'application/json',
        },
        body: '{}',
      })
      finish(response.status)
    } catch {
      finish(0)
    } finally {
      clearTimeout(timeout)
    }
  }

  select(id: string, comparison = false) {
    const state = this.active()
    if (!state) return
    this.cancel()
    if ((!comparison || id) && !state.session.workspaces.some((w) => w.workspace_id === id))
      return this.revoke()
    if (comparison && id === state.space) return this.revoke()
    this.update({ ...state, ...empty, space: comparison ? state.space : id, compare: comparison ? id : '' })
  }

  edit(query: string) {
    const state = this.active()
    if (!state?.space) return
    this.cancel()
    this.update({ ...state, ...empty, query })
  }

  async search() {
    const state = this.active()
    if (!state?.space) return
    this.cancel()
    const { space, compare, session } = state
    const query = state.query.trim()
    if (!query || query.length > 512)
      return this.update({ ...state, ...empty, status: 'Enter a keyword or phrase.' })
    const pending = { ...state, hits: [], status: 'Searching…' }
    this.update(pending)
    const result = await this.send(
      'search',
      { workspace_id: space, query, compare: compare || undefined },
      session.version,
    )
    if (!result || this.active() !== pending) return
    if ([401, 403].includes(result.status)) {
      this.options.broadcast({ revoked: session.version })
      return this.revoke()
    }
    const selected = [space, compare].filter(Boolean)
    const hits = result.status === 200 ? passages(result.data, selected) : undefined
    const status = hits
      ? resultStatus(hits, selected)
      : compare && result.status !== 200
        ? 'Comparison unavailable. Neither workspace is shown. Try each separately.'
        : unavailable
    this.update({ ...state, hits: hits ?? [], status })
  }
}
