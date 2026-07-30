import { useState } from 'react'
import {
  hasAccepted,
  isApproved,
  isConditionMet,
  requiredConfirmers,
  type ConditionDraft,
} from '../core/contract'
import type { Condition, Deal, Party, Responsibility } from '../core/types'
import type { Role } from '../roles'

interface ConditionsContractProps {
  deal: Deal
  role: Role
  onPropose: (draft: ConditionDraft) => void
  onAmend: (conditionId: string, draft: Partial<ConditionDraft>) => void
  onWithdraw: (conditionId: string) => void
  onConfirm: (conditionId: string, party: Party) => void
}

const RESPONSIBILITY_LABELS: Record<Responsibility, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  either: 'Both parties',
}

const EMPTY_DRAFT: ConditionDraft = {
  text: '',
  responsibleParty: 'seller',
  requiredForRelease: true,
}

export function ConditionsContract({
  deal,
  role,
  onPropose,
  onAmend,
  onWithdraw,
  onConfirm,
}: ConditionsContractProps) {
  const [draft, setDraft] = useState<ConditionDraft>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  const isParty = role === 'buyer' || role === 'seller'
  const negotiable = ['negotiating', 'agreed', 'approved'].includes(deal.status)
  const canEdit = isParty && negotiable
  const canConfirm = deal.status === 'approved' || deal.status === 'funded'

  function submitDraft(event: React.FormEvent) {
    event.preventDefault()
    if (!draft.text.trim()) return
    onPropose(draft)
    setDraft(EMPTY_DRAFT)
  }

  function startEditing(condition: Condition) {
    setEditingId(condition.id)
    setEditText(condition.text)
  }

  function saveEdit(conditionId: string) {
    onAmend(conditionId, { text: editText })
    setEditingId(null)
  }

  return (
    <section className="panel">
      <header className="panel-header">
        <h3>Conditions contract</h3>
        <span className="revision">
          rev {deal.contract.revision}
          {isApproved(deal.contract) ? ' · approved by SCrow' : ' · not approved'}
        </span>
      </header>

      <p className="muted">
        SCrow releases funds only against the approved revision. Any edit voids both signatures and
        the approval.
      </p>

      <ul className="conditions">
        {deal.contract.conditions.map((condition) => {
          const met = isConditionMet(condition)
          const confirmers = requiredConfirmers(condition)
          const canConfirmThis =
            canConfirm &&
            isParty &&
            confirmers.includes(role as Party) &&
            !condition.confirmations.includes(role as Party)

          return (
            <li key={condition.id} className={met ? 'condition met' : 'condition'}>
              {editingId === condition.id ? (
                <div className="condition-edit">
                  <textarea
                    aria-label="Condition text"
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                  />
                  <div className="row">
                    <button type="button" onClick={() => saveEdit(condition.id)}>
                      Save amendment
                    </button>
                    <button type="button" className="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="condition-text">{condition.text}</p>
                  <p className="condition-meta">
                    <span>Responsible: {RESPONSIBILITY_LABELS[condition.responsibleParty]}</span>
                    <span>{condition.requiredForRelease ? 'Blocks release' : 'Optional'}</span>
                    <span>
                      {met
                        ? 'Confirmed'
                        : `Awaiting ${confirmers
                            .filter((party) => !condition.confirmations.includes(party))
                            .join(' & ')}`}
                    </span>
                  </p>
                  <div className="row">
                    {canEdit && (
                      <>
                        <button type="button" className="ghost" onClick={() => startEditing(condition)}>
                          Amend
                        </button>
                        <button
                          type="button"
                          className="ghost danger"
                          onClick={() => onWithdraw(condition.id)}
                        >
                          Withdraw
                        </button>
                      </>
                    )}
                    {canConfirmThis && (
                      <button type="button" onClick={() => onConfirm(condition.id, role as Party)}>
                        Confirm as {role}
                      </button>
                    )}
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>

      {deal.contract.conditions.length === 0 && (
        <p className="muted">No conditions proposed yet.</p>
      )}

      {canEdit && (
        <form className="condition-form" onSubmit={submitDraft}>
          <label>
            Propose a condition
            <textarea
              value={draft.text}
              placeholder="e.g. Seller delivers the item to the buyer's address within 5 business days"
              onChange={(event) => setDraft({ ...draft, text: event.target.value })}
            />
          </label>
          <div className="row">
            <label>
              Responsible
              <select
                value={draft.responsibleParty}
                onChange={(event) =>
                  setDraft({ ...draft, responsibleParty: event.target.value as Responsibility })
                }
              >
                <option value="seller">Seller</option>
                <option value="buyer">Buyer</option>
                <option value="either">Both parties</option>
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={draft.requiredForRelease}
                onChange={(event) =>
                  setDraft({ ...draft, requiredForRelease: event.target.checked })
                }
              />
              Blocks release
            </label>
            <button type="submit">Add to contract</button>
          </div>
        </form>
      )}

      <footer className="signatures">
        {(['buyer', 'seller'] as Party[]).map((party) => (
          <span key={party} className={hasAccepted(deal.contract, party) ? 'sig signed' : 'sig'}>
            {party === 'buyer' ? deal.buyer : deal.seller}:{' '}
            {hasAccepted(deal.contract, party) ? 'accepted rev ' + deal.contract.revision : 'not signed'}
          </span>
        ))}
      </footer>
    </section>
  )
}
