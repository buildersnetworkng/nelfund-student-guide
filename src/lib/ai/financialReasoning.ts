export type CurrencyAmount = {
  value: number
  raw: string
  index: number
}

export type FeeDifference = {
  schoolFees: number
  nelfundAmount: number
  difference: number
  direction: 'shortfall' | 'surplus' | 'equal'
  explanation: string
}

const AMOUNT_PATTERN =
  '(?:₦|NGN\\s*)?\\d{1,3}(?:[\\s,]\\d{3})+(?:\\.\\d{1,2})?|(?:₦|NGN\\s*)?\\d+(?:\\.\\d{1,2})?(?:\\s*(?:naira))?'

function parseAmount(raw: string): number | null {
  const normalized = raw
    .replace(/(?:₦|NGN|naira)/gi, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '')
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null
  const value = Number(normalized)
  return Number.isFinite(value) && value >= 0 ? value : null
}

function amountMatches(text: string): CurrencyAmount[] {
  const re = new RegExp(AMOUNT_PATTERN, 'gi')
  const out: CurrencyAmount[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    const value = parseAmount(match[0])
    if (value !== null) out.push({ value, raw: match[0].trim(), index: match.index })
  }
  return out
}

function labeledAmount(text: string, label: RegExp): CurrencyAmount | null {
  const amount = `(${AMOUNT_PATTERN})`
  const re = new RegExp(`${label.source}\\s*(?:is|are|of|:|=)?\\s*${amount}`, 'i')
  const match = re.exec(text)
  if (!match) return null
  const raw = match[1]
  const value = parseAmount(raw)
  return value === null ? null : { value, raw, index: match.index }
}

export function formatNaira(value: number): string {
  return `₦${value.toLocaleString('en-NG', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

export function calculateFeeDifference(text: string): FeeDifference | null {
  const raw = (text || '').trim()
  if (!raw || !/(fee|tuition|amount|balance|shortfall|surplus|difference)/i.test(raw)) return null

  const schoolFees =
    labeledAmount(raw, /(?:school|tuition|bursary|eligible)\s*(?:fees?|charges?)(?:\s+amount)?/) ||
    labeledAmount(raw, /(?:fees?|charges?)\s*(?:shown|billed|expected|eligible)/)
  const nelfundAmount =
    labeledAmount(raw, /(?:confirmed\s+)?(?:applicable\s+)?nelfund(?:\s+loan)?(?:\s+amount)?/) ||
    labeledAmount(raw, /(?:portal|nelfund)\s*(?:amount|funding)(?:\s+shown)?/)

  if (!schoolFees || !nelfundAmount) return null
  if (schoolFees.value === nelfundAmount.value) {
    return {
      schoolFees: schoolFees.value,
      nelfundAmount: nelfundAmount.value,
      difference: 0,
      direction: 'equal',
      explanation: `The mathematical difference is ${formatNaira(0)}.`,
    }
  }

  const difference = schoolFees.value - nelfundAmount.value
  const direction = difference > 0 ? 'shortfall' : 'surplus'
  return {
    schoolFees: schoolFees.value,
    nelfundAmount: nelfundAmount.value,
    difference: Math.abs(difference),
    direction,
    explanation:
      direction === 'shortfall'
        ? `The mathematical difference is ${formatNaira(Math.abs(difference))}: the school-fee amount is higher than the stated NELFUND amount, so there is a potential shortfall.`
        : `The mathematical difference is ${formatNaira(Math.abs(difference))}: the stated NELFUND amount is higher than the school-fee amount, so there is a potential surplus.`,
  }
}

export function hasAmbiguousFeeAmounts(text: string): boolean {
  const raw = (text || '').trim()
  if (!/(fee|tuition|amount|balance|difference)/i.test(raw)) return false
  const amounts = amountMatches(raw)
  return amounts.length > 1 && !calculateFeeDifference(raw)
}
