import { describe, expect, it } from 'vitest'
import {
  acceptContract,
  amendCondition,
  approveContract,
  cancelDeal,
  confirmCondition,
  createDeal,
  EscrowError,
  evaluateRelease,
  fundEscrow,
  proposeCondition,
  refundEscrow,
  releaseEscrow,
} from '../escrow'
import { balances, heldInTrust } from '../treasury'
import { agreedDeal, CONDITION, fundedDeal, makeDeal, NOW } from './fixtures'

describe('deal lifecycle', () => {
  it('walks negotiating -> agreed -> approved -> funded -> released', () => {
    const deal = fundedDeal()
    expect(deal.status).toBe('funded')
    const released = releaseEscrow(confirmCondition(deal, 'cond-1', 'buyer'), NOW)
    expect(released.status).toBe('released')
  })

  it('rejects a non-positive price', () => {
    expect(() => createDeal({ ...makeDeal(), amount: 0 }, 'deal-2', NOW)).toThrow(EscrowError)
  })

  it('refuses approval before both parties agree', () => {
    const deal = acceptContract(proposeCondition(makeDeal(), CONDITION, 'cond-1'), 'buyer')
    expect(() => approveContract(deal)).toThrow(EscrowError)
  })

  it('refuses funding before SCrow approves', () => {
    expect(() => fundEscrow(agreedDeal(), NOW)).toThrow(EscrowError)
  })

  it('locks the contract once funded', () => {
    expect(() => amendCondition(fundedDeal(), 'cond-1', { text: 'changed' })).toThrow(EscrowError)
  })

  it('reverts an approved deal to negotiating when a condition is amended', () => {
    const approved = approveContract(agreedDeal())
    const amended = amendCondition(approved, 'cond-1', { text: 'Seller ships within 3 days' })
    expect(amended.status).toBe('negotiating')
    expect(() => fundEscrow(amended, NOW)).toThrow(EscrowError)
  })
})

describe('evaluateRelease', () => {
  it('blocks release while a required condition is unmet', () => {
    const { allowed, blockers } = evaluateRelease(fundedDeal())
    expect(allowed).toBe(false)
    expect(blockers).toEqual([`unmet condition: ${CONDITION.text}`])
    expect(() => releaseEscrow(fundedDeal(), NOW)).toThrow(EscrowError)
  })

  it('blocks release of an approved but unfunded deal', () => {
    const deal = confirmCondition(approveContract(agreedDeal()), 'cond-1', 'buyer')
    expect(evaluateRelease(deal).blockers).toEqual([
      'deal must be funded to release (currently approved)',
    ])
  })

  it('allows release once conditions are confirmed by the counterparty', () => {
    const deal = confirmCondition(fundedDeal(), 'cond-1', 'buyer')
    expect(evaluateRelease(deal)).toEqual({ allowed: true, blockers: [] })
  })

  it('ignores conditions that are not required for release', () => {
    const deal = proposeCondition(
      makeDeal(),
      { text: 'Seller leaves feedback', responsibleParty: 'seller', requiredForRelease: false },
      'cond-optional',
    )
    const funded = fundEscrow(
      approveContract(acceptContract(acceptContract(deal, 'buyer'), 'seller')),
      NOW,
    )
    expect(evaluateRelease(funded).allowed).toBe(true)
  })
})

describe('trust accounting', () => {
  it('moves the full funding amount into the holding account', () => {
    const deal = fundedDeal()
    expect(heldInTrust(deal.ledger)).toBe(120_000)
  })

  it('pays the seller and the SCrow fee out of holding, leaving nothing behind', () => {
    const deal = releaseEscrow(confirmCondition(fundedDeal(), 'cond-1', 'buyer'), NOW)
    expect(balances(deal.ledger)).toEqual({
      buyer: -120_000,
      seller: 117_000,
      holding: 0,
      scrow_fee: 3_000,
    })
  })

  it('collects the fee on top of the price when the buyer pays it', () => {
    const funded = fundedDeal({ feePayer: 'buyer' })
    const deal = releaseEscrow(confirmCondition(funded, 'cond-1', 'buyer'), NOW)
    expect(balances(deal.ledger)).toEqual({
      buyer: -123_000,
      seller: 120_000,
      holding: 0,
      scrow_fee: 3_000,
    })
  })

  it('returns the whole trust balance to the buyer on refund', () => {
    const deal = refundEscrow(fundedDeal(), NOW, 'item never shipped')
    expect(deal.status).toBe('refunded')
    expect(balances(deal.ledger)).toEqual({
      buyer: 0,
      seller: 0,
      holding: 0,
      scrow_fee: 0,
    })
  })

  it('never releases twice', () => {
    const released = releaseEscrow(confirmCondition(fundedDeal(), 'cond-1', 'buyer'), NOW)
    expect(() => releaseEscrow(released, NOW)).toThrow(EscrowError)
    expect(() => refundEscrow(released, NOW, 'double dip')).toThrow(EscrowError)
  })

  it('refuses to cancel a deal that still holds funds', () => {
    expect(() => cancelDeal(fundedDeal())).toThrow(EscrowError)
    expect(cancelDeal(agreedDeal()).status).toBe('cancelled')
  })
})
