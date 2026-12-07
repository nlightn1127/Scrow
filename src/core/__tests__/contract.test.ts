import { describe, expect, it } from 'vitest'
import {
  acceptContract,
  addCondition,
  confirmCondition,
  emptyContract,
  hasAccepted,
  isAgreed,
  isApproved,
  isConditionMet,
  removeCondition,
  unmetRequiredConditions,
  updateCondition,
} from '../contract'
import { CONDITION } from './fixtures'

function oneConditionContract() {
  return addCondition(emptyContract(), CONDITION, 'cond-1')
}

describe('negotiation', () => {
  it('is agreed only once both parties accept the same revision', () => {
    let contract = oneConditionContract()
    contract = acceptContract(contract, 'buyer')
    expect(isAgreed(contract)).toBe(false)
    contract = acceptContract(contract, 'seller')
    expect(isAgreed(contract)).toBe(true)
  })

  it('is never agreed with an empty condition set', () => {
    let contract = acceptContract(emptyContract(), 'buyer')
    contract = acceptContract(contract, 'seller')
    expect(isAgreed(contract)).toBe(false)
  })

  it.each([
    ['amending a condition', (c: ReturnType<typeof oneConditionContract>) =>
      updateCondition(c, 'cond-1', { text: 'Seller ships within 3 days' })],
    ['adding a condition', (c: ReturnType<typeof oneConditionContract>) =>
      addCondition(c, { ...CONDITION, text: 'Buyer inspects on delivery' }, 'cond-2')],
    ['withdrawing a condition', (c: ReturnType<typeof oneConditionContract>) =>
      removeCondition(c, 'cond-1')],
  ])('invalidates both acceptances and the approval when %s', (_label, amend) => {
    let contract = acceptContract(acceptContract(oneConditionContract(), 'buyer'), 'seller')
    contract = { ...contract, approvedRevision: contract.revision }
    expect(isApproved(contract)).toBe(true)

    contract = amend(contract)

    expect(hasAccepted(contract, 'buyer')).toBe(false)
    expect(hasAccepted(contract, 'seller')).toBe(false)
    expect(isAgreed(contract)).toBe(false)
    expect(isApproved(contract)).toBe(false)
  })
})

describe('condition confirmation', () => {
  it('requires the counterparty to sign off on an obligation', () => {
    const contract = confirmCondition(oneConditionContract(), 'cond-1', 'buyer')
    expect(isConditionMet(contract.conditions[0])).toBe(true)
    expect(unmetRequiredConditions(contract)).toEqual([])
  })

  it('refuses self-confirmation by the responsible party', () => {
    expect(() => confirmCondition(oneConditionContract(), 'cond-1', 'seller')).toThrow(RangeError)
  })

  it('requires both parties for a shared obligation', () => {
    let contract = addCondition(
      emptyContract(),
      { text: 'Both sign the bill of sale', responsibleParty: 'either', requiredForRelease: true },
      'cond-shared',
    )
    contract = confirmCondition(contract, 'cond-shared', 'buyer')
    expect(isConditionMet(contract.conditions[0])).toBe(false)
    contract = confirmCondition(contract, 'cond-shared', 'seller')
    expect(isConditionMet(contract.conditions[0])).toBe(true)
  })

  it('ignores duplicate confirmations', () => {
    let contract = confirmCondition(oneConditionContract(), 'cond-1', 'buyer')
    contract = confirmCondition(contract, 'cond-1', 'buyer')
    expect(contract.conditions[0].confirmations).toEqual(['buyer'])
  })

  it('drops confirmations when the condition text changes', () => {
    let contract = confirmCondition(oneConditionContract(), 'cond-1', 'buyer')
    contract = updateCondition(contract, 'cond-1', { text: 'Seller ships next day' })
    expect(contract.conditions[0].confirmations).toEqual([])
  })

  it('does not report optional conditions as release blockers', () => {
    const contract = addCondition(
      emptyContract(),
      { text: 'Seller leaves feedback', responsibleParty: 'seller', requiredForRelease: false },
      'cond-optional',
    )
    expect(unmetRequiredConditions(contract)).toEqual([])
  })
})
