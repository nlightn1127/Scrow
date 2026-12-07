import {
  acceptContract,
  approveContract,
  createDeal,
  fundEscrow,
  proposeCondition,
} from '../core/escrow'
import type { Deal } from '../core/types'
import type { DealsState } from './dealsReducer'

const T0 = '2026-02-02T10:00:00.000Z'

function bikeDeal(): Deal {
  let deal = createDeal(
    {
      title: 'Used road bike',
      subject: '2019 Trek Domane SL5, frame #WTU221',
      buyer: 'Ada Lovelace',
      seller: 'Grace Hopper',
      amount: 120_000,
      currency: 'USD',
      feeBps: 250,
      feePayer: 'seller',
    },
    'deal-bike',
    T0,
  )
  deal = proposeCondition(
    deal,
    {
      text: 'Seller ships the bike insured, with a tracking number shared in-app',
      responsibleParty: 'seller',
      requiredForRelease: true,
    },
    'cond-ship',
  )
  deal = proposeCondition(
    deal,
    {
      text: 'Buyer confirms frame and drivetrain match the listing within 48h of delivery',
      responsibleParty: 'buyer',
      requiredForRelease: true,
    },
    'cond-inspect',
  )
  deal = acceptContract(deal, 'buyer')
  deal = acceptContract(deal, 'seller')
  return fundEscrow(approveContract(deal), T0)
}

function sublesseeDeal(): Deal {
  let deal = createDeal(
    {
      title: 'Apartment sublet deposit',
      subject: 'Unit 4B, 12-month sublet security deposit',
      buyer: 'Katherine Johnson',
      seller: 'Alan Turing',
      amount: 250_000,
      currency: 'USD',
      feeBps: 100,
      feePayer: 'split',
    },
    'deal-sublet',
    T0,
  )
  deal = proposeCondition(
    deal,
    {
      text: 'Both parties countersign the sublet addendum',
      responsibleParty: 'either',
      requiredForRelease: true,
    },
    'cond-addendum',
  )
  return acceptContract(deal, 'seller')
}

export function seedState(): DealsState {
  const deals = [bikeDeal(), sublesseeDeal()]
  return { deals, selectedDealId: deals[0].id, error: null }
}
