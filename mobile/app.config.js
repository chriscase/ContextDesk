import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../branding.toml', import.meta.url), 'utf8')
const product = source.split('[product]')[1]?.split('[')[0]
const name = product?.match(/^name\s*=\s*"([^"]+)"/m)?.[1]
const slug = product?.match(/^slug\s*=\s*"([^"]+)"/m)?.[1]
if (!name || !slug) throw new Error('Missing product.name or product.slug in branding.toml')

export default {
  name,
  slug: slug + '-companion',
  version: '0.1.0',
  platforms: ['ios', 'android', 'web'],
  web: { bundler: 'metro' },
  android: { blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.CAMERA'] },
}
