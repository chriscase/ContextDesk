import type { Source } from './model'
import { examples } from './workspace'

type Evidence = {
  source: Source
  path: string
  title: string
  excerpt: string
  updated: string
  topic: number
}
export const evidence: Evidence[] = [
  {
    source: 'Confluence',
    path: 'IT / Service catalog',
    title: 'Software access',
    updated: '2 days ago',
    topic: 0,
    excerpt:
      'Open the IT service catalog and select Engineering Tools → GitHub Copilot. Enter your company GitHub handle and team. The request goes to your manager for approval.',
  },
  {
    source: 'Confluence',
    path: 'Engineering / Getting started',
    title: 'Developer onboarding',
    updated: '5 days ago',
    topic: 0,
    excerpt:
      'After your manager approves your seat, sign in to GitHub Copilot in your editor with your company GitHub account. Authorize the organization through SSO.',
  },
  {
    source: 'Logs',
    path: 'payments.log / Event 16954',
    title: 'Payments service',
    updated: '14:32:02.104 UTC',
    topic: 1,
    excerpt:
      'ERROR · Pool exhausted · 40/40 in use. Trace 8fa21d. The pool had no available connections when this event was logged.',
  },
  {
    source: 'Logs',
    path: 'gateway.jsonl / Event 16967',
    title: 'API gateway',
    updated: '14:32:02.481 UTC',
    topic: 1,
    excerpt:
      'ERROR · 504 · POST /checkout. Trace 8fa21d. The gateway returned a timeout response for the same request.',
  },
  {
    source: 'Confluence',
    path: 'IT / Employee resources',
    title: 'Benefits enrollment',
    updated: '3 days ago',
    topic: 2,
    excerpt:
      'Go to the People portal and sign in with your work account. Choose Benefits → Manage elections to update coverage or review your current selections.',
  },
  {
    source: 'GitHub',
    path: 'checkout-api / Releases',
    title: 'Release v2.18.4',
    updated: '14:29 UTC',
    topic: 3,
    excerpt:
      'Checkout deployment v2.18.4 rolled out at 14:29 UTC. This release includes retry changes. The changelog alone cannot explain a timeout.',
  },
  {
    source: 'MCP',
    path: 'Service catalog / Ownership',
    title: 'Service owners',
    updated: '12 minutes ago',
    topic: 4,
    excerpt:
      'The Payments team owns checkout-api. On-call requests should include a trace identifier, an affected service and the time window in UTC.',
  },
  {
    source: 'PostgreSQL',
    path: 'orders / Payment attempts',
    title: 'Payment retries',
    updated: '8 minutes ago',
    topic: 5,
    excerpt:
      'The order summary lists 42 payment attempts from 14:30 to 14:35 UTC. Seven were retries. This summary has no trace identifiers.',
  },
  {
    source: 'Local files',
    path: 'Runbooks / handoff.md',
    title: 'Incident handoff',
    updated: 'Yesterday',
    topic: 6,
    excerpt:
      'Attach the frozen evidence set, summarize what is still unknown, then ask a second reviewer to compare the findings.',
  },
]
export const questions = [
  ...examples,
  'What changed in the checkout release?',
  'Who owns checkout-api?',
  'How many payments were retried?',
  'How do I hand off an incident?',
]
export const topics = [
  'GitHub Copilot access',
  'Checkout latency',
  'Benefits enrollment',
  'Checkout release',
  'Checkout owner',
  'Payment attempts',
  'Incident handoff',
]
export function topicOf(question: string) {
  return [
    /copilot|onboard|editor|seat|sso|github access/i,
    /latency|timeout|trace|8fa21d|504|pool|\blogs?\b|what happened/i,
    /benefits?|enroll|\bhr\b|people portal/i,
    /release|deploy|version/i,
    /owns?|ownership|owner|on.call/i,
    /retr(y|ied|ies)|payment attempts/i,
    /hand.?off/i,
  ].findIndex((rule) => rule.test(question))
}
