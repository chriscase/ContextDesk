import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Activity, BrainCircuit, Cable, Database, Folder, X } from 'lucide-react'
import type { Source } from './model'

export function Mark({ size = 30 }: { size?: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".75" y2="1">
          <stop stopColor="#d7ccff" />
          <stop offset=".45" stopColor="#a482ff" />
          <stop offset="1" stopColor="#6854fd" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M16.6 1.6a3 3 0 0 1 2.8 0L33 9.2l-7 4-8-4.4-8.7 4.8v9.7l8.7 4.9 8-4.5 7 3.9-13.6 7.1a3 3 0 0 1-2.8 0L3.8 27.6a3 3 0 0 1-1.5-2.7V11.4a3 3 0 0 1 1.5-2.6z"
      />
      <path fill="#9278ff" d="M12.4 15.6 18 12.5l5.6 3.1v6.1L18 25l-5.6-3.3z" />
      <path fill="#bdafff" d="M12.4 15.6 18 12.5l5.6 3.1L18 19z" />
      <path fill="#72d9ff" d="m26.6 16.5 6.4-3.6v6.9l-6.4 3.5z" />
    </svg>
  )
}

export function SourceIcon({ source, size = 22 }: { source: Source; size?: number }) {
  const glyphs = {
    Confluence: (
      <>
        <path fill="#2684ff" d="M2 16c4-8 5-9 11-6l5 2-3 6-5-2c-2-1-3 .7-4 3z" />
        <path fill="#539cff" d="M22 8c-4 8-5 9-11 6l-5-2 3-6 5 2c2 1 3-.7 4-3z" />
      </>
    ),
    GitHub: (
      <path
        fill="currentColor"
        d="M12 1a11 11 0 0 0-3.5 21.4c.5.1.7-.2.7-.5v-2c-3.1.7-3.7-1.3-3.7-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7 0-.7 0-.7 1.1 0 1.7 1.1 1.7 1.1 1 1.7 2.6 1.2 3.2 1 .1-.7.4-1.2.7-1.5-2.4-.3-5-1.2-5-5.5 0-1.2.4-2.2 1.2-3-.2-.4-.6-1.5.1-3 0 0 1-.4 3.1 1a11 11 0 0 1 5.5 0c2.1-1.4 3.1-1 3.1-1 .7 1.5.3 2.6.1 3 .8.8 1.2 1.8 1.2 3 0 4.3-2.6 5.2-5 5.5.4.4.7 1 .7 2v3c0 .3.2.6.7.5A11 11 0 0 0 12 1"
      />
    ),
    Jira: <path fill="#408aff" d="M3 4h18v7h-6V9H8zM3 10h12v7h-5v-2H8zM3 16h7v6z" />,
    Slack: (
      <g strokeWidth="4" strokeLinecap="round">
        <path stroke="#35c5ee" d="M4 9h5m0-5v.2" />
        <path stroke="#35b789" d="M15 4v5m5 0h-.2" />
        <path stroke="#ebb22c" d="M20 15h-5m0 5v-.2" />
        <path stroke="#e01e5a" d="M9 20v-5m-5 0h.2" />
      </g>
    ),
  }
  if (source in glyphs)
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
        {glyphs[source as keyof typeof glyphs]}
      </svg>
    )
  const Icon = {
    PostgreSQL: Database,
    'Local files': Folder,
    MCP: Cable,
    Logs: Activity,
    Memory: BrainCircuit,
  }[source as Exclude<Source, keyof typeof glyphs>]
  const color = { 'Local files': 'amber', PostgreSQL: 'blue', Logs: 'green', MCP: 'green', Memory: 'accent' }[
    source as Exclude<Source, keyof typeof glyphs>
  ]
  return <Icon width={size} height={size} color={`var(--${color})`} />
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-labelledby={id}
      ref={ref}
      className="cd-modal"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.matches(':hover')) onClose()
      }}
    >
      <header className="between">
        <h2 id={id}>{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
