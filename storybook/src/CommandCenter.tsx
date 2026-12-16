import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  CircleDot,
  Clock3,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  Workflow,
} from 'lucide-react'
import { Signature, agentStatus, useApproval, useRoster } from './Agents'
import { useEnqueue, useWork } from './Operations'
import { Modal } from './ui'
import type { ScreenProps } from './model'
import './styles/command.css'

// Draw a twisted torus from a fixed set of contours. No network, clock or GPU dependency.
function Orbit() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const { cos, sin, PI } = Math
    const tau = PI * 2
    ctx.setTransform(2, 0, 0, 2, 636, 312)
    ctx.clearRect(-318, -156, 620, 312)
    let seed = 934
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    function spot(x: number, y: number, r: number, color: string) {
      if (!ctx) return
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, 'transparent')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    spot(35, 0, 178, '#027db154')
    spot(-50, 14, 139, '#475af731')
    for (let i = 0; i < 940; i++) {
      const x = random() * 615 - 316,
        y = random() * 305 - 150
      ctx.globalAlpha = random() * 0.72
      ctx.fillStyle = i % 4 ? '#7dfff7' : '#ab99ff'
      const size = 0.35 + 1.1 * random()
      ctx.fillRect(x, y, size, size)
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.ellipse(0, 0, 158 + i * 34, 47 + i * 7, -0.31 + 0.065 * i, 0, tau)
      ctx.strokeStyle = i % 2 ? '#6bd5ed6e' : '#958cfc78'
      ctx.lineWidth = 0.6
      ctx.setLineDash(i % 2 ? [2, 5] : [])
      ctx.stroke()
      for (const a of [0.45 + i, 3 + i * 0.8]) {
        const x = (158 + i * 34) * cos(a),
          y = (47 + i * 7) * sin(a),
          t = -0.31 + 0.065 * i
        const u = x * cos(t) - y * sin(t),
          v = x * sin(t) + y * cos(t)
        spot(u, v, 10, i % 2 ? '#8b80fe' : '#2adfda')
        ctx.fillStyle = '#defffd'
        ctx.beginPath()
        ctx.arc(u, v, 1.8, 0, tau)
        ctx.fill()
      }
    }
    ctx.setLineDash([])
    const gradient = ctx.createLinearGradient(-122, 63, 123, -68)
    for (const [t, c] of [
      [0, '#9369ff'],
      [0.24, '#6d94ff'],
      [0.55, '#29dbe3'],
      [0.8, '#5bf5ce'],
      [1, '#bbffed'],
    ] as const)
      gradient.addColorStop(t, c)
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = gradient
    ctx.fillStyle = gradient
    for (let i = 0; i < 124; i++) {
      ctx.beginPath()
      const a = (tau * i) / 124
      for (let j = 0; j <= 440; j++) {
        const b = (tau * j) / 440
        const phi = a + 2 * b + 0.46 * sin(b * 3 - 0.3)
        const f = 38 + 10 * sin(3 * b + 0.6) + 6 * sin(2 * a + 2 * b)
        const r = 86 + f * cos(phi) + 10 * sin(3 * b)
        const x = r * cos(b)
        const y = 0.76 * r * sin(b) + 0.65 * f * sin(phi) + 15 * sin(3 * b)
        const u = 1.1 * (0.93 * x + 0.37 * y)
        const v = -0.37 * x + 0.93 * y
        if (j === 0) ctx.moveTo(u, v)
        else ctx.lineTo(u, v)
        if (j % 4 === 0) {
          ctx.globalAlpha = 0.29 + 0.38 * random()
          const size = 0.35 + random() * 0.88
          ctx.fillRect(u, v, size, size)
        }
      }
      ctx.globalAlpha = 0.17 + 0.13 * cos(3 * a)
      ctx.lineWidth = 0.65
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }, [])
  return <canvas ref={canvas} width={1240} height={624} aria-hidden="true" />
}
export function CommandCenter({ go }: ScreenProps) {
  const [agents] = useRoster()
  const [work] = useWork()
  const add = useEnqueue()
  const [decision] = useApproval()
  const [input, setInput] = useState('')
  const [owner, setOwner] = useState('')
  const active = agents.filter((a) => a.state !== 'Paused' && agentStatus(a, decision) !== 'Blocked')
  const running = active.filter((a) => agentStatus(a, decision) === 'Running').length
  const scheduled = active.filter((a) => a.state === 'Scheduled').length
  const pending = decision === 'pending'
  return (
    <div className="screen cc">
      <section className="cc-hero">
        <Orbit />
        <div className="cc-intro">
          <button className="row eyebrow cc-status" onClick={() => go('service')}>
            <span className="pt-led" />
            Private service online
          </button>
          <h1>Command Center</h1>
          <p>
            {running} {running === 1 ? 'agent' : 'agents'} running <i /> {scheduled} scheduled <i />{' '}
            <span>{pending ? '1 approval pending' : 'No pending approvals'}</span>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (input.trim() && active[0]) setOwner(active[0].name)
            }}
            className="row"
          >
            <Sparkles size={19} />
            <input
              aria-label="New task"
              placeholder="Give an agent a task…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={220}
            />
            <button
              type="submit"
              className="btn primary"
              disabled={!input.trim() || !active.length}
              aria-label="Review task"
            >
              <ArrowUp size={18} />
            </button>
          </form>
          <div className="row cc-quick">
            <button onClick={() => go('conversations')}>
              <MessagesSquare />
              Start a chat
            </button>
            <button onClick={() => go('builder')}>
              <WandSparkles />
              Build an agent
            </button>
            <button onClick={() => go('routines')}>
              <CalendarClock />
              Automations
            </button>
          </div>
        </div>
      </section>
      {pending && (
        <button className="panel cc-approval" onClick={() => go('run')}>
          <span>
            <ShieldCheck size={22} />
          </span>
          <div>
            <h3>Atlas needs approval</h3>
            <p>
              Run <code>npm test -- checkout</code> in checkout-api <i /> Run #184
            </p>
          </div>
          <b>
            Review request <ArrowRight />
          </b>
        </button>
      )}
      <div className="between cc-title">
        <h2>
          Agents <span>{agents.length}</span>
        </h2>
        <button onClick={() => go('agents')}>
          View all agents <ArrowRight />
        </button>
      </div>
      <div className="cc-roster">
        {agents.slice(0, 4).map((agent, i) => {
          const { name, job, activity } = agent
          const state = agentStatus(agent, decision)
          return (
            <button
              key={name}
              className="panel"
              onClick={() => {
                if (i === 0) go('run')
                else location.hash = 'agents/' + i
              }}
            >
              <div className="row">
                <Signature index={i} />
                <b>{name}</b>
              </div>
              <p>{job}</p>
              <div className="between">
                <span
                  className={
                    'row ' +
                    (state === 'Running' ? 'gp-accent' : state === 'Needs approval' ? 'gp-amber' : 'muted')
                  }
                >
                  {state === 'Running' ? <CircleDot size={13} /> : <Clock3 size={13} />}
                  {state}
                </span>
                <svg viewBox="0 0 88 26" width="88" height="26" aria-hidden="true">
                  {activity.map((n, k) => (
                    <rect
                      key={k}
                      x={k * 5}
                      y={24 - 4 * n}
                      width="2.9"
                      height={2 + 4 * n}
                      rx={1.4}
                      fill="currentColor"
                      opacity={n ? 0.9 : 0.35}
                    />
                  ))}
                </svg>
              </div>
            </button>
          )
        })}
      </div>
      <div className="between cc-title">
        <h2>Recent work</h2>
        <button onClick={() => go('queue')}>
          Open queue <ArrowRight />
        </button>
      </div>
      <div className="panel cc-list">
        {work.slice(0, 5).map((w) => {
          const state = w.id === 48 && !pending ? (decision === 'approved' ? 'Running' : 'Blocked') : w.state
          const Icon =
            state === 'Done'
              ? CircleCheck
              : state === 'Review'
                ? ShieldCheck
                : state === 'Running'
                  ? Workflow
                  : Clock3
          return (
            <button
              key={w.id}
              onClick={() => {
                if (w.id === 48) go('run')
                else location.hash = 'queue/' + w.id
              }}
            >
              <span className="row">
                <Icon size={17} />
                {w.title}
              </span>
              <span className="row">
                <Signature index={agents.findIndex((a) => a.name === w.owner)} />
                {w.owner}
              </span>
              <span>{w.source}</span>
              <span
                className={
                  'gp-state gp-' +
                  {
                    Running: 'accent',
                    Done: 'green',
                    Review: 'amber',
                    Failed: 'red',
                    Queued: 'blue',
                    Cancelled: 'muted',
                    Blocked: 'amber',
                  }[state]
                }
              >
                {state}
              </span>
              <ChevronRight />
            </button>
          )
        })}
      </div>
      {owner && (
        <Modal title="Review task" onClose={() => setOwner('')}>
          <div className="stack gp-form">
            <p style={{ overflowWrap: 'anywhere' }}>{input}</p>
            <label>
              Assign to
              <select className="field" value={owner} onChange={(e) => setOwner(e.target.value)}>
                {active.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name} · {a.workspace}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">This preview adds one item to the simulated queue. No tools will run.</p>
            <button
              className="btn primary"
              onClick={() => {
                add(input.trim(), owner, 'Command Center')
                go('queue')
              }}
            >
              Queue task <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
