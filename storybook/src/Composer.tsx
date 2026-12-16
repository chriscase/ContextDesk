import { useState } from 'react'
import {
  ArrowUp,
  Check,
  ChevronDown,
  Layers3,
  Monitor,
  Paperclip,
  Plus,
  Server,
  Sparkles,
  X,
} from 'lucide-react'
import { Modal, SourceIcon } from './ui'
import { sources, models, type DeskProps } from './workspace'
import './styles/composer.css'

export function Composer({ desk, page, go }: DeskProps) {
  const [text, setText] = useState('')
  const [popup, setPopup] = useState<'sources' | 'models' | 'attach' | null>(null)
  const [file, setFile] = useState('')
  const { model, setModel, enabled, setEnabled, pinned, setPinned } = desk
  const send = () => {
    if (!text.trim()) return
    const input = text.trim()
    desk.setThread((prev) => (page === 'home' ? [input] : [...prev, input]))
    setText('')
    setFile('')
    if (page === 'home') go('ask')
  }
  return (
    <div className="cd-composer">
      {(file || pinned) && (
        <div className="row cd-attached">
          {file && (
            <button className="pill" onClick={() => setFile('')}>
              <Paperclip size={13} />
              {file}
              <X size={12} />
            </button>
          )}
          {pinned && (
            <button className="pill" onClick={() => setPinned('')}>
              <Sparkles size={13} />
              {pinned}
              <X size={12} />
            </button>
          )}
        </div>
      )}
      <textarea
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
        placeholder={page === 'home' ? 'Ask anything across your sources…' : 'Ask a follow-up…'}
        aria-label="Ask a question"
      />
      <div className="between cd-compose-tools">
        <div className="row">
          <button
            className="icon-btn cd-plus"
            title="Add context"
            aria-label="Add context"
            onClick={() => setPopup('attach')}
          >
            <Plus size={18} />
          </button>
          <button className="cd-select" aria-label="Select sources" onClick={() => setPopup('sources')}>
            <Layers3 size={15} />
            {enabled.length} source{enabled.length !== 1 ? 's' : ''} <ChevronDown size={13} />
          </button>
        </div>
        <div className="row">
          <button className="cd-select" onClick={() => setPopup('models')} aria-label="Select model">
            {model === models[0] ? <Monitor size={15} /> : <Server size={15} />}
            {model} <small>{model === models[0] ? 'Local' : 'Hosted'}</small>
            <ChevronDown size={13} />
          </button>
          <button
            className="cd-send"
            title="Send"
            aria-label="Send question"
            disabled={!text.trim()}
            onClick={send}
          >
            <ArrowUp size={19} />
          </button>
        </div>
      </div>
      {popup && (
        <Modal
          title={{ sources: 'Search scope', models: 'Choose a model', attach: 'Add context' }[popup]}
          onClose={() => setPopup(null)}
        >
          {popup === 'sources' && (
            <div className="stack">
              <p className="muted">
                Choose which sources to search for the next question. Only matching excerpts go to the model.
              </p>
              <div className="cd-results">
                {sources.map((s) => (
                  <button
                    key={s}
                    aria-pressed={enabled.includes(s)}
                    onClick={() =>
                      setEnabled((old) => (old.includes(s) ? old.filter((t) => t !== s) : [...old, s]))
                    }
                  >
                    <SourceIcon source={s} size={18} />
                    {s}
                    <small>{enabled.includes(s) ? <Check /> : 'Off'}</small>
                  </button>
                ))}
              </div>
              <div className="between">
                <button className="btn ghost" onClick={() => go('sources')}>
                  Manage sources
                </button>
                <button className="btn primary" onClick={() => setPopup(null)}>
                  Done
                </button>
              </div>
            </div>
          )}
          {popup === 'models' && (
            <div className="stack">
              <div className="cd-results">
                {models.map((item, i) => (
                  <button
                    key={item}
                    onClick={() => {
                      setModel(item)
                      setPopup(null)
                    }}
                  >
                    {i ? <Server /> : <Monitor />}
                    {item}
                    {item === model && <Check />}
                    <small>{i ? 'Hosted · API' : 'Ollama · On device'}</small>
                  </button>
                ))}
              </div>
              <p className="muted">
                Demo only. A hosted model would receive selected evidence outside this device.
              </p>
              <button className="btn" onClick={() => go('models')}>
                Check provider settings
              </button>
            </div>
          )}
          {popup === 'attach' && (
            <div className="cd-results">
              <button
                onClick={() => {
                  setFile('onboarding.md')
                  setPopup(null)
                }}
              >
                <Paperclip />
                Attach onboarding.md <small>Sample file</small>
              </button>
              <button onClick={() => go('import')}>
                <Plus />
                Import log bundle
              </button>
              <button onClick={() => go('skills')}>
                <Sparkles />
                Pin a skill
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
