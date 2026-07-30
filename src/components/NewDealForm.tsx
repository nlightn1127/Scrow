import { useState } from 'react'
import type { DealDraft } from '../core/escrow'
import { parseMoney } from '../core/money'
import type { FeePayer } from '../core/types'

const BLANK = {
  title: '',
  subject: '',
  buyer: '',
  seller: '',
  amount: '',
  feeBps: '250',
  feePayer: 'seller' as FeePayer,
}

export function NewDealForm({ onCreate }: { onCreate: (draft: DealDraft) => void }) {
  const [form, setForm] = useState(BLANK)
  const [error, setError] = useState<string | null>(null)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const amount = parseMoney(form.amount)
    if (amount === null || amount <= 0) {
      setError('Enter an amount like 1250.00')
      return
    }
    setError(null)
    onCreate({
      title: form.title.trim(),
      subject: form.subject.trim(),
      buyer: form.buyer.trim(),
      seller: form.seller.trim(),
      amount,
      currency: 'USD',
      feeBps: Number(form.feeBps),
      feePayer: form.feePayer,
    })
    setForm(BLANK)
  }

  return (
    <form className="new-deal" onSubmit={submit}>
      <h3>Open an escrow</h3>
      <label>
        Deal name
        <input
          required
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
      </label>
      <label>
        Subject held in trust
        <input
          required
          value={form.subject}
          onChange={(event) => setForm({ ...form, subject: event.target.value })}
        />
      </label>
      <div className="row">
        <label>
          Buyer
          <input
            required
            value={form.buyer}
            onChange={(event) => setForm({ ...form, buyer: event.target.value })}
          />
        </label>
        <label>
          Seller
          <input
            required
            value={form.seller}
            onChange={(event) => setForm({ ...form, seller: event.target.value })}
          />
        </label>
      </div>
      <div className="row">
        <label>
          Amount (USD)
          <input
            required
            inputMode="decimal"
            placeholder="1250.00"
            value={form.amount}
            onChange={(event) => setForm({ ...form, amount: event.target.value })}
          />
        </label>
        <label>
          SCrow fee
          <select
            value={form.feeBps}
            onChange={(event) => setForm({ ...form, feeBps: event.target.value })}
          >
            <option value="100">1%</option>
            <option value="250">2.5%</option>
            <option value="500">5%</option>
          </select>
        </label>
        <label>
          Fee paid by
          <select
            value={form.feePayer}
            onChange={(event) => setForm({ ...form, feePayer: event.target.value as FeePayer })}
          >
            <option value="seller">Seller</option>
            <option value="buyer">Buyer</option>
            <option value="split">Split</option>
          </select>
        </label>
      </div>
      {error && <p className="error-text">{error}</p>}
      <button type="submit">Create deal</button>
    </form>
  )
}
