import type { DealStatus } from '../core/types'

const LABELS: Record<DealStatus, string> = {
  negotiating: 'Negotiating',
  agreed: 'Agreed — awaiting SCrow',
  approved: 'Approved — awaiting funds',
  funded: 'Funds in trust',
  released: 'Released',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
}

export function StatusPill({ status }: { status: DealStatus }) {
  return <span className={`pill pill-${status}`}>{LABELS[status]}</span>
}
