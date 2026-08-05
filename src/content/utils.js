const monthFormatter = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })

export function sortNewestFirst(entries, dateField) {
  return [...entries].sort((a, b) => b[dateField].localeCompare(a[dateField]))
}

export function formatMonthRange(startDate, endDate) {
  const format = (date) => monthFormatter.format(new Date(`${date}T00:00:00.000Z`))
  return `${format(startDate)} – ${endDate ? format(endDate) : 'Present'}`
}
