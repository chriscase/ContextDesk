import { useId, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  CircleX,
  Cloud,
  Cpu,
  Folder,
  FolderOpen,
  HardDrive,
  LockKeyhole,
  Monitor,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { brand } from './brand'
import type { ScreenProps } from './model'
import './styles/first-run.css'

const folders = [
  { name: 'Runbooks', count: 37 },
  { name: 'Design notes', count: 18 },
  { name: 'Incident reports', count: 14 },
]
const profiles = [
  { name: 'Ollama', model: 'Qwen 3', auth: 'No key needed', icon: Monitor },
  { name: 'OpenAI-compatible', model: 'Gateway chat', auth: 'OS keychain', icon: Cloud },
  { name: 'Anthropic', model: 'Claude Sonnet', auth: 'OS keychain', icon: Cloud },
  { name: 'Grok Build', model: 'Grok', auth: 'Existing session', icon: Terminal },
]

function Layers({ step }: { step: number }) {
  const id = useId()
  const Icon = [FolderOpen, Cpu, ShieldCheck][step]
  return (
    <svg className="fr-layers" viewBox="0 0 360 330" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-glass'} x1="0" y1="0" x2="1" y2=".7">
          <stop stopColor="#6278ff" />
          <stop offset=".5" stopColor="#884aff" />
          <stop offset="1" stopColor="#3851cf" />
        </linearGradient>
        <linearGradient id={id + '-edge'}>
          <stop stopColor="#61dfff" />
          <stop offset=".5" stopColor="#e4c5ff" />
          <stop offset="1" stopColor="#8570ff" />
        </linearGradient>
        <pattern id={id + '-grid'} width="40" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 11 20 0 40 11 20 22Z" stroke="#c7c6ff" strokeWidth=".65" opacity=".55" fill="none" />
        </pattern>
        <path
          id={id + '-tile'}
          d="M-12 -68q12 -7 24 0l103 57q20 11 0 22L12 68q-12 7 -24 0l-103 -57q-20 -11 0 -22Z"
        />
      </defs>
      <g stroke="#a7c2ff" opacity=".4" fill="none" strokeDasharray="3 6">
        <path d="M0 78 180 177 360 78M0 276 180 177 360 276M180 0v330M52 35v208M308 35v208" />
      </g>
      {[2, 1, 0].map((i) => (
        <g key={i} transform={'translate(180 ' + (115 + i * 53) + ')'} opacity={i > step ? 0.5 : 1}>
          <use href={'#' + id + '-tile'} y="7" stroke="#6a91ff" fill="#242363" />
          <use href={'#' + id + '-tile'} fill={'url(#' + id + '-glass)'} fillOpacity={i === 0 ? 0.94 : 0.6} />
          <use
            href={'#' + id + '-tile'}
            stroke={'url(#' + id + '-edge)'}
            fill={'url(#' + id + '-grid)'}
            strokeWidth="1.5"
          />
          <circle cx="0" cy="71" r="3.5" fill="#e0ecff" />
        </g>
      ))}
      <g transform="translate(180 116) scale(1.1 .84)" color="#fff">
        <Icon x="-32" y="-32" size={64} strokeWidth={1.35} />
      </g>
      {[
        [52, 106],
        [180, 22],
        [308, 167],
        [81, 231],
        [287, 236],
        [180, 308],
      ].map(([x, y]) => (
        <g key={y} fill="#b0eeff">
          <circle cx={x} cy={y} r="7" opacity=".16" />
          <circle cx={x} cy={y} r="2.5" />
        </g>
      ))}
    </svg>
  )
}

export function FirstRun({ go }: ScreenProps) {
  const [step, setStep] = useState(0)
  const [roots, setRoots] = useState(folders.slice(0, 2))
  const [profile, setProfile] = useState(profiles[0])
  const [optIn, setOptIn] = useState(false)
  const [scenario, setScenario] = useState('Ready')
  const blocked = scenario === 'Blocked'
  const partial = scenario === 'Partial'
  const local = profile === profiles[0]
  const grok = profile.name === 'Grok Build'
  const checks = [
    { name: 'Workspace', detail: roots.length + ' readable folder' + (roots.length === 1 ? '' : 's') },
    { name: profile.model, detail: blocked ? 'Provider offline' : 'Available', issue: blocked },
    { name: 'Memory and database', detail: 'Available' },
    { name: 'Confluence', detail: partial ? 'Offline' : 'Available', issue: partial },
    { name: 'MCP tools', detail: 'Approval on first use' },
  ]
  const heading = [
    'Choose local folders',
    'Choose your model',
    blocked ? 'Setup blocked' : partial ? 'Partial access' : 'Ready to explore',
  ][step]
  const description = [
    'Allow search in these folders and their subfolders. You can change access later.',
    'Choose a sample profile. No credentials or network calls are needed for this preview.',
    blocked
      ? 'Retry after the provider reconnects, or go back to choose another model.'
      : partial
        ? 'The wiki is unavailable. You can still search your other sources.'
        : 'All checks passed. Your workspace is ready for a first question.',
  ][step]

  return (
    <div className="screen fr">
      <div className="panel fr-layout">
        <aside className="fr-art">
          <div className="eyebrow row">
            <HardDrive />
            Engineering workspace
          </div>
          <Layers step={step} />
          <div>
            <h2>Set up {brand}</h2>
            <p>Start with a few folders and a model. Connect other sources when you need them.</p>
          </div>
        </aside>
        <div className="fr-form">
          <ol>
            {['Folders', 'Model', 'Preflight'].map((name, i) => (
              <li className="row" aria-current={step === i ? 'step' : undefined} key={name}>
                <span>{i < step ? <Check size={13} /> : i + 1}</span>
                {name}
              </li>
            ))}
          </ol>
          <header aria-live="polite">
            <h1>{heading}</h1>
            <p>{description}</p>
          </header>
          {step === 0 && (
            <>
              <div className="fr-options">
                {folders.map((f) => (
                  <label key={f.name}>
                    <Folder />
                    <strong>{f.name}</strong>
                    <small>{f.count} files</small>
                    <input
                      type="checkbox"
                      checked={roots.includes(f)}
                      onChange={(e) =>
                        setRoots(e.target.checked ? [...roots, f] : roots.filter((r) => r !== f))
                      }
                    />
                  </label>
                ))}
              </div>
              <p className="row fr-hint">
                <LockKeyhole />
                {roots.length
                  ? 'Sample folders only. This preview never reads your files.'
                  : 'Select at least one folder to continue.'}
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <div className="fr-options">
                {profiles.map((p) => (
                  <label key={p.name}>
                    <p.icon />
                    <strong>
                      {p.name}
                      <small>{p.model}</small>
                    </strong>
                    <small>{p.auth}</small>
                    <input
                      type="radio"
                      name="profile"
                      checked={profile === p}
                      onChange={() => setProfile(p)}
                    />
                  </label>
                ))}
              </div>
              {grok ? (
                <label className="row fr-hint">
                  <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} />
                  Use a sample Grok Build session. A live profile would send prompts and selected evidence to
                  xAI.
                </label>
              ) : (
                <p className="row fr-hint">
                  <ShieldCheck />
                  {local
                    ? 'Local inference keeps your questions and answers on this device.'
                    : 'Remote profiles send your prompt and selected evidence to the provider.'}
                </p>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <div className="fr-results">
                {checks.map((c) => (
                  <div className="row" key={c.name}>
                    {c.issue ? blocked ? <CircleX /> : <CircleAlert /> : <CircleCheck />}
                    {c.name}
                    <small>{c.detail}</small>
                  </div>
                ))}
              </div>
              <label className="between fr-hint">
                Preview scenario
                <select className="field" value={scenario} onChange={(e) => setScenario(e.target.value)}>
                  <option>Ready</option>
                  <option>Partial</option>
                  <option>Blocked</option>
                </select>
              </label>
            </>
          )}
          <footer className="between">
            {step === 0 ? (
              <small>
                {roots.length} of {folders.length} selected
              </small>
            ) : (
              <button className="btn ghost" onClick={() => setStep(step - 1)}>
                <ArrowLeft />
                Back
              </button>
            )}
            {step < 2 ? (
              <button
                className="btn primary"
                disabled={!roots.length || (step === 1 && grok && !optIn)}
                onClick={() => {
                  setScenario('Ready')
                  setStep(step + 1)
                }}
              >
                {step === 0 ? 'Continue' : 'Run preflight'}
                <ArrowRight />
              </button>
            ) : blocked ? (
              <button className="btn primary" onClick={() => setScenario('Ready')}>
                Retry check
              </button>
            ) : (
              <button className="btn primary" onClick={() => go('home')}>
                Open workspace
                <ArrowRight />
              </button>
            )}
          </footer>
        </div>
      </div>
    </div>
  )
}
