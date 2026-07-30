import {
  acceptContract as acceptContractRevision,
  addCondition,
  confirmCondition as confirmContractCondition,
  emptyContract,
  isAgreed,
  isApproved,
  removeCondition,
  unmetRequiredConditions,
  updateCondition,
  type ConditionDraft,
} from './contract'
import { feeBreakdown } from './money'
import { heldInTrust, post } from './treasury'
import type { Deal, DealStatus, FeePayer, Party } from './types'

export class EscrowError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EscrowError'
  }
}

/** Statuses in which the condition set may still be negotiated: nothing is held yet. */
const NEGOTIABLE: DealStatus[] = ['negotiating', 'agreed', 'approved']

export interface DealDraft {
  title: string
  subject: string
  buyer: string
  seller: string
  amount: number
  currency: string
  feeBps: number
  feePayer: FeePayer
}

export function createDeal(draft: DealDraft, id: string, now: string): Deal {
  if (!Number.isInteger(draft.amount) || draft.amount <= 0) {
    throw new EscrowError('deal amount must be a positive integer of minor units')
  }
  return {
    id,
    ...draft,
    status: 'negotiating',
    contract: emptyContract(),
    ledger: [],
    createdAt: now,
  }
}

export function dealFees(deal: Deal) {
  return feeBreakdown(deal.amount, deal.feeBps, deal.feePayer)
}

function requireNegotiable(deal: Deal): void {
  if (!NEGOTIABLE.includes(deal.status)) {
    throw new EscrowError(`contract is locked: a ${deal.status} deal cannot be renegotiated`)
  }
}

/** Any amendment drops the deal back to negotiating and voids SCrow approval. */
function afterAmendment(deal: Deal, contract: Deal['contract']): Deal {
  return { ...deal, contract, status: 'negotiating' }
}

export function proposeCondition(deal: Deal, draft: ConditionDraft, id: string): Deal {
  requireNegotiable(deal)
  return afterAmendment(deal, addCondition(deal.contract, draft, id))
}

export function amendCondition(deal: Deal, id: string, draft: Partial<ConditionDraft>): Deal {
  requireNegotiable(deal)
  return afterAmendment(deal, updateCondition(deal.contract, id, draft))
}

export function withdrawCondition(deal: Deal, id: string): Deal {
  requireNegotiable(deal)
  return afterAmendment(deal, removeCondition(deal.contract, id))
}

export function acceptContract(deal: Deal, party: Party): Deal {
  requireNegotiable(deal)
  if (deal.contract.conditions.length === 0) {
    throw new EscrowError('cannot accept a contract with no conditions')
  }
  const contract = acceptContractRevision(deal.contract, party)
  return { ...deal, contract, status: isAgreed(contract) ? 'agreed' : 'negotiating' }
}

/**
 * SCrow's approval freezes the agreed revision. Release is only ever performed
 * by the app against this approved revision.
 */
export function approveContract(deal: Deal): Deal {
  if (deal.status !== 'agreed') {
    throw new EscrowError('only a contract agreed by both parties can be approved')
  }
  return {
    ...deal,
    contract: { ...deal.contract, approvedRevision: deal.contract.revision },
    status: 'approved',
  }
}

export function fundEscrow(deal: Deal, now: string): Deal {
  if (deal.status !== 'approved') {
    throw new EscrowError('escrow can only be funded after SCrow approves the contract')
  }
  const { fundingRequired } = dealFees(deal)
  return {
    ...deal,
    status: 'funded',
    ledger: post(deal.ledger, {
      dealId: deal.id,
      from: 'buyer',
      to: 'holding',
      amount: fundingRequired,
      memo: 'Buyer deposit into trust',
      at: now,
    }),
  }
}

export function confirmCondition(deal: Deal, conditionId: string, party: Party): Deal {
  if (deal.status !== 'approved' && deal.status !== 'funded') {
    throw new EscrowError('conditions can only be confirmed on an approved deal')
  }
  return { ...deal, contract: confirmContractCondition(deal.contract, conditionId, party) }
}

export interface ReleaseEvaluation {
  allowed: boolean
  blockers: string[]
}

/** The single gate for releasing trust funds. */
export function evaluateRelease(deal: Deal): ReleaseEvaluation {
  const blockers: string[] = []
  if (deal.status !== 'funded') {
    blockers.push(`deal must be funded to release (currently ${deal.status})`)
  }
  if (!isApproved(deal.contract)) {
    blockers.push('contract revision in force has not been approved by SCrow')
  }
  for (const condition of unmetRequiredConditions(deal.contract)) {
    blockers.push(`unmet condition: ${condition.text}`)
  }
  const { fundingRequired } = dealFees(deal)
  if (deal.status === 'funded' && heldInTrust(deal.ledger) < fundingRequired) {
    blockers.push('funds held in trust are short of the agreed amount')
  }
  return { allowed: blockers.length === 0, blockers }
}

export function releaseEscrow(deal: Deal, now: string): Deal {
  const { allowed, blockers } = evaluateRelease(deal)
  if (!allowed) throw new EscrowError(`release blocked: ${blockers.join('; ')}`)

  const { fee, sellerProceeds } = dealFees(deal)
  let ledger = post(deal.ledger, {
    dealId: deal.id,
    from: 'holding',
    to: 'seller',
    amount: sellerProceeds,
    memo: 'Release to seller on approved conditions',
    at: now,
  })
  if (fee > 0) {
    ledger = post(ledger, {
      dealId: deal.id,
      from: 'holding',
      to: 'scrow_fee',
      amount: fee,
      memo: `SCrow service fee (${deal.feeBps / 100}%)`,
      at: now,
    })
  }
  return { ...deal, status: 'released', ledger }
}

export function refundEscrow(deal: Deal, now: string, reason: string): Deal {
  if (deal.status !== 'funded') {
    throw new EscrowError('only funded escrow can be refunded')
  }
  return {
    ...deal,
    status: 'refunded',
    ledger: post(deal.ledger, {
      dealId: deal.id,
      from: 'holding',
      to: 'buyer',
      amount: heldInTrust(deal.ledger),
      memo: `Refund to buyer: ${reason}`,
      at: now,
    }),
  }
}

export function cancelDeal(deal: Deal): Deal {
  if (deal.status === 'funded') {
    throw new EscrowError('refund the trust balance before cancelling a funded deal')
  }
  if (deal.status === 'released' || deal.status === 'refunded' || deal.status === 'cancelled') {
    throw new EscrowError(`a ${deal.status} deal cannot be cancelled`)
  }
  return { ...deal, status: 'cancelled' }
}
