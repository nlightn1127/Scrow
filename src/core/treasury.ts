import type { LedgerAccount, LedgerEntry } from './types'

export type Balances = Record<LedgerAccount, number>

export const ZERO_BALANCES: Balances = { buyer: 0, seller: 0, holding: 0, scrow_fee: 0 }

export interface PostingInput {
  dealId: string
  from: LedgerAccount
  to: LedgerAccount
  amount: number
  memo: string
  at: string
}

/**
 * Appends a double-entry transfer. Every movement of trust funds goes through
 * here so the holding account is always reconstructable from the ledger.
 */
export function post(ledger: LedgerEntry[], input: PostingInput): LedgerEntry[] {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new RangeError('ledger amount must be a positive integer of minor units')
  }
  if (input.from === input.to) {
    throw new RangeError('ledger entry must move funds between two different accounts')
  }
  const entry: LedgerEntry = {
    id: `${input.dealId}-${ledger.length + 1}`,
    at: input.at,
    dealId: input.dealId,
    memo: input.memo,
    from: input.from,
    to: input.to,
    amount: input.amount,
  }
  return [...ledger, entry]
}

export function balances(ledger: LedgerEntry[]): Balances {
  return ledger.reduce<Balances>(
    (acc, entry) => ({
      ...acc,
      [entry.from]: acc[entry.from] - entry.amount,
      [entry.to]: acc[entry.to] + entry.amount,
    }),
    { ...ZERO_BALANCES },
  )
}

/** Funds currently held in trust by SCrow for a deal. */
export function heldInTrust(ledger: LedgerEntry[]): number {
  return balances(ledger).holding
}

export function feesEarned(ledger: LedgerEntry[]): number {
  return balances(ledger).scrow_fee
}
