import type { FeePayer } from './types'

export interface FeeBreakdown {
  /** Total SCrow service fee in minor units. */
  fee: number
  /** Portion of the fee borne by the buyer. */
  buyerFee: number
  /** Portion of the fee borne by the seller. */
  sellerFee: number
  /** What the buyer must deposit into the holding account. */
  fundingRequired: number
  /** What the seller receives on release. */
  sellerProceeds: number
}

export const BPS_DENOMINATOR = 10_000

/** Half-up rounding of `amount * bps / 10000`, guarding against float drift. */
export function feeForAmount(amount: number, bps: number): number {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError('amount must be a non-negative integer of minor units')
  }
  if (!Number.isInteger(bps) || bps < 0 || bps > BPS_DENOMINATOR) {
    throw new RangeError('bps must be an integer between 0 and 10000')
  }
  return Math.round((amount * bps) / BPS_DENOMINATOR)
}

export function feeBreakdown(amount: number, bps: number, payer: FeePayer): FeeBreakdown {
  const fee = feeForAmount(amount, bps)
  const buyerFee = payer === 'buyer' ? fee : payer === 'split' ? Math.floor(fee / 2) : 0
  const sellerFee = fee - buyerFee
  return {
    fee,
    buyerFee,
    sellerFee,
    fundingRequired: amount + buyerFee,
    sellerProceeds: amount - sellerFee,
  }
}

export function formatMoney(minorUnits: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minorUnits / 100)
}

/** Parses a user-entered major-unit string ("1,250.50") into minor units. */
export function parseMoney(input: string): number | null {
  const normalized = input.replace(/[,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  return Math.round(Number(normalized) * 100)
}
