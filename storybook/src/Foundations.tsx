import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  ListTodo,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  TriangleAlert,
} from 'lucide-react'
import { brand } from './brand'
import type { ScreenProps } from './model'
import { PtahMark } from './PtahMark'
import { chapters, pages, stories } from './stories'
import { Mark, Modal, SourceIcon } from './ui'
import './styles/foundations.css'

type Props = ScreenProps & { light: boolean; toggleTheme: () => void }

const ink = ['text', 'muted', 'dim', 'accent', 'green', 'blue', 'amber', 'red']
const surfaces = ['bg', 'sidebar', 'panel', 'raised']
const palette = [...ink, ...surfaces]

// Only opaque sRGB tokens belong in this comparison. Unsupported values stay unscored.
function luminance(color: string) {
  if (!/^#([\da-f]{3}|[\da-f]{6})$/i.test(color)) return NaN
  const hex =
    color.length === 4
      ? color
          .slice(1)
          .split('')
          .map((c) => c + c)
          .join('')
      : color.slice(1)
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  }, 0)
}

function ColorLab({ light }: Pick<Props, 'light'>) {
  const [ptah, setPtah] = useState(false)
  const [foreground, setForeground] = useState('accent')
  const [background, setBackground] = useState('panel')
  const [colors, setColors] = useState<Record<string, string>>({})
  const lab = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const style = getComputedStyle(lab.current!)
    setColors(Object.fromEntries(palette.map((name) => [name, style.getPropertyValue('--' + name).trim()])))
  }, [ptah, light])

  const fg = luminance(colors[foreground])
  const bg = luminance(colors[background])
  const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
  const selectedProduct = ptah ? 'GrokPtah' : brand
  const swatches = (tokens: string[], target: string, choose: (id: string) => void, label: string) => (
    <div role="group" aria-label={label} className="fd-swatches">
      {tokens.map((token) => (
        <button key={token} aria-pressed={target === token} onClick={() => choose(token)}>
          <i style={{ background: colors[token] }} />
          <span>
            --{token}
            <small>{colors[token]}</small>
          </span>
          {token === target && <Check size={14} aria-hidden />}
        </button>
      ))}
    </div>
  )
  return (
    <section aria-labelledby="fd-colors">
      <div className="fd-title between">
        <h2 id="fd-colors">Color & contrast</h2>
        <div role="group" aria-label="Product palette" className="fd-toggle">
          <button aria-pressed={!ptah} onClick={() => setPtah(false)}>
            <Mark size={16} />
            {brand}
          </button>
          <button aria-pressed={ptah} onClick={() => setPtah(true)}>
            <PtahMark size={17} />
            GrokPtah
          </button>
        </div>
      </div>
      <div ref={lab} className={'fd-lab panel' + (ptah ? ' pt-theme' : '')}>
        <div className="fd-palette">
          <h3 className="eyebrow">Text</h3>
          {swatches(ink, foreground, setForeground, 'Text color')}
          <h3 className="eyebrow">Surface</h3>
          {swatches(surfaces, background, setBackground, 'Surface color')}
        </div>
        <div className="fd-checker">
          <div className="fd-sample" style={{ color: colors[foreground], background: colors[background] }}>
            <b>Aa</b>
            <span>
              Activity report<code>Run 184 · 14:32 UTC</code>
            </span>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className="between">
              <h3>WCAG contrast</h3>
              <strong className="mono">
                {Number.isFinite(ratio) ? (Math.floor(ratio * 100) / 100).toFixed(2) + '∶1' : 'Unavailable'}
              </strong>
            </div>
            <p className="muted">
              {selectedProduct} · {light ? 'Light' : 'Dark'} · {foreground} on {background}
            </p>
            {Number.isFinite(ratio) && (
              <div className="fd-results row">
                {[4.5, 7].map((threshold, idx) => {
                  const passes = ratio >= threshold
                  const Indicator = passes ? CircleCheck : CircleMinus
                  return (
                    <span key={threshold} className="row">
                      <Indicator size={15} color={passes ? 'var(--green)' : 'var(--red)'} aria-hidden />
                      {idx ? 'AAA' : 'AA'} {passes ? 'passes' : 'fails'}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
          <details>
            <summary>
              <ChevronDown size={14} aria-hidden />
              How to read this
            </summary>
            Normal text needs 4.5∶1 for AA and 7∶1 for AAA. This check compares the selected solid colors
            only.
          </details>
        </div>
      </div>
    </section>
  )
}

function Components() {
  const [dialog, setDialog] = useState(false)
  const [connected, setConnected] = useState(false)
  const review = useRef<HTMLButtonElement>(null)
  const reset = useRef<HTMLButtonElement>(null)
  function switchExample(granted: boolean) {
    setConnected(granted)
    setDialog(false)
    requestAnimationFrame(() => (granted ? reset : review).current?.focus())
  }
  return (
    <section aria-labelledby="fd-patterns">
      <div className="fd-title">
        <h2 id="fd-patterns">Type & controls</h2>
      </div>
      <div className="fd-split">
        <div className="fd-type panel">
          <div className="between">
            <span>Workspace</span>
            <code>Inter 26 / 600</code>
          </div>
          <div className="between">
            <h2>Evidence</h2>
            <code>Inter 17 / 590</code>
          </div>
          <div className="between">
            <p>Review access</p>
            <code>Inter 14 / 400</code>
          </div>
          <div className="between">
            <code>8fa21d</code>
            <code>JetBrains Mono 13</code>
          </div>
        </div>
        <div className="fd-example panel">
          <div className="between">
            <h3 className="row">
              <SourceIcon source="GitHub" />
              checkout-api
            </h3>
            <span className="eyebrow">Sample</span>
          </div>
          <div role="status">
            {connected ? (
              <span className="pill">
                <CircleCheck size={14} color="var(--green)" />
                Read access granted
              </span>
            ) : (
              <span className="pill">
                <TriangleAlert size={14} color="var(--amber)" />
                Needs approval
              </span>
            )}
            <p className="muted">
              {connected
                ? 'Atlas can inspect the selected run once.'
                : 'Atlas needs to read the latest CI failure.'}
            </p>
          </div>
          <div className="row">
            <button ref={review} className="btn primary" disabled={connected} onClick={() => setDialog(true)}>
              <ShieldCheck />
              Review access
            </button>
            <button
              ref={reset}
              className="btn ghost"
              disabled={!connected}
              onClick={() => switchExample(false)}
            >
              <RotateCcw />
              Reset
            </button>
          </div>
        </div>
      </div>
      {dialog && (
        <Modal title="Allow Atlas to read this run?" onClose={() => setDialog(false)}>
          <div className="stack">
            <p>
              Read the failure log from <strong>checkout-api</strong>, run <strong>#184</strong>, once. Write
              access stays off.
            </p>
            <p className="muted">This example changes only the sample on this page.</p>
            <div className="row">
              <button className="btn" onClick={() => setDialog(false)}>
                Cancel
              </button>
              <button className="btn primary" onClick={() => switchExample(true)}>
                Allow once
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function Foundations({ go, light, toggleTheme }: Props) {
  const [size, setSize] = useState(76)
  return (
    <main className="fd-root">
      <header className="between">
        <button className="fd-back" onClick={() => go('catalog')}>
          <BookOpen size={18} />
          Storybook
        </button>
        <ChevronRight size={14} aria-hidden />
        <span className="muted">Foundation</span>
        <button className="btn" aria-label="Implementation plan" onClick={() => go('plan')}>
          <ListTodo />
          <span>
            <span>Implementation </span>plan
          </span>
        </button>
        <button
          className="icon-btn"
          aria-label="Toggle theme"
          title={light ? 'Use dark theme' : 'Use light theme'}
          onClick={toggleTheme}
        >
          {light ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </header>
      <div className="fd-title between">
        <div>
          <h1>Design language</h1>
          <p className="muted">Compare product marks, test colors and try a permission request.</p>
        </div>
        <label className="fd-slider row">
          Mark size
          <input
            type="range"
            aria-label="Mark size"
            aria-valuetext={size + ' pixels'}
            min="16"
            max="96"
            step="4"
            value={size}
            onChange={(e) => setSize(e.target.valueAsNumber)}
          />
          <span className="mono">{size} px</span>
        </label>
      </div>
      <div className="fd-split">
        {[false, true].map((ptah) => {
          const Logo = ptah ? PtahMark : Mark
          const name = ptah ? 'GrokPtah' : brand
          return (
            <button
              key={name}
              className={'panel fd-identity' + (ptah ? ' pt-theme' : '')}
              onClick={() => go(ptah ? 'command' : 'home')}
            >
              <span className="fd-blueprint">
                <Logo size={size} />
              </span>
              <span>
                <b>{name}</b>
                <small>{ptah ? 'Agents & automation' : 'Knowledge & investigations'}</small>
              </span>
              <ArrowUpRight size={20} aria-hidden />
            </button>
          )
        })}
      </div>
      <ColorLab light={light} />
      <Components />
      <nav aria-labelledby="fd-chapters">
        <div className="fd-title">
          <h2 id="fd-chapters">Explore the chapters</h2>
        </div>
        <div className="fd-chapters">
          {chapters
            .filter((c) => c !== 'Foundation')
            .map((chapter) => {
              const routes = pages.filter((p) => stories[p].chapter === chapter)
              const Icon = stories[routes[0]].icon
              return (
                <button
                  key={chapter}
                  className="btn"
                  aria-label={chapter + ' chapter, ' + routes.length + ' screens'}
                  onClick={() => go(routes[0])}
                >
                  <Icon />
                  {chapter}
                  <span>{routes.length}</span>
                </button>
              )
            })}
        </div>
      </nav>
    </main>
  )
}
