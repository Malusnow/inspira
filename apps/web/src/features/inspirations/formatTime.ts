export function formatTimestamp(value: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(value)
}

export function formatRelativeTimestamp(value: number) {
  const diff = Date.now() - value
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return "Just now"
  if (diff < hour) return `${Math.floor(diff / minute)} min ago`
  if (diff < day) return `${Math.floor(diff / hour)} hr ago`
  if (diff < 2 * day) return "Yesterday"
  if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric"
  }).format(value)
}

export function formatDetailTimestamp(value: number) {
  const diff = Date.now() - value
  const day = 24 * 60 * 60 * 1000

  if (diff >= 0 && diff < day) {
    return formatRelativeTimestamp(value)
  }

  return formatTimestamp(value)
}
