import type { CSSProperties } from 'react'
import tokens from '../design/tokens.json'
import type { Session } from './mobileAppData'

// Keep the handset and its gallery controls on the same relative type scale.
function typeRoles(scale = 1) {
  return Object.entries(tokens.type).map(([key, t]) => [
    '--studio-type-' + key,
    t.weight +
      ' ' +
      (t.size / tokens.type.body.size) * scale +
      'rem/' +
      t.lineHeight +
      ' var(--' +
      t.family +
      ')',
  ])
}

export const guideTarget = { minHeight: tokens.target.touch }
export const mobileAppStyle = Object.fromEntries([
  ...tokens.space.map((n, i) => ['--studio-space-' + (i + 1), n + 'px']),
  ...Object.entries(tokens.radius).map(([name, n]) => ['--studio-radius-' + name, n + 'px']),
  ...typeRoles(),
  ['--studio-target-touch', tokens.target.touch + 'px'],
  ['--studio-focus-width', tokens.focus.width + 'px'],
  ['--studio-focus-offset', tokens.focus.offset + 'px'],
  ['--studio-motion', tokens.motion.duration + 'ms'],
  ['--studio-on-primary', tokens.base.dark['on-primary']],
]) as CSSProperties

// Follow the simulated system appearance by default. Explicit choices change
// only the handset, including its sheets and native controls.
export function handsetStyle({ settings }: Session): CSSProperties {
  const theme = settings.theme === 'Dark' ? 'dark' : settings.theme === 'Light' ? 'light' : undefined
  const palette = theme ? Object.entries(tokens.base[theme]).map(([key, value]) => ['--' + key, value]) : []
  const type = settings.enlarged ? typeRoles(1.25) : []
  return { ...Object.fromEntries([...palette, ...type]), colorScheme: theme }
}
