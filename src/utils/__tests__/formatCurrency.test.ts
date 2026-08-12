import { describe, expect, it } from 'vitest'

import { formatCurrency } from '@/utils/formatCurrency'

describe('formatCurrency', () => {
  it('formats explicit currencies instead of relabeling an amount', () => {
    expect(formatCurrency(4_700, 'MYR', { currencyDisplay: 'narrowSymbol', locale: 'en-MY' })).toMatch(
      /RM\s*4,700/
    )
    expect(formatCurrency(36_500, 'THB')).toMatch(/THB\s*36,500/)
    expect(formatCurrency(1_000, 'USD')).toMatch(/USD\s*1,000/)
  })
})
