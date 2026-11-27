export const fmtDate = (iso) => (iso.length === 10 ? new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8)) : new Date(iso)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
export function timeAgo(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 6e4)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}
