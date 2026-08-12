export interface FormatCurrencyOptions {
  compact?: boolean
  currencyDisplay?: Intl.NumberFormatOptions['currencyDisplay']
  locale?: string
  maximumFractionDigits?: number
}

export function formatCurrency(
  amount: number,
  currency = 'USD',
  compactOrOptions: boolean | FormatCurrencyOptions = false
): string {
  const options =
    typeof compactOrOptions === 'boolean' ? { compact: compactOrOptions } : compactOrOptions
  const normalizedCurrency = /^[A-Za-z]{3}$/.test(currency.trim()) ? currency.toUpperCase() : 'USD'
  const maximumFractionDigits =
    options.maximumFractionDigits ?? (amount % 1 === 0 ? 0 : 2)

  return new Intl.NumberFormat(options.locale ?? 'en-US', {
    style: 'currency',
    currency: normalizedCurrency,
    currencyDisplay: options.currencyDisplay ?? 'code',
    maximumFractionDigits,
    notation: options.compact ? 'compact' : 'standard',
  }).format(amount)
}
