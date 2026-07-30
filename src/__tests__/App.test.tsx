import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../App'

function actAs(user: ReturnType<typeof userEvent.setup>, role: string) {
  return user.click(screen.getByRole('button', { name: role }))
}

describe('SCrow app', () => {
  it('only lets the SCrow desk release once both counterparties confirm', async () => {
    const user = userEvent.setup()
    render(<App />)

    await actAs(user, 'SCrow desk')
    const release = screen.getByRole('button', { name: 'Release funds' })
    expect(release).toBeDisabled()
    expect(screen.getByText(/unmet condition: Seller ships the bike/)).toBeInTheDocument()

    await actAs(user, 'Buyer')
    await user.click(screen.getByRole('button', { name: 'Confirm as buyer' }))
    await actAs(user, 'Seller')
    await user.click(screen.getByRole('button', { name: 'Confirm as seller' }))

    await actAs(user, 'SCrow desk')
    await user.click(screen.getByRole('button', { name: 'Release funds' }))

    expect(screen.getAllByText('Released').length).toBeGreaterThan(0)
    const ledger = screen.getByRole('table')
    expect(within(ledger).getByText('SCrow fee')).toBeInTheDocument()
    expect(within(ledger).getByText('$1,170.00')).toBeInTheDocument()
  })

  it('lets the SCrow desk cancel a deal that holds no funds', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Apartment sublet deposit/ }))
    await actAs(user, 'SCrow desk')
    await user.click(screen.getByRole('button', { name: 'Cancel deal' }))

    expect(screen.getAllByText('Cancelled').length).toBeGreaterThan(0)
  })
})
