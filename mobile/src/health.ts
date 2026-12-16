// A health check is independent of the sample adapters and never unlocks data.
// Reject paths, queries, embedded credentials and redirects before processing.
export function healthEndpoint(input: string): string | null {
  const raw = input.trim()
  if (!/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?\/?$/i.test(raw)) return null
  try {
    const origin = new URL(raw)
    if (!origin.hostname || origin.port === '0') return null
    return origin.origin + '/health'
  } catch {
    return null
  }
}

type Transport = (
  url: string,
  options: {
    method: 'GET'
    credentials: 'omit'
    redirect: 'error'
    signal: AbortSignal
    referrerPolicy: 'no-referrer'
    cache: 'no-store'
  },
) => Promise<Pick<Response, 'status' | 'redirected' | 'headers' | 'body'>>

export async function checkHealth(
  input: string,
  product: string,
  send: Transport,
  signal: AbortSignal,
): Promise<'compatible' | 'unsupported' | 'unavailable'> {
  const url = healthEndpoint(input)
  if (!url || signal.aborted) return 'unavailable'
  try {
    const response = await send(url, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'error',
      signal,
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    })
    if (response.status !== 200 || response.redirected) return 'unavailable'
    if (
      !response.headers.get('content-type')?.startsWith('application/json') ||
      Number(response.headers.get('content-length')) > 4096
    )
      return 'unsupported'
    const reader = response.body?.getReader()
    if (!reader) return 'unavailable'
    const bytes = new Uint8Array(4096)
    let size = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (size + value.length > bytes.length) {
          await reader.cancel()
          return 'unsupported'
        }
        bytes.set(value, size)
        size += value.length
      }
    } finally {
      reader.releaseLock()
    }
    if (signal.aborted) return 'unavailable'
    const data = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)))
    return data?.ok === true && data.product === product && data.protocol === 'cd.v1'
      ? 'compatible'
      : 'unsupported'
  } catch {
    return 'unavailable'
  }
}
