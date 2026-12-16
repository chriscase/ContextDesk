import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  CornerDownLeft,
  Database,
  Fingerprint,
  Layers3,
  ListTree,
  Search,
  Terminal,
  WifiOff,
} from 'lucide-react'
import { focusIncidentEvent, series } from './Incident'
import type { ScreenProps } from './model'
import { Modal } from './ui'
import './styles/console.css'

// Text and JSON views project the same synthetic events. See docs/CLI.md and
// crates/cd-cli/src/commands/{context,explore,exception_episodes,corpus}.rs.
const hits = [
  {
    id: 38,
    seq: 16954,
    pattern: 'Pool exhausted · <*>/<*> in use',
    score: 0.96,
    count: 42,
    source: 'payments.log',
    example: '14:32:02.104 Pool exhausted · 40/40 in use · trace=8fa21d',
  },
  {
    id: 71,
    seq: 16967,
    pattern: '504 · POST /checkout',
    score: 0.91,
    count: 36,
    source: 'gateway.jsonl',
    example: '14:32:02.481 504 · POST /checkout · trace=8fa21d',
  },
]
const corpus = {
  id: '27db2b18-2e41-443b-8ad2-2831ac41a311',
  name: 'Checkout latency',
  event_count: series.flat().reduce((a, b) => a + b, 0),
  template_count: 184,
  created_at: 1797086460,
  source_label: 'checkout.zip',
  ingest_pipeline_compatibility: 'current',
}
const episodes = {
  schemaId: 'contextdesk.exception_episode_report.v2',
  schemaVersion: 2,
  rowsWalked: corpus.event_count,
  rawExceptionRecordCount: 68,
  renderingEpisodeCount: 24,
  occurrenceCount: 14,
  duplicateRenderingOccurrenceCount: 10,
  semanticCountsCertified: false,
  uncertain: true,
  partial: false,
}
const query = '8fa21d'
const samples = [
  {
    title: 'Assemble evidence',
    icon: ListTree,
    command: 'context',
    args: '"8fa21d" --k 2',
    data: {
      corpus_id: corpus.id,
      query,
      evidence: hits.map((hit) => ({
        citation_id: 'log_template:' + hit.id,
        pattern: hit.pattern,
        score: hit.score,
        count: hit.count,
        event_citation_ids: ['log_event:' + hit.seq],
      })),
    },
  },
  {
    title: 'Search templates',
    icon: Search,
    command: 'explore',
    args: '"8fa21d" --k 2',
    data: {
      corpus_id: corpus.id,
      query,
      hits: hits.map((hit) => ({
        template_id: hit.id,
        pattern: hit.pattern,
        score: hit.score,
        count: hit.count,
        severity: 4,
        exemplars: [hit.example],
        evidence: [{ seq: hit.seq, source: hit.source, template_id: hit.id }],
      })),
    },
  },
  {
    title: 'Compare exceptions',
    icon: Fingerprint,
    command: 'exception-episodes',
    args: '',
    data: { report: episodes },
  },
  { title: 'List corpora', icon: Database, command: 'corpus', args: 'list', data: { corpora: [corpus] } },
]
type Sample = (typeof samples)[number]
type Navigation = Pick<ScreenProps, 'go'>

function TextOutput({ sample, go }: { sample: Sample } & Navigation) {
  if (sample.command === 'exception-episodes')
    return (
      <>
        <strong>Exception episode correlation</strong>
        <div className="cli-facts">
          <span>Rows walked</span>
          {episodes.rowsWalked}
          <span>Raw records</span>
          {episodes.rawExceptionRecordCount}
          <span>Renderings</span>
          {episodes.renderingEpisodeCount}
          <span>Groups</span>
          {episodes.occurrenceCount}
          <span>Duplicates</span>
          {episodes.duplicateRenderingOccurrenceCount}
          <span>Uncertain</span>
          <b>true</b>
        </div>
        <p>
          Some renderings may refer to the same exception. The number of independent failures remains unknown.
        </p>
      </>
    )
  if (sample.command === 'corpus')
    return (
      <>
        <strong>Corpora (1)</strong>
        <div className="cli-facts">
          <span>ID</span>
          {corpus.id}
          <span>Name</span>
          {corpus.name}
          <span>Events</span>
          {corpus.event_count}
          <span>Templates</span>
          {corpus.template_count}
          <span>Pipeline</span>
          {corpus.ingest_pipeline_compatibility}
        </div>
      </>
    )
  const context = sample.command === 'context'
  return (
    <>
      <strong>{context ? 'Grounded context' : 'Search results'}</strong>
      <div className="cli-facts">
        <span>{context ? 'Question' : 'Query'}</span>"{query}"<span>Corpus</span>
        {corpus.id}
        <span>{context ? 'Evidence' : 'Matches'}</span>
        {context ? '2 items' : '2'}
      </div>
      {hits.map((hit, i) => (
        <div key={hit.id}>
          <strong>
            <em>{i + 1}.</em> {hit.pattern}
          </strong>
          <div className="cli-facts">
            <span>{context ? 'Citation' : 'Evidence'}</span>
            <em>log_template:{hit.id}</em>
            <span>Events</span>
            {hit.count} matching
            {context ? (
              <>
                <span>Samples</span>
                <button
                  onClick={() => {
                    focusIncidentEvent(hit.seq)
                    go('logs')
                  }}
                  title="Open event in Log Explorer"
                >
                  log_event:{hit.seq}
                  <ArrowUpRight />
                </button>
              </>
            ) : (
              <>
                <span>Score</span>
                {hit.score}
                <span>Severity</span>4<span>{hit.seq}</span>
                {hit.source} · {hit.example}
              </>
            )}
          </div>
        </div>
      ))}
    </>
  )
}

function JsonOutput({ sample }: { sample: Sample }) {
  const data = JSON.stringify(
    {
      schema_version: 1,
      ok: true,
      command: sample.command.replace('-', '_'),
      data: sample.data,
      error: null,
    },
    null,
    2,
  )
  return (
    <pre>
      {data
        .split(/("[^"]*":?|\d+(?:\.\d+)?|true|false|null)/g)
        .map((part, i) =>
          i % 2 === 0 ? (
            part
          ) : part.endsWith(':') ? (
            <em key={i}>{part}</em>
          ) : part.startsWith('"') ? (
            <span key={i}>{part}</span>
          ) : (
            <b key={i}>{part}</b>
          ),
        )}
    </pre>
  )
}

function CorpusPanel({ go }: Navigation) {
  return (
    <section className="panel cli-corpus">
      <div className="between">
        <span className="eyebrow">Active corpus</span>
        <button
          className="icon-btn"
          onClick={() => go('quality')}
          title="View log quality"
          aria-label="View log quality"
        >
          <Layers3 />
        </button>
      </div>
      <h2>{corpus.name}</h2>
      <p>
        {corpus.event_count.toLocaleString('en-US')} events · {corpus.template_count} templates
      </p>
      <svg
        viewBox="0 0 240 76"
        preserveAspectRatio="none"
        role="img"
        aria-label="Combined event volume peaks at 14:32 UTC"
      >
        {series[0].map((v, i) => (
          <g key={i}>
            <rect x={i * 2} y={76 - v / 12} height={v / 12} width="1.6" fill="var(--accent)" />
            <rect
              x={i * 2}
              y={76 - (v + series[1][i]) / 12}
              height={series[1][i] / 12}
              width="1.6"
              fill="var(--green)"
            />
          </g>
        ))}
      </svg>
      <div className="between mono">
        <span>14:20</span>
        <span>14:40 UTC</span>
      </div>
      <div className="row">
        <span>API gateway</span>
        <span>Payments</span>
      </div>
    </section>
  )
}

function argumentsFor(sample: Sample) {
  return [sample.command, sample.args].join(' ').trim()
}

export function Console({ go }: ScreenProps) {
  const [sample, setSample] = useState(samples[0])
  const [json, setJson] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [copied, setCopied] = useState('')
  const [manualCopy, setManualCopy] = useState(false)
  const output = useRef<HTMLDivElement>(null)
  const command = `contextdesk ${json ? '--json ' : ''}${argumentsFor(sample)}`

  function preview(next: Sample, format = json) {
    setSample(next)
    setJson(format)
    setValue('')
    setError(false)
    setCopied('')
    output.current?.scrollTo(0, 0)
  }

  // An allowlist of example strings only. No evaluator, shell or recording.
  function submit() {
    const args = value.trim().replace(/^contextdesk\s+/, '')
    const hasJson = args.startsWith('--json ')
    const input = args
      .replace(/^--json\s+/, '')
      .replace(/^search /, 'explore ')
      .replace(/^episodes$/, 'exception-episodes')
    const match = samples.find((item) => input === argumentsFor(item) || input === item.command)
    if (match) preview(match, hasJson || json)
    else setError(true)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(command)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setManualCopy(true)
    }
  }

  return (
    <div className="screen cli">
      <header className="between">
        <div>
          <h1>Console</h1>
          <p>Preview CLI commands with sample data. No shell or model runs.</p>
        </div>
        <button className="btn" onClick={() => go('logs')}>
          Open Log Explorer <ArrowUpRight />
        </button>
      </header>
      <div className="cli-grid">
        <section className="panel cli-terminal" aria-label="Console preview">
          <div className="between cli-toolbar">
            <strong className="row">
              <Terminal />
              INC-248
            </strong>
            <div className="row">
              <div className="cli-format" role="group" aria-label="Output format">
                <button aria-pressed={!json} onClick={() => preview(sample, false)}>
                  Text
                </button>
                <button aria-pressed={json} onClick={() => preview(sample, true)}>
                  JSON
                </button>
              </div>
              <button className="icon-btn" title="Copy command" aria-label="Copy command" onClick={copy}>
                {copied === command ? <Check /> : <Copy />}
              </button>
            </div>
          </div>
          <div className="cli-output" ref={output} tabIndex={0} role="region" aria-label="Command output">
            <div className="cli-prompt">
              <ChevronRight />
              <code>
                contextdesk {json && <b>--json </b>}
                <em>{sample.command}</em> <span>{sample.args}</span>
              </code>
            </div>
            {json ? <JsonOutput sample={sample} /> : <TextOutput sample={sample} go={go} />}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            {error && (
              <p role="alert">Choose a sample command or type context, explore, episodes or corpus list.</p>
            )}
            <div className="row">
              <ChevronRight />
              <input
                aria-label="Sample command"
                value={value}
                autoComplete="off"
                spellCheck={false}
                placeholder="Try explore or episodes…"
                onChange={(e) => {
                  setValue(e.target.value)
                  setError(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setValue(command)
                    setError(false)
                  }
                }}
              />
              <button className="btn small" disabled={!value.trim()} aria-label="Preview command">
                <CornerDownLeft />
              </button>
            </div>
          </form>
          <footer className="between">
            <span className="row">
              <WifiOff />
              Offline preview
            </span>
            <span role="status">
              {copied === command
                ? 'Command copied'
                : sample.command === 'exception-episodes'
                  ? 'Report excerpt'
                  : 'Exit 0'}
            </span>
          </footer>
        </section>
        <aside className="stack">
          <CorpusPanel go={go} />
          <section className="panel cli-commands">
            <h3>Sample commands</h3>
            {samples.map((item) => (
              <button
                key={item.command}
                aria-pressed={sample === item}
                onClick={() => {
                  preview(item)
                  // The command list is below the terminal on smaller screens.
                  const terminal = output.current?.closest('section')
                  if (terminal && terminal.getBoundingClientRect().top < 0)
                    terminal.scrollIntoView({ block: 'start' })
                }}
              >
                <item.icon />
                <span>
                  {item.title}
                  <code>{argumentsFor(item)}</code>
                </span>
              </button>
            ))}
          </section>
        </aside>
      </div>
      {manualCopy && (
        <Modal title="Copy command" onClose={() => setManualCopy(false)}>
          <input
            className="field"
            aria-label="Command to copy"
            autoFocus
            onFocus={(e) => e.target.select()}
            value={command}
            readOnly
          />
        </Modal>
      )}
    </div>
  )
}
