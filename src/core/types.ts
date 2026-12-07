export type Party = 'buyer' | 'seller'

export type Responsibility = Party | 'either'

export type FeePayer = Party | 'split'

export type LedgerAccount = 'buyer' | 'seller' | 'holding' | 'scrow_fee'

export type DealStatus =
  | 'negotiating'
  | 'agreed'
  | 'approved'
  | 'funded'
  | 'released'
  | 'refunded'
  | 'cancelled'

export interface Condition {
  id: string
  text: string
  /** Party that must perform the obligation. */
  responsibleParty: Responsibility
  /** Only conditions flagged here can block a release. */
  requiredForRelease: boolean
  /** Parties that have signed off that the obligation is done. */
  confirmations: Party[]
}

export interface Contract {
  conditions: Condition[]
  /** Bumped on every edit to the condition set; invalidates prior sign-off. */
  revision: number
  /** Revision each party last accepted, if any. */
  acceptances: Partial<Record<Party, number>>
  /** Revision SCrow approved, if any. Only an approved contract can release. */
  approvedRevision: number | null
}

export interface LedgerEntry {
  id: string
  at: string
  dealId: string
  memo: string
  from: LedgerAccount
  to: LedgerAccount
  /** Minor units (e.g. cents). Always positive. */
  amount: number
}

export interface Deal {
  id: string
  title: string
  subject: string
  buyer: string
  seller: string
  /** Price of the subject in minor units. */
  amount: number
  currency: string
  /** SCrow's cut of the sale, in basis points (250 = 2.5%). */
  feeBps: number
  feePayer: FeePayer
  status: DealStatus
  contract: Contract
  ledger: LedgerEntry[]
  createdAt: string
}
