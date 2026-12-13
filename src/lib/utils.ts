export const money = (value: number) =>
  new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
export function eventDate(value?: string, short = false) {
  if (!value) return 'Da decidere'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Da decidere'
  return new Intl.DateTimeFormat(
    'it-IT',
    short ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' },
  ).format(date)
}
export function countdown(value?: string) {
  const delta = value ? Math.max(0, new Date(value).getTime() - Date.now()) : 0
  return {
    days: Math.floor(delta / 86400000),
    hours: Math.floor(delta / 3600000) % 24,
    minutes: Math.floor(delta / 60000) % 60,
  }
}
export function safeUrl(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}
