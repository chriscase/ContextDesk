import type { Page } from './model'
import {
  Activity,
  BookOpen,
  Bot,
  Boxes,
  BrainCircuit,
  Cable,
  ClipboardCheck,
  Code2,
  Database,
  FileSearch,
  Gauge,
  House,
  Layers3,
  MessagesSquare,
  MessageSquareText,
  Network,
  PanelsTopLeft,
  Radio,
  Server,
  Settings2,
  ShieldCheck,
  Smartphone,
  SquareTerminal,
  Upload,
  Waypoints,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export const chapters = [
  'Workspace',
  'Connections',
  'Investigations',
  'War Room',
  'GrokPtah',
  'Mobile',
] as const
export type Story = {
  name: string
  icon: LucideIcon
  chapter: (typeof chapters)[number]
  tryIt: string
  proposal?: boolean
}
export const stories: Record<Page, Story> = {
  home: {
    name: 'Home',
    icon: House,
    chapter: 'Workspace',
    tryIt: 'Start a question or resume work across connected tools.',
  },
  ask: {
    name: 'Ask',
    icon: MessageSquareText,
    chapter: 'Workspace',
    tryIt: 'Inspect a citation and propose a memory from an answer.',
  },
  archive: {
    name: 'History',
    icon: BookOpen,
    chapter: 'Workspace',
    tryIt: 'Resume a conversation or recover it from the trash.',
  },
  research: {
    name: 'Search',
    icon: FileSearch,
    chapter: 'Workspace',
    tryIt: 'Compare passages across sources before asking a question.',
  },
  memory: {
    name: 'Memory',
    icon: BrainCircuit,
    chapter: 'Workspace',
    tryIt: 'Edit a proposed fact, then accept or discard it.',
  },
  skills: {
    name: 'Skills',
    icon: Boxes,
    chapter: 'Workspace',
    tryIt: 'Inspect a playbook and pin it to the next chat.',
  },
  personal: {
    name: 'Personal workspace',
    icon: House,
    chapter: 'Workspace',
    tryIt: 'Plan a train trip with personal files and a saved preference.',
    proposal: true,
  },
  welcome: {
    name: 'First run',
    icon: PanelsTopLeft,
    chapter: 'Connections',
    tryIt: 'Choose workspace folders, a model and a preflight check.',
  },
  sources: {
    name: 'Sources',
    icon: Database,
    chapter: 'Connections',
    tryIt: 'Inspect the scope of a connection and its last check.',
  },
  connect: {
    name: 'Add source',
    icon: Cable,
    chapter: 'Connections',
    tryIt: 'Connect just the spaces you need and test access.',
  },
  models: {
    name: 'Models',
    icon: Settings2,
    chapter: 'Connections',
    tryIt: 'Compare a local model and a hosted profile before sending data.',
  },
  access: {
    name: 'Permissions',
    icon: ShieldCheck,
    chapter: 'Connections',
    tryIt: 'Review what can be read, saved or exported.',
  },
  import: {
    name: 'Import logs',
    icon: Upload,
    chapter: 'Investigations',
    tryIt: 'Review two logs and their timestamps before local import.',
  },
  logs: {
    name: 'Log Explorer',
    icon: Activity,
    chapter: 'Investigations',
    tryIt: 'Follow one trace between two services, 377 ms apart.',
  },
  map: {
    name: 'Evidence map',
    icon: Network,
    chapter: 'Investigations',
    tryIt: 'Separate a shared trace from events that only overlap in time.',
    proposal: true,
  },
  quality: {
    name: 'Log quality',
    icon: Gauge,
    chapter: 'Investigations',
    tryIt: 'Check evidence quality and missing context before drawing conclusions.',
  },
  console: {
    name: 'Console',
    icon: SquareTerminal,
    chapter: 'Investigations',
    tryIt: 'Try the same case with CLI commands and synthetic output.',
  },
  team: {
    name: 'Investigations',
    icon: Network,
    chapter: 'War Room',
    tryIt: 'Review team access and choose which incident to investigate.',
  },
  war: {
    name: 'War Room',
    icon: Radio,
    chapter: 'War Room',
    tryIt: 'Review the shared timeline and add a note to INC-248.',
  },
  review: {
    name: 'Compare & decide',
    icon: Layers3,
    chapter: 'War Room',
    tryIt: 'Compare independent analyses and record a human decision.',
  },
  agents: {
    name: 'Agents',
    icon: Bot,
    chapter: 'GrokPtah',
    tryIt: 'Inspect persistent agents and their routines.',
  },
  run: {
    name: 'Run #184',
    icon: Waypoints,
    chapter: 'GrokPtah',
    tryIt: 'Check the host, task and request, then grant or deny one test run.',
  },
  build: {
    name: 'Build session',
    icon: Code2,
    chapter: 'GrokPtah',
    tryIt: 'Follow a proposed case handoff into the coding workspace.',
    proposal: true,
  },
  service: {
    name: 'Service home',
    icon: Server,
    chapter: 'GrokPtah',
    tryIt: 'Inspect the private host and its connected devices.',
  },
  mobile: {
    name: 'Companion',
    icon: Smartphone,
    chapter: 'Mobile',
    tryIt: 'Resume a question or check on an agent from your phone.',
    proposal: true,
  },
  answer: {
    name: 'Cited answer',
    icon: BookOpen,
    chapter: 'Mobile',
    tryIt: 'Find onboarding instructions and verify them on a small screen.',
    proposal: true,
  },
  alert: {
    name: 'Incident brief',
    icon: Radio,
    chapter: 'Mobile',
    tryIt: 'Review the incident and the limits of the evidence.',
    proposal: true,
  },
  watch: {
    name: 'Remote progress',
    icon: Network,
    chapter: 'Mobile',
    tryIt: 'Catch up on Atlas and inspect the pending test request.',
    proposal: true,
  },
  approval: {
    name: 'One-time approval',
    icon: ClipboardCheck,
    chapter: 'Mobile',
    tryIt: 'Grant or deny the request and see the receipt back on desktop.',
    proposal: true,
  },
  catalog: {
    name: 'Storybook',
    icon: PanelsTopLeft,
    chapter: 'Workspace',
    tryIt: 'Browse the design collection.',
  },
}
export const pages = (Object.keys(stories) as Page[]).filter((page) => page !== 'catalog')
export const recent = [
  { page: 'ask', icon: MessagesSquare, title: 'GitHub Copilot access' },
  { page: 'logs', icon: Activity, title: 'Checkout latency' },
  { page: 'run', icon: Bot, title: 'Pool regression test' },
] as const
