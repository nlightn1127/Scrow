import type { Condition, Contract, Party, Responsibility } from './types'

export interface ConditionDraft {
  text: string
  responsibleParty: Responsibility
  requiredForRelease: boolean
}

export const PARTIES: Party[] = ['buyer', 'seller']

export function emptyContract(): Contract {
  return { conditions: [], revision: 0, acceptances: {}, approvedRevision: null }
}

/**
 * Every change to the condition set invalidates prior sign-off: acceptances are
 * cleared and the revision advances past any SCrow approval.
 */
function amend(contract: Contract, conditions: Condition[]): Contract {
  return { ...contract, conditions, revision: contract.revision + 1, acceptances: {} }
}

export function addCondition(contract: Contract, draft: ConditionDraft, id: string): Contract {
  const condition: Condition = { id, ...draft, text: draft.text.trim(), confirmations: [] }
  if (!condition.text) throw new RangeError('condition text must not be empty')
  return amend(contract, [...contract.conditions, condition])
}

export function updateCondition(
  contract: Contract,
  id: string,
  draft: Partial<ConditionDraft>,
): Contract {
  const conditions = contract.conditions.map((condition) =>
    condition.id === id ? { ...condition, ...draft, confirmations: [] } : condition,
  )
  return amend(contract, conditions)
}

export function removeCondition(contract: Contract, id: string): Contract {
  return amend(
    contract,
    contract.conditions.filter((condition) => condition.id !== id),
  )
}

export function acceptContract(contract: Contract, party: Party): Contract {
  return { ...contract, acceptances: { ...contract.acceptances, [party]: contract.revision } }
}

export function hasAccepted(contract: Contract, party: Party): boolean {
  return contract.acceptances[party] === contract.revision
}

export function isAgreed(contract: Contract): boolean {
  return contract.conditions.length > 0 && PARTIES.every((party) => hasAccepted(contract, party))
}

export function isApproved(contract: Contract): boolean {
  return contract.approvedRevision !== null && contract.approvedRevision === contract.revision
}

/** The counterparty signs off on an obligation; 'either' needs both parties. */
export function requiredConfirmers(condition: Condition): Party[] {
  switch (condition.responsibleParty) {
    case 'buyer':
      return ['seller']
    case 'seller':
      return ['buyer']
    case 'either':
      return [...PARTIES]
  }
}

export function isConditionMet(condition: Condition): boolean {
  return requiredConfirmers(condition).every((party) => condition.confirmations.includes(party))
}

export function confirmCondition(contract: Contract, id: string, party: Party): Contract {
  const conditions = contract.conditions.map((condition) => {
    if (condition.id !== id || condition.confirmations.includes(party)) return condition
    if (!requiredConfirmers(condition).includes(party)) {
      throw new RangeError(`${party} cannot confirm a condition they are responsible for`)
    }
    return { ...condition, confirmations: [...condition.confirmations, party] }
  })
  return { ...contract, conditions }
}

export function unmetRequiredConditions(contract: Contract): Condition[] {
  return contract.conditions.filter(
    (condition) => condition.requiredForRelease && !isConditionMet(condition),
  )
}
