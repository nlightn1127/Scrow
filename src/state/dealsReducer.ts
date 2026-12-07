import type { ConditionDraft } from '../core/contract'
import {
  acceptContract,
  amendCondition,
  approveContract,
  cancelDeal,
  confirmCondition,
  createDeal,
  EscrowError,
  fundEscrow,
  proposeCondition,
  refundEscrow,
  releaseEscrow,
  withdrawCondition,
  type DealDraft,
} from '../core/escrow'
import type { Deal, Party } from '../core/types'

export interface DealsState {
  deals: Deal[]
  selectedDealId: string | null
  /** Last rejected action, surfaced to the user instead of thrown. */
  error: string | null
}

export type DealsAction =
  | { type: 'select'; dealId: string }
  | { type: 'createDeal'; draft: DealDraft; id: string; now: string }
  | { type: 'proposeCondition'; dealId: string; draft: ConditionDraft; id: string }
  | { type: 'amendCondition'; dealId: string; conditionId: string; draft: Partial<ConditionDraft> }
  | { type: 'withdrawCondition'; dealId: string; conditionId: string }
  | { type: 'acceptContract'; dealId: string; party: Party }
  | { type: 'approveContract'; dealId: string }
  | { type: 'fundEscrow'; dealId: string; now: string }
  | { type: 'confirmCondition'; dealId: string; conditionId: string; party: Party }
  | { type: 'releaseEscrow'; dealId: string; now: string }
  | { type: 'refundEscrow'; dealId: string; now: string; reason: string }
  | { type: 'cancelDeal'; dealId: string }
  | { type: 'dismissError' }

function mapDeal(state: DealsState, dealId: string, change: (deal: Deal) => Deal): DealsState {
  const target = state.deals.find((deal) => deal.id === dealId)
  if (!target) return { ...state, error: `unknown deal ${dealId}` }
  try {
    const updated = change(target)
    return {
      ...state,
      error: null,
      deals: state.deals.map((deal) => (deal.id === dealId ? updated : deal)),
    }
  } catch (error) {
    if (error instanceof EscrowError || error instanceof RangeError) {
      return { ...state, error: error.message }
    }
    throw error
  }
}

export function dealsReducer(state: DealsState, action: DealsAction): DealsState {
  switch (action.type) {
    case 'select':
      return { ...state, selectedDealId: action.dealId, error: null }
    case 'dismissError':
      return { ...state, error: null }
    case 'createDeal':
      try {
        const deal = createDeal(action.draft, action.id, action.now)
        return { deals: [deal, ...state.deals], selectedDealId: deal.id, error: null }
      } catch (error) {
        return { ...state, error: (error as Error).message }
      }
    case 'proposeCondition':
      return mapDeal(state, action.dealId, (deal) =>
        proposeCondition(deal, action.draft, action.id),
      )
    case 'amendCondition':
      return mapDeal(state, action.dealId, (deal) =>
        amendCondition(deal, action.conditionId, action.draft),
      )
    case 'withdrawCondition':
      return mapDeal(state, action.dealId, (deal) => withdrawCondition(deal, action.conditionId))
    case 'acceptContract':
      return mapDeal(state, action.dealId, (deal) => acceptContract(deal, action.party))
    case 'approveContract':
      return mapDeal(state, action.dealId, approveContract)
    case 'fundEscrow':
      return mapDeal(state, action.dealId, (deal) => fundEscrow(deal, action.now))
    case 'confirmCondition':
      return mapDeal(state, action.dealId, (deal) =>
        confirmCondition(deal, action.conditionId, action.party),
      )
    case 'releaseEscrow':
      return mapDeal(state, action.dealId, (deal) => releaseEscrow(deal, action.now))
    case 'refundEscrow':
      return mapDeal(state, action.dealId, (deal) =>
        refundEscrow(deal, action.now, action.reason),
      )
    case 'cancelDeal':
      return mapDeal(state, action.dealId, cancelDeal)
  }
}
