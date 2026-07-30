import { hasAccepted } from '../core/contract'
import { evaluateRelease } from '../core/escrow'
import { formatMoney } from '../core/money'
import { dealFees } from '../core/escrow'
import type { Deal, Party } from '../core/types'
import type { Role } from '../roles'

interface ActionsBarProps {
  deal: Deal
  role: Role
  onAccept: (party: Party) => void
  onApprove: () => void
  onFund: () => void
  onRelease: () => void
  onRefund: () => void
  onCancel: () => void
}

export function ActionsBar({
  deal,
  role,
  onAccept,
  onApprove,
  onFund,
  onRelease,
  onRefund,
  onCancel,
}: ActionsBarProps) {
  const release = evaluateRelease(deal)
  const isParty = role === 'buyer' || role === 'seller'
  const negotiable = ['negotiating', 'agreed', 'approved'].includes(deal.status)
  const { fundingRequired } = dealFees(deal)

  return (
    <section className="panel actions">
      <h3>Actions for {role === 'scrow' ? 'the SCrow desk' : role}</h3>
      <div className="row">
        {isParty && negotiable && !hasAccepted(deal.contract, role as Party) && (
          <button type="button" onClick={() => onAccept(role as Party)}>
            Accept contract as {role}
          </button>
        )}
        {role === 'scrow' && deal.status === 'agreed' && (
          <button type="button" onClick={onApprove}>
            Approve contract
          </button>
        )}
        {role === 'buyer' && deal.status === 'approved' && (
          <button type="button" onClick={onFund}>
            Fund {formatMoney(fundingRequired, deal.currency)} into trust
          </button>
        )}
        {role === 'scrow' && (
          <button type="button" disabled={!release.allowed} onClick={onRelease}>
            Release funds
          </button>
        )}
        {role === 'scrow' && deal.status === 'funded' && (
          <button type="button" className="ghost danger" onClick={onRefund}>
            Refund buyer
          </button>
        )}
        {role === 'scrow' && negotiable && (
          <button type="button" className="ghost danger" onClick={onCancel}>
            Cancel deal
          </button>
        )}
      </div>
      {!release.allowed && (
        <ul className="blockers">
          {release.blockers.map((blocker) => (
            <li key={blocker}>{blocker}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
