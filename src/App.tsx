import { useReducer, useState } from 'react'
import { ActionsBar } from './components/ActionsBar'
import { ConditionsContract } from './components/ConditionsContract'
import { DealList } from './components/DealList'
import { NewDealForm } from './components/NewDealForm'
import { ScrowLogo } from './components/ScrowLogo'
import { StatusPill } from './components/StatusPill'
import { TreasuryPanel } from './components/TreasuryPanel'
import { formatMoney } from './core/money'
import { ROLES, type Role } from './roles'
import { dealsReducer } from './state/dealsReducer'
import { seedState } from './state/seed'

const newId = () => crypto.randomUUID()
const now = () => new Date().toISOString()

export default function App() {
  const [state, dispatch] = useReducer(dealsReducer, undefined, seedState)
  const [role, setRole] = useState<Role>('buyer')

  const deal = state.deals.find((candidate) => candidate.id === state.selectedDealId) ?? null

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <ScrowLogo size={56} />
          <div>
            <h1>SCrow</h1>
            <p>Escrow accounts for everyday deals — released only on approved conditions.</p>
          </div>
        </div>
        <div className="role-switch" role="group" aria-label="Acting as">
          <span className="muted">Acting as</span>
          {ROLES.map((option) => (
            <button
              key={option.id}
              type="button"
              className={role === option.id ? 'role active' : 'role'}
              aria-pressed={role === option.id}
              onClick={() => setRole(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </header>

      {state.error && (
        <div className="banner error" role="alert">
          {state.error}
          <button type="button" className="ghost" onClick={() => dispatch({ type: 'dismissError' })}>
            Dismiss
          </button>
        </div>
      )}

      <main className="layout">
        <aside>
          <h2>Deals</h2>
          <DealList
            deals={state.deals}
            selectedDealId={state.selectedDealId}
            onSelect={(dealId) => dispatch({ type: 'select', dealId })}
          />
          <NewDealForm
            onCreate={(draft) => dispatch({ type: 'createDeal', draft, id: newId(), now: now() })}
          />
        </aside>

        {deal ? (
          <section className="detail">
            <header className="detail-header">
              <div>
                <h2>{deal.title}</h2>
                <p className="muted">{deal.subject}</p>
                <p className="muted">
                  {deal.buyer} → {deal.seller} · {formatMoney(deal.amount, deal.currency)}
                </p>
              </div>
              <StatusPill status={deal.status} />
            </header>

            <ConditionsContract
              deal={deal}
              role={role}
              onPropose={(draft) =>
                dispatch({ type: 'proposeCondition', dealId: deal.id, draft, id: newId() })
              }
              onAmend={(conditionId, draft) =>
                dispatch({ type: 'amendCondition', dealId: deal.id, conditionId, draft })
              }
              onWithdraw={(conditionId) =>
                dispatch({ type: 'withdrawCondition', dealId: deal.id, conditionId })
              }
              onConfirm={(conditionId, party) =>
                dispatch({ type: 'confirmCondition', dealId: deal.id, conditionId, party })
              }
            />

            <ActionsBar
              deal={deal}
              role={role}
              onAccept={(party) => dispatch({ type: 'acceptContract', dealId: deal.id, party })}
              onApprove={() => dispatch({ type: 'approveContract', dealId: deal.id })}
              onFund={() => dispatch({ type: 'fundEscrow', dealId: deal.id, now: now() })}
              onRelease={() => dispatch({ type: 'releaseEscrow', dealId: deal.id, now: now() })}
              onRefund={() =>
                dispatch({
                  type: 'refundEscrow',
                  dealId: deal.id,
                  now: now(),
                  reason: 'cancelled by SCrow desk',
                })
              }
              onCancel={() => dispatch({ type: 'cancelDeal', dealId: deal.id })}
            />

            <TreasuryPanel deal={deal} />
          </section>
        ) : (
          <section className="detail">
            <p className="muted">Select a deal to see its contract and treasury.</p>
          </section>
        )}
      </main>
    </div>
  )
}
