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

Merged in `main` as of 2026-12-27, with the pull request that added it:

- [x] Monorepo scaffold: pnpm workspaces, `apps/splitflow`, `apps/openbank`, `packages/domain`, CI (#3).
- [x] `packages/domain`: splits, balances, settlement plan, with tests (#5).
- [x] Official runtime copied into both apps; agent networks with a planner and a payments agent (#7, #10, #17).
- [x] Consent and bridge read from SplitFlow to Tessel Bank on separate origins (#7).
- [x] Database schemas and seed for the Rome scenario (#11), one private copy per visitor (#14) and reset (#15).
- [x] SplitFlow API: groups, expenses, settlement plans (#11), reconcile (#16), imports (#21).
- [x] Tessel Bank API: snapshots, transfers with ledger and idempotency, intent verification (#11), transactions (#21).
- [x] Bank confirmation window (#6) and reconciliation (#16).
- [x] Screens: dashboard and group (#5), assistant with AI settings (#7), agent activity (#20), bank accounts (#6).
- [x] Persona switcher and synthetic-data labels (#5).
- [x] Both sites deployed on Vercel over HTTPS (#9, #12).
- [x] Keyless demo with scripted replies (#27).
- [x] Security headers and stricter API checks on both sites (#29).
- [x] Mobile, loading and error states (#25), and end-to-end tests of the demo with `check_site.mjs` in CI (#26).
- [x] Faster CI (#24), fewer database queries (#23, #30) and the latest official runtime (#33).
- [ ] Full `check_site.mjs` run on both public URLs, with a real model key. Without one
      (`--scripted-only`), both passed on 2026-12-27.
- [x] Guided tour for judges, from the debt to the verified payment, at `/groups/rome?tour=1`.
- [x] Card payment import checked in production, twice: the duplicate is ignored (2026-12-27).

## Open pull requests

| PR | What | Scope |
| --- | --- | --- |
| #31 | End-to-end test of the demo without a key | P0 |
| #34 | Assistant never reports "no debts" before the groups load | P0 |
| #32 | Instalments for what is left of a debt | P1 |
| #18, #19 | OpenReceipts and per-item split | P1, on hold until P0 is confirmed in production |

## Left before submitting

- [ ] Record the English video ([script](DEMO_SCRIPT.md)) and take screenshots.
- [ ] Review and paste the [Devpost texts](DEVPOST.md).
- [ ] List Tessel Bank in the official repo's directory of agentic websites.

## Team

Jorge Arce Nicolás (`jan`), Gonzalo Fernández (`gf`), Mario de la Mora (`mm`). Track owners pending.

## Decisions and status

- [x] Git flow: `<initials>_<description>` branches, mandatory PR to `main`, Conventional Commits.
- [x] AI assistants may commit, push and open PRs on personal branches; only humans merge to `main`.
- [ ] Merge strategy (merge commit or squash): pending.
- [ ] Track owners: pending.
- [x] Domains: `splitflow-tau.vercel.app` and `tessel-splitflow.vercel.app` (2026-12-28). On a team member's
      computer, connections to `tessel-bank.vercel.app` are reset, so a judge's could be too. It is kept as an alias.
- [x] Public demo without a key: scripted replies behind `base_url`, at no cost, instead of a paid model (#27).
- [x] Interface redesign, light theme only (2026-12-27). Adds `geist` (OFL 1.1) and `lucide-react` (ISC) to the stack.
- [x] SplitFlow identity (2026-12-27): split-coin logo, violet and gold palette, a landing page at `/` and an agent log
      on each group. Replaces `geist` with Schibsted Grotesk (OFL 1.1), served from our own origin.
- [x] The simulated bank is called Tessel Bank (2026-12-27): its first name, OpenBank, belongs to a real bank, and the
      rules ban third-party trademarks in the video. `apps/openbank` and `OPENBANK_ORIGIN` keep the old name because the
      Vercel projects depend on them.
- [x] Tessel Bank answers how much can be paid and never shares the balance (2026-12-27).
- [x] "Try to trick the agent" plants a labelled prompt injection in the demo bank (2026-12-27).
- [x] Groups can be created and expenses edited, deleted and dated, as in any expense app (2026-12-27). New groups use the
      demo's three people, only Mario's bank account pays, and Gonzalo gets an account so he can be paid.
- [x] Both sites look like banking apps (2026-12-28): white pages with ruled lists, and the agent in a dark full-height
      panel, a full-screen sheet on phones. Only styles and layout change: same names, logos, typefaces and confirmations.
- [ ] Press Submit on Devpost and rename "Open Agentic Web Project" to SplitFlow: pending.
- [x] Pinned revision of the official repo: `3655714` (2026-12-25, #33), set in `tools/agentic-web.mjs`.
- [ ] Stack confirmed by all three: pending.
