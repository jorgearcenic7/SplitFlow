# Roadmap

## Plan

| Phase | Dates | Goal |
| --- | --- | --- |
| Validate | Dec 19–22 | Official example running; two local sites calling each other with consent; check green with one action |
| P0 core | Dec 23–29 | Database, groups and expenses, bank ledger, intents, agent networks |
| Full flow | Dec 30–Jan 4 | End-to-end demo deployed on HTTPS; plan B ready if the bridge write fails |
| Polish | Jan 5–8 | UX, errors, mobile; record the English video |
| Submit | Jan 9–11 | Texts, screenshots, submit before Mon Jan 11, 17:00 Madrid |

## Tracks

- **A, backend and bank:** schemas, migrations, seed; expenses and balances; ledger and idempotency; intents and S2S.
- **B, agents and runtime:** official example and pinned revision; `.hocon` networks; actions and bridge; grounding
  prompts; conformance in CI.
- **C, product and delivery:** screens; error states and mobile; one-click demo; video; Devpost texts.

## P0 backlog

- [x] Monorepo scaffold: pnpm workspaces, `apps/splitflow`, `apps/openbank`, `packages/domain`, CI.
- [ ] `packages/domain`: splits, balances, settlement plan, with tests.
- [ ] Official runtime copied into both apps; minimal networks; check green locally.
- [ ] Consent and bridge read from SplitFlow to OpenBank on separate local origins.
- [x] Database schemas and seed for the Rome scenario.
- [ ] SplitFlow API: demo sessions, groups, expenses, imports, settlement plans, reconcile.
- [ ] OpenBank API: snapshots, transactions, transfers with ledger and idempotency, intent verification.
- [ ] Bank confirmation window and reconciliation.
- [ ] Screens: dashboard, group, assistant, agent activity, AI settings; bank accounts and confirm.
- [ ] Persona switcher and synthetic-data labels.
- [ ] Deploy both sites on Vercel over HTTPS; check green on the public URL.

## Team

Jorge Arce Nicolás (`jan`), Gonzalo Fernández (`gf`), Mario de la Mora (`mm`). Track owners pending.

## Decisions and status

- [x] Git flow: `<initials>_<description>` branches, mandatory PR to `main`, Conventional Commits.
- [x] AI assistants may commit, push and open PRs on personal branches; only humans merge to `main`.
- [ ] Merge strategy (merge commit or squash): pending.
- [ ] Track owners: pending.
- [ ] Final name and domains: pending.
- [ ] Public demo without a key: paid default model with limits, or fallback script behind `base_url`: pending.
- [ ] Press Submit on Devpost and rename "Open Agentic Web Project" to SplitFlow: pending.
- [ ] Pinned revision of the official repo: pending (latest reviewed `588a6b1`, 2026-12-19).
- [ ] Stack confirmed by all three: pending.
