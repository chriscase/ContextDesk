import { useState } from 'react'
import type { ScreenProps, Source } from './model'

export const sources: Source[] = ['Confluence', 'GitHub', 'PostgreSQL', 'Local files', 'MCP', 'Logs']
export const examples = [
  'How do I get access to GitHub Copilot?',
  'What happened at checkout?',
  'Where can I update my benefits?',
]
export const playbooks = [
  {
    name: 'Incident triage',
    id: 'log-triage',
    summary: 'Compare timestamps, group failures and preserve the evidence.',
    steps: [
      'Check time zones and source coverage.',
      'Align matching traces across services.',
      'Separate observations from possible causes.',
    ],
  },
  {
    name: 'Developer onboarding',
    id: 'onboarding',
    summary: 'Turn a setup guide into a checklist with citations.',
    steps: [
      'Search the Engineering and IT spaces.',
      'Confirm account and approval requirements.',
      'Cite the source for each setup step.',
    ],
  },
  {
    name: 'Decision brief',
    id: 'decision-brief',
    summary: 'Weigh the evidence and flag unresolved questions.',
    steps: [
      'Collect supporting and conflicting passages.',
      'Explain the trade-off for the reader.',
      'List open questions and link to the originals.',
    ],
  },
]
export const models = ['Qwen 3', 'Gateway', 'Anthropic']
export type Note = { title: string; content: string; scope: string; origin: string }
export const notes: Note[] = [
  {
    title: 'Checkout owner',
    content: 'The Payments team owns checkout-api. Include the trace ID and time window in escalations.',
    scope: 'Engineering',
    origin: 'Service catalog',
  },
  {
    title: 'Log review convention',
    content:
      'Display timestamps in UTC when comparing services. Keep original time zones in the exported evidence.',
    scope: 'Personal',
    origin: 'Manual note',
  },
  {
    title: 'Release checklist',
    content: 'The release captain signs off after the checkout smoke test and rollback drill.',
    scope: 'Engineering',
    origin: 'Deployment runbook',
  },
]

export function useDesk() {
  const [thread, setThread] = useState([examples[0]])
  const [enabled, setEnabled] = useState(sources)
  const [model, setModel] = useState(models[0])
  const [pinned, setPinned] = useState('')
  const [saved, setSaved] = useState(notes)
  const [inbox, setInbox] = useState<Note[]>([
    {
      title: 'Incident handoff',
      content: 'Attach a frozen evidence set when asking another team to review an incident.',
      scope: 'Engineering',
      origin: 'War Room playbook',
    },
  ])
  return {
    thread,
    setThread,
    enabled,
    setEnabled,
    model,
    setModel,
    pinned,
    setPinned,
    saved,
    setSaved,
    inbox,
    setInbox,
  }
}
export type DeskProps = ScreenProps & { desk: ReturnType<typeof useDesk> }
