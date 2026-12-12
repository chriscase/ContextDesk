// Metro substitutes Hosted.web.tsx only for web exports. Native clients never
// load the web session adapter or access browser credentials.
export const isHosted = false
export function Hosted(_props: { toggleTheme: () => void }) {
  return null
}
