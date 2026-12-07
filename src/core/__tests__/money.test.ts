import { describe, expect, it } from 'vitest'
import { feeBreakdown, feeForAmount, parseMoney } from '../money'

describe('feeForAmount', () => {
  it('rounds half up to whole minor units', () => {
    expect(feeForAmount(1_999, 250)).toBe(50) // 49.975
    expect(feeForAmount(1_00, 250)).toBe(3) // 2.5
  })

  it('rejects fractional or out-of-range inputs', () => {
    expect(() => feeForAmount(10.5, 250)).toThrow(RangeError)
    expect(() => feeForAmount(-1, 250)).toThrow(RangeError)
    expect(() => feeForAmount(1_000, 10_001)).toThrow(RangeError)
  })
})

describe('feeBreakdown', () => {
  it('charges the seller by default', () => {
    expect(feeBreakdown(120_000, 250, 'seller')).toEqual({
      fee: 3_000,
      buyerFee: 0,
      sellerFee: 3_000,
      fundingRequired: 120_000,
      sellerProceeds: 117_000,
    })
  })

  it('adds the fee on top of the price when the buyer pays', () => {
    const { fundingRequired, sellerProceeds } = feeBreakdown(120_000, 250, 'buyer')
    expect(fundingRequired).toBe(123_000)
    expect(sellerProceeds).toBe(120_000)
  })

  it('splits an odd fee without losing a minor unit', () => {
    const { fee, buyerFee, sellerFee, fundingRequired, sellerProceeds } = feeBreakdown(
      1_00,
      250,
      'split',
    )
    expect(fee).toBe(3)
    expect(buyerFee).toBe(1)
    expect(sellerFee).toBe(2)
    expect(fundingRequired).toBe(sellerProceeds + fee)
  })
})

describe('parseMoney', () => {
  it('parses major units into minor units', () => {
    expect(parseMoney('1,250.50')).toBe(125_050)
    expect(parseMoney('12')).toBe(1_200)
  })

  it('rejects malformed amounts', () => {
    expect(parseMoney('1.234')).toBeNull()
    expect(parseMoney('abc')).toBeNull()
    expect(parseMoney('-5')).toBeNull()
  })
})
