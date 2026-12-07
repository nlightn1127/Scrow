# SCrow

Escrow accounts for everyday transactions. A buyer and a seller negotiate a list of conditions,
SCrow approves the final contract, the money sits in a trust holding account, and **the app is the
only thing that can release it** — strictly against the approved conditions. SCrow keeps a
percentage of the sale as its service fee.

This repository is an app template: a working, fully typed React front end on top of a pure
TypeScript domain core that you can lift straight into a backend.

## How a deal flows

| Status | What it means | Who acts next |
| --- | --- | --- |
| `negotiating` | Conditions are being proposed and amended | Buyer / seller |
| `agreed` | Both parties accepted the same contract revision | SCrow desk |
| `approved` | SCrow froze and approved that revision | Buyer (funds) |
| `funded` | Buyer's deposit is held in trust | Counterparties confirm conditions |
| `released` | Seller paid, SCrow fee taken, holding drained to zero | — |
| `refunded` / `cancelled` | Trust returned to the buyer / deal abandoned | — |

Rules the core enforces:

- **Any amendment voids everything.** Editing, adding, or withdrawing a condition bumps the contract
  revision, clears both signatures, and invalidates SCrow's approval.
- **A contract can only be approved once both parties accept the same revision**, and only an
  approved revision can release funds.
- **Conditions are confirmed by the counterparty**, never by the party responsible for them
  (`either` conditions need both).
- **Release is a single gate.** `evaluateRelease()` returns every blocker; `releaseEscrow()` refuses
  unless that list is empty.
- **Money is double-entry.** Every movement is a posting between `buyer`, `seller`, `holding` and
  `scrow_fee`; balances always net to zero and the holding account drains fully on release.
- **Fees are integer minor units.** `feeBps` is basis points (250 = 2.5%) and can be paid by the
  seller, the buyer, or split without losing a cent to rounding.

## Layout

```
src/core/       pure domain: money, contract negotiation, treasury ledger, escrow state machine
src/state/      reducer + seed data wiring the core into React
src/components/ UI: deal list, conditions editor, actions bar, treasury panel, SCrow logo
```

The core has no React imports, so the same rules can run in a server or a worker.

## Getting started

Requires Node 20.19+ (`.nvmrc` pins 22).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest
npm run coverage   # coverage for src/core and src/state
npm run lint       # oxlint
npm run typecheck  # tsc -b
```

The demo seeds two deals: a funded bike sale waiting on condition confirmations, and a sublet
deposit still under negotiation. Use the **Acting as** switch in the header to move between the
buyer, the seller, and the SCrow desk — each role only sees the actions it is allowed to take.

## Not included

State lives in memory only. A production deployment still needs persistence, authentication,
a real payment rail for funding and payouts, KYC, and a dispute/arbitration path.
