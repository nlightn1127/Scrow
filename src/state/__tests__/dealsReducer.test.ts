import { describe, expect, it } from 'vitest'
import { evaluateRelease } from '../../core/escrow'
import { dealsReducer, type DealsState } from '../dealsReducer'
import { seedState } from '../seed'

const NOW = '2026-03-01T00:00:00.000Z'

function bike(state: DealsState) {
  const deal = state.deals.find((candidate) => candidate.id === 'deal-bike')
  if (!deal) throw new Error('missing seed deal')
  return deal
}

describe('dealsReducer', () => {
  it('reports rejected actions as errors instead of throwing', () => {
    const state = dealsReducer(seedState(), {
      type: 'releaseEscrow',
      dealId: 'deal-bike',
      now: NOW,
    })
    expect(state.error).toMatch(/release blocked: unmet condition/)
    expect(bike(state).status).toBe('funded')
  })

  it('reports an unknown deal without touching state', () => {
    const before = seedState()
    const after = dealsReducer(before, { type: 'approveContract', dealId: 'nope' })
    expect(after.error).toBe('unknown deal nope')
    expect(after.deals).toBe(before.deals)
  })

  it('releases once both counterparties confirm the required conditions', () => {
    let state = seedState()
    state = dealsReducer(state, {
      type: 'confirmCondition',
      dealId: 'deal-bike',
      conditionId: 'cond-ship',
      party: 'buyer',
    })
    state = dealsReducer(state, {
      type: 'confirmCondition',
      dealId: 'deal-bike',
      conditionId: 'cond-inspect',
      party: 'seller',
    })
    expect(evaluateRelease(bike(state)).allowed).toBe(true)

    state = dealsReducer(state, { type: 'releaseEscrow', dealId: 'deal-bike', now: NOW })
    expect(state.error).toBeNull()
    expect(bike(state).status).toBe('released')
  })

  it('selects a newly created deal', () => {
    const state = dealsReducer(seedState(), {
      type: 'createDeal',
      id: 'deal-new',
      now: NOW,
      draft: {
        title: 'Vintage synth',
        subject: 'Juno-106',
        buyer: 'Ada',
        seller: 'Grace',
        amount: 90_000,
        currency: 'USD',
        feeBps: 250,
        feePayer: 'seller',
      },
    })
    expect(state.selectedDealId).toBe('deal-new')
    expect(state.deals[0].id).toBe('deal-new')
  })
})
