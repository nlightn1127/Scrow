import { describe, expect, it } from 'vitest'
import { balances, feesEarned, heldInTrust, post } from '../treasury'
import { NOW } from './fixtures'

const deposit = { dealId: 'deal-1', from: 'buyer', to: 'holding', memo: 'deposit', at: NOW } as const

describe('post', () => {
  it('appends immutably with a stable sequential id', () => {
    const ledger = post([], { ...deposit, amount: 500 })
    const next = post(ledger, { ...deposit, from: 'holding', to: 'seller', amount: 500 })
    expect(ledger).toHaveLength(1)
    expect(next.map((entry) => entry.id)).toEqual(['deal-1-1', 'deal-1-2'])
  })

  it.each([0, -5, 1.5])('rejects an amount of %s', (amount) => {
    expect(() => post([], { ...deposit, amount })).toThrow(RangeError)
  })

  it('rejects a self-transfer', () => {
    expect(() => post([], { ...deposit, to: 'buyer', amount: 500 })).toThrow(RangeError)
  })
})

describe('balances', () => {
  it('nets every posting and always sums to zero', () => {
    let ledger = post([], { ...deposit, amount: 1_000 })
    ledger = post(ledger, { ...deposit, from: 'holding', to: 'seller', amount: 900, memo: 'payout' })
    ledger = post(ledger, { ...deposit, from: 'holding', to: 'scrow_fee', amount: 100, memo: 'fee' })

    expect(balances(ledger)).toEqual({ buyer: -1_000, seller: 900, holding: 0, scrow_fee: 100 })
    expect(Object.values(balances(ledger)).reduce((a, b) => a + b, 0)).toBe(0)
    expect(heldInTrust(ledger)).toBe(0)
    expect(feesEarned(ledger)).toBe(100)
  })

  it('starts at zero for an empty ledger', () => {
    expect(balances([])).toEqual({ buyer: 0, seller: 0, holding: 0, scrow_fee: 0 })
  })
})
