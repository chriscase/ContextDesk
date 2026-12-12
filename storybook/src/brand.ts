import identity from '../../branding.toml?raw'
const product = identity
  .split('[product]')[1]
  ?.split('[')[0]
  .match(/^name\s*=\s*"([^"]+)"/m)
if (!product) throw new Error('Missing product.name in branding.toml')
export const brand = product[1]
