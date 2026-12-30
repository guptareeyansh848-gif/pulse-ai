import type { Lang } from '@/lib/i18n'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const num = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export function formatINR(value: number) {
  return inr.format(Math.round(value))
}

export function formatCompactINR(value: number, lang: Lang = 'en') {
  const abs = Math.abs(value)
  const crore = lang === 'hi' ? ' करोड़' : ' Cr'
  const lakh = lang === 'hi' ? ' लाख' : ' L'
  if (abs >= 1e7) return `₹${(value / 1e7).toFixed(2)}${crore}`
  if (abs >= 1e5) return `₹${(value / 1e5).toFixed(2)}${lakh}`
  if (abs >= 1e3) return `₹${(value / 1e3).toFixed(1)}K`
  return formatINR(value)
}

export function formatNumber(value: number) {
  return num.format(value)
}

export function formatPercent(value: number, withSign = false) {
  const rounded = Math.round(value * 10) / 10
  const sign = withSign && rounded > 0 ? '+' : ''
  return `${sign}${rounded}%`
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_HI = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस']

export function monthLabel(isoMonth: string, lang: Lang) {
  const [y, m] = isoMonth.split('-').map(Number)
  const names = lang === 'hi' ? MONTHS_HI : MONTHS_EN
  return `${names[m - 1]} ${String(y).slice(2)}`
}

export function shortDate(iso: string, lang: Lang) {
  const [, m, d] = iso.split('-').map(Number)
  const names = lang === 'hi' ? MONTHS_HI : MONTHS_EN
  return `${d} ${names[m - 1]}`
}
