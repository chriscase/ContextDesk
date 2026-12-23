import { pages } from './stories'
import type { Page } from './model'
const files = import.meta.glob('../plan/0*.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>
const fields = [
  'Story',
  'Screens',
  'Fit',
  'Owner',
  'Depends',
  'Today',
  'Change',
  'Acceptance',
  'Verify',
  'Rollout',
] as const
type Fields = Record<(typeof fields)[number], string>
const names = ['Foundations', 'ContextDesk', 'Spaces & setup', 'GrokPtah', 'Mobile', 'Mobile app']
export const epics = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, contents], index) => {
    const [intro, ...entries] = contents.trim().split(/^## /m)
    const [title, ...body] = intro.slice(2).trim().split('\n\n')
    const epic = 'E' + (index + 1)
    const items = entries.map((md, i) => {
      const [heading, ...rows] = md.trim().split('\n')
      const id = epic + '-' + String(i + 1).padStart(2, '0')
      if (!heading.startsWith(id + ' ') || rows.length !== fields.length) throw Error('Invalid story ' + id)
      const data = {} as Fields
      fields.forEach((key, line) => {
        const prefix = '- **' + key + '** '
        if (!rows[line].startsWith(prefix) || !rows[line].slice(prefix.length).trim())
          throw Error('Invalid ' + id + ' ' + key)
        data[key] = rows[line].slice(prefix.length)
      })
      const screens = data.Screens.split(' ').map((s) => s.slice(1) as Page)
      if (
        !screens.every((key) => pages.some((page) => page === key)) ||
        !['Reuse', 'Extend', 'New'].includes(data.Fit)
      )
        throw Error('Unknown page or fit in ' + id)
      return {
        id,
        epic,
        title: heading.slice(id.length + 1),
        data,
        screens,
        dependencies: data.Depends === 'None' ? [] : data.Depends.split(', '),
        markdown: '## ' + md.trim() + '\n',
      }
    })
    return { id: epic, name: names[index], title, body, items }
  })
export const backlog = epics.flatMap((epic) => epic.items)
export type Ticket = (typeof backlog)[number]
