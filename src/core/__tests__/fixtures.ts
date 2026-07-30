import { acceptContract, approveContract, createDeal, fundEscrow, proposeCondition } from '../escrow'
import type { ConditionDraft } from '../contract'
import type { Deal, FeePayer } from '../types'

export const NOW = '2026-01-01T00:00:00.000Z'

export function makeDeal(overrides: Partial<Parameters<typeof createDeal>[0]> = {}): Deal {
  return createDeal(
    {
      title: 'Used road bike',
      subject: '2019 Trek Domane, frame #A1',
      buyer: 'Ada',
      seller: 'Grace',
      amount: 120_000,
      currency: 'USD',
      feeBps: 250,
      feePayer: 'seller' as FeePayer,
      ...overrides,
    },
    'deal-1',
    NOW,
  )
}

export const CONDITION: ConditionDraft = {
  text: 'Seller ships the bike with tracking',
  responsibleParty: 'seller',
  requiredForRelease: true,
}

/** Deal with one required seller obligation, agreed by both parties. */
export function agreedDeal(overrides?: Partial<Parameters<typeof createDeal>[0]>): Deal {
  let deal = proposeCondition(makeDeal(overrides), CONDITION, 'cond-1')
  deal = acceptContract(deal, 'buyer')
  return acceptContract(deal, 'seller')
}

export function fundedDeal(overrides?: Partial<Parameters<typeof createDeal>[0]>): Deal {
  return fundEscrow(approveContract(agreedDeal(overrides)), NOW)
}
