import { useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Clock3,
  GitCompare,
  Layers3,
  MessageSquareText,
  Network,
  Radio,
  Sparkles,
} from 'lucide-react'
import { evidence } from './knowledge'
import { SourceIcon } from './ui'
import { examples, type DeskProps } from './workspace'
import { focusIncidentEvent } from './Incident'
import './styles/map.css'

function node(title: string, time: string, docTitle: string, relationship: string, event?: number) {
  return { title, time, doc: evidence.find((e) => e.title === docTitle)!, relationship, event }
}
const nodes = [
  node(
    'Pool at capacity',
    '14:32:02.104',
    'Payments service',
    'The first error on trace 8fa21d records all 40 connections in use.',
    16954,
  ),
  node(
    'Gateway timeout',
    '14:32:02.481',
    'API gateway',
    'The gateway reported a 504 on the same trace 377 ms later.',
    16967,
  ),
  node(
    'Release v2.18.4',
    '14:29:00',
    'Release v2.18.4',
    'The release changed retry handling. Timing alone cannot tell us whether it caused this failure.',
  ),
  node(
    '7 retries · 42 attempts',
    '14:30 – 14:35',
    'Payment retries',
    'The query counts retries during this window. Without a trace identifier we cannot attribute any retry to this request.',
  ),
]

export function EvidenceMap({ go, desk }: DeskProps) {
  const [selected, setSelected] = useState(0)
  const [strict, setStrict] = useState(false)
  const item = nodes[selected]
  const doc = item.doc
  return (
    <div className="screen em-screen stack">
      <header className="between">
        <div>
          <h1>Checkout latency</h1>
          <p>INC-248 · Evidence map · All times in UTC</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go('logs')}>
            <GitCompare />
            Compare logs
          </button>
          <button className="btn primary" onClick={() => go('war')}>
            <Radio />
            War Room
          </button>
        </div>
      </header>
      <div className="em-conclusion row">
        <Sparkles size={20} />
        <p>
          <strong>What connects the checkout failures?</strong>
          <br />
          Two services recorded errors on the same request.{' '}
          {strict
            ? 'Only events with trace 8fa21d are shown.'
            : 'A release and a cluster of retries overlap in time, but neither has a confirmed link to the timeout.'}
        </p>
      </div>
      <div className="em-columns">
        <div className="panel">
          <div className="between em-bar">
            <h3 className="row">
              <Network size={17} />
              Relationships
            </h3>
            <div className="row">
              <button aria-pressed={!strict} onClick={() => setStrict(false)}>
                All evidence
              </button>
              <button
                aria-pressed={strict}
                onClick={() => {
                  setStrict(true)
                  if (selected > 1) setSelected(0)
                }}
              >
                Shared trace
              </button>
            </div>
          </div>
          <div className="em-map">
            <svg aria-hidden="true" viewBox="0 0 640 440" preserveAspectRatio="none">
              <path d="M138 91 C138 209 302 105 320 220 M502 91 C502 209 338 105 320 220" />
              {!strict && (
                <path
                  d="M138 349 C138 225 290 347 320 220 M502 349 C502 225 350 347 320 220"
                  strokeDasharray="5 5"
                />
              )}
            </svg>
            <div className="em-core">
              <Network size={19} />
              <b>Trace 8fa21d</b>
              <small>377 ms</small>
            </div>
            {nodes.slice(0, strict ? 2 : 4).map(({ title, time, doc }, index) => (
              <button
                className={'em-node em-node-' + index}
                key={title}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              >
                <span className="row">
                  <SourceIcon source={doc.source} size={15} />
                  {index < 2 ? doc.title : doc.source}
                </span>
                <strong>{title}</strong>
                <code>{time}</code>
              </button>
            ))}
            {strict && (
              <div className="em-omitted">
                <Layers3 />2 records hidden · No shared trace ID
              </div>
            )}
          </div>
          <div className="em-legend row">
            <span />
            Same request
            <span />
            Nearby in time
          </div>
        </div>
        <aside className="panel stack" aria-live="polite">
          <div className={'em-relation row' + (item.event ? '' : ' em-uncertain')}>
            {item.event ? (
              <>
                <CircleCheck />
                Trace match
              </>
            ) : (
              <>
                <Clock3 />
                Timing only
              </>
            )}
          </div>
          <h2>{item.title}</h2>
          <p>{item.relationship}</p>
          <div className="em-source stack">
            <h3 className="row">
              <SourceIcon source={doc.source} size={18} />
              {doc.source}
            </h3>
            <small>{doc.path}</small>
            <blockquote>{doc.excerpt}</blockquote>
          </div>
          <button
            className="btn"
            onClick={() => {
              if (item.event) {
                focusIncidentEvent(item.event)
                go('logs')
              } else {
                desk.setThread([
                  selected === 2
                    ? 'What changed in the checkout release?'
                    : 'How many payments were retried?',
                ])
                go('ask')
              }
            }}
          >
            {item.event ? 'Inspect log event' : 'Ask about this source'}
            <ArrowRight size={15} />
          </button>
        </aside>
      </div>
      <button
        className="btn ghost em-ask"
        onClick={() => {
          desk.setThread([examples[1]])
          go('ask')
        }}
      >
        <MessageSquareText />
        Open the cited answer
      </button>
    </div>
  )
}
