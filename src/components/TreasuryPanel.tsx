import { dealFees } from '../core/escrow'
import { formatMoney } from '../core/money'
import { heldInTrust } from '../core/treasury'
import type { Deal } from '../core/types'

const ACCOUNT_LABELS: Record<string, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  holding: 'Trust holding',
  scrow_fee: 'SCrow fee',
}

export function TreasuryPanel({ deal }: { deal: Deal }) {
  const fees = dealFees(deal)
  const held = heldInTrust(deal.ledger)

  return (
    <section className="panel">
      <h3>Treasury</h3>
      <dl className="figures">
        <div>
          <dt>Held in trust</dt>
          <dd className="figure-lead">{formatMoney(held, deal.currency)}</dd>
        </div>
        <div>
          <dt>Buyer funds</dt>
          <dd>{formatMoney(fees.fundingRequired, deal.currency)}</dd>
        </div>
        <div>
          <dt>Seller receives</dt>
          <dd>{formatMoney(fees.sellerProceeds, deal.currency)}</dd>
        </div>
        <div>
          <dt>SCrow fee ({deal.feeBps / 100}%, {deal.feePayer})</dt>
          <dd>{formatMoney(fees.fee, deal.currency)}</dd>
        </div>
      </dl>

      <h4>Ledger</h4>
      {deal.ledger.length === 0 ? (
        <p className="muted">No movements yet — nothing has been deposited into trust.</p>
      ) : (
        <table className="ledger">
          <thead>
            <tr>
              <th>From</th>
              <th>To</th>
              <th>Amount</th>
              <th>Memo</th>
            </tr>
          </thead>
          <tbody>
            {deal.ledger.map((entry) => (
              <tr key={entry.id}>
                <td>{ACCOUNT_LABELS[entry.from]}</td>
                <td>{ACCOUNT_LABELS[entry.to]}</td>
                <td>{formatMoney(entry.amount, deal.currency)}</td>
                <td>{entry.memo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
