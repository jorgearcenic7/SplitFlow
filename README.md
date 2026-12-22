# SplitFlow

**Shared expenses that settle themselves, with your permission.**

Splitwise-style apps tell you who owes whom, but you still open your bank, check your balance, transfer by hand and
come back to mark the debt as paid. SplitFlow closes that gap with two independent agentic websites:

- **SplitFlow:** groups, expenses, splits, balances and settlements, with an AI agent.
- **OpenBank:** a simulated bank with fictitious money (accounts, transactions, ledger, transfers).

With the user's consent, SplitFlow's agent asks OpenBank's agent for the balance, computes how much can be paid
without going below a minimum reserve, and sends the user to confirm the payment in OpenBank's own window.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant), following the
[official specification and runtime](https://github.com/cognizant-ai-labs/agentic-web).

> **Status:** P0 in progress. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Three roles, always separate

| Role | Does | Never |
| --- | --- | --- |
| **AI** | Interprets the request, picks tools, talks to the bank's agent, explains | Decides or invents amounts |
| **Code** | Computes in integer cents, applies rules, stores state, keeps the ledger | Moves money without confirmation |
| **Person** | Grants consent before contacting another site, confirms every payment in the bank window | Confirms payments in the chat |

## Demo scenario

Trip to Rome, three friends, EUR 720 of expenses. Mario owes EUR 120, has EUR 80 in OpenBank and wants to keep EUR 30.

`payment = min(debt, max(0, balance - reserve))` = min(120, 80 - 30) = **EUR 50 now, EUR 70 pending, EUR 30 left**.

All demo data is synthetic and labelled as such.

## Repository layout

```text
SplitFlow/                 # pnpm monorepo
├─ apps/
│  ├─ splitflow/           # Next.js web + API; public/agents/ (manifest, network, runtime/)
│  └─ openbank/            # Next.js simulated bank + API; public/agents/ (manifest, network, bridge/)
├─ packages/
│  └─ domain/              # pure TypeScript: cents, splits, balances, settlement plan
├─ agents/                 # .hocon sources of each network
└─ docs/
```

Stack: pnpm, Next.js (App Router), React, TypeScript, Tailwind, Zod, Drizzle on PostgreSQL (Neon), Vercel,
Vitest, Playwright. Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started

Requires Node.js 22+ and pnpm (`corepack enable` installs the pinned version).

```sh
corepack enable
pnpm install
pnpm dev            # SplitFlow on http://localhost:3000, OpenBank on http://127.0.0.1:3001 (open each by that host)
pnpm check          # lint, typecheck and unit tests
pnpm build
```

Local AI and conformance setup: [docs/AI_SETUP.md](docs/AI_SETUP.md). Deploying to Vercel: [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentation

| Document | Contents |
| --- | --- |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Problem, demo flow, scope (P0/P1/P2), screens |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, monorepo, API, data model, agents, manifest |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Vercel projects, environment variables, live conformance check |
| [docs/DOMAIN.md](docs/DOMAIN.md) | Money rules: cents, splits, balances, settlement plan, payment states, ledger |
| [docs/HACKATHON.md](docs/HACKATHON.md) | Rules, conformance check, judging, deliverables, organizer FAQ |
| [docs/SECURITY.md](docs/SECURITY.md) | Keys, sessions, bridge, prompt injection, failure handling |
| [docs/TESTING.md](docs/TESTING.md) | Unit, integration, E2E and conformance tests |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Plan, P0 backlog, team, decisions and status |
| [docs/AI_SETUP.md](docs/AI_SETUP.md) | Local model (Ollama), BYOK and official tooling |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branches, Conventional Commits, pull requests |
| [AGENTS.md](AGENTS.md) | Rules for AI coding assistants |

## Team

Jorge Arce Nicolás (`jan`), Gonzalo Fernández (`gf`), Mario de la Mora (`mm`).

## License

The [attribution license](LICENSE) covers only work owned by Jorge Arce Nicolás. Commercial use or integration into an app, website, product or service (including SaaS) requires visible credit with his name and [GitHub profile](https://github.com/jorgearcenic7). See section 4 for details.

No project-wide license has been agreed for the other contributors' work. The official runtime copied into `runtime/` keeps its Apache-2.0 license.
