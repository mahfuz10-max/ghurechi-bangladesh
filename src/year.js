export const currentYear = String(new Date().getFullYear())
export const bn = (n) => String(n).replace(/\d/g, (x) => '০১২৩৪৫৬৭৮৯'[x])
export const digits = (s) =>
  s
    .replace(/[০-৯]/g, (c) => '০১২৩৪৫৬৭৮৯'.indexOf(c))
    .replace(/\D/g, '')
    .slice(0, 4)
export const validYear = (y) => /^[1-9]\d{3}$/.test(y)
export const defaultTitle = (year) => 'আমার ' + bn(year) + ' সালের ভ্রমণ'
export function changeDate(date, year) {
  if (!date) return ''
  const next = year + date.slice(4)
  return new Date(next + 'T00:00:00Z').toISOString().slice(0, 10) === next
    ? next
    : ''
}
