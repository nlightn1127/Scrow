import { formatMoney } from '../core/money'
import type { Deal } from '../core/types'
import { StatusPill } from './StatusPill'

interface DealListProps {
  deals: Deal[]
  selectedDealId: string | null
  onSelect: (dealId: string) => void
}

export function DealList({ deals, selectedDealId, onSelect }: DealListProps) {
  return (
    <ul className="deal-list">
      {deals.map((deal) => (
        <li key={deal.id}>
          <button
            type="button"
            className={deal.id === selectedDealId ? 'deal-card selected' : 'deal-card'}
            aria-current={deal.id === selectedDealId}
            onClick={() => onSelect(deal.id)}
          >
            <span className="deal-card-title">{deal.title}</span>
            <span className="deal-card-meta">
              {deal.buyer} → {deal.seller}
            </span>
            <span className="deal-card-row">
              <strong>{formatMoney(deal.amount, deal.currency)}</strong>
              <StatusPill status={deal.status} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
