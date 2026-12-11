# Backlog

Prioritized implementation tasks. Owners stay **unassigned** until roles are approved (see
[TEAM.md](TEAM.md#pending-decisions)). Phases and dates are in [ROADMAP.md](ROADMAP.md).

- **Priority:** P0 = required for the submission, P1 = planned, P2 = optional.
- **Refs:** user stories (US-*) from [PRODUCT.md](PRODUCT.md), compliance items (C-*, I-*, S-*) from
  [HACKATHON.md](HACKATHON.md), formulas (F-*) from [FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md), decisions (ADR-*) from
  [ARCHITECTURE.md](ARCHITECTURE.md).
- **Status:** every task is *Not started* unless stated otherwise. Update the status in the pull request that changes
  it.

Every task also satisfies the Definition of Done in [CONTRIBUTING.md](../CONTRIBUTING.md#definition-of-done).

## GOV: Governance

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| GOV-01 | Merge project foundation documentation | P0 | none | Reviewed by at least one teammate. Relative links valid. Status: *In review*. | none |
| GOV-02 | Confirm roles, availability, Representative and eligibility | P0 | GOV-01 | [TEAM.md](TEAM.md) updated: D-01 to D-04 resolved. | HACKATHON §3 |
| GOV-03 | Choose and add a repository license | P0 | GOV-02 | `LICENSE` at root. README updated. Runtime Apache-2.0 license file preserved. | ADR-002 |
| GOV-04 | Protect `main` | P0 | GOV-01 | PRs required, at least 1 approval, no force-push or deletion, required checks added once FND-04 exists. | [CONTRIBUTING.md](../CONTRIBUTING.md) |
| GOV-05 | Enable secret scanning, push protection, Dependabot alerts and private vulnerability reporting | P1 | GOV-01 | Settings enabled and noted in [SECURITY.md](SECURITY.md). | none |
| GOV-06 | Add a tool-specific pointer to AGENTS.md (for example `CLAUDE.md`) if the team uses such tools | P2 | GOV-01 | File only references AGENTS.md, with no duplicated rules. | D-11 |

## SPK: Spikes (time-boxed, output is a decision)

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| SPK-01 | Runtime inside a Next.js static export | P0 | GOV-01 | Throwaway branch proves: the chat mounts in a client-only container and survives route changes, the actions module loads by URL, `build_network.mjs --check` passes, headers work on a Vercel preview (CORS on public files, CSP on the sandbox worker), Trusted Types policy works. ADR-003 updated to Accepted or Rejected (with the fallback chosen). Max 2 days. | ADR-002, ADR-003 |
| SPK-02 | Runtime trace consumption | P0 | SPK-01 | Documents how the host page can read agent, tool, consent and error events without editing the runtime, or proposes a minimal documented patch. | US-11 |
| SPK-03 | ECB data feasibility | P0 | none | Measures payload, latency and error behavior for each series in FINANCIAL_DOMAIN §3. Chooses CSV or SDMX-JSON. Records Euribor reuse terms or keeps O-06 open. | ADR-007 |
| SPK-04 | Small-model tool-calling check | P1 | AGT-03 | At least 2 models (organizers' default small model plus one frontier model) run all sample queries. Results recorded. Recommended models chosen. | US-08 |

## FND: Foundation

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| FND-01 | Scaffold the RiskMesh site per ADR-003 | P0 | SPK-01 | TypeScript strict, Tailwind, shadcn/ui initialized. Builds as static output. | ADR-003 |
| FND-02 | Workspace layout | P0 | FND-01 | Layout per ARCHITECTURE §7 with npm workspaces. Packages build to plain ES modules. | ADR-010 |
| FND-03 | Lint, format and typecheck scripts | P0 | FND-01 | One command each. Zero warnings on the scaffold. | none |
| FND-04 | CI workflow | P0 | FND-02, FND-03 | On every PR: lint, typecheck, unit tests, network check, build. Fails on any error. | [TESTING.md](TESTING.md) |
| FND-05 | Hosting and previews | P0 | FND-01 | Both origins deployed. Preview per PR. Headers per ARCHITECTURE §6 verified with `curl`. | ADR-009, C-05, C-06 |

## FIN: Finance engine

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| FIN-01 | Domain types and validation | P0 | FND-02 | Types for currencies, amounts, rates, scenarios. Bounds per FINANCIAL_DOMAIN §4 and §7. Invalid input returns typed errors, never NaN. | SECURITY §5 |
| FIN-02 | FX exposure | P0 | FIN-01 | F-FX-01 to F-FX-04 implemented. Golden vectors from FINANCIAL_DOMAIN §8 match to 0.01 EUR. | US-03 |
| FIN-03 | Interest rate exposure | P0 | FIN-01 | F-IR-01 to F-IR-06 implemented, including the ICR "not applicable" case. Golden vectors match. | US-04 |
| FIN-04 | Stress engine and presets | P0 | FIN-02, FIN-03 | F-ST-01 to F-ST-03. Presets SC-01 to SC-04. Custom bounds enforced. | US-06 |
| FIN-05 | Explanation payload | P0 | FIN-02, FIN-03 | Every result includes formula IDs, inputs, assumption IDs and data sources with dates. | US-07 |
| FIN-06 | Hedged positions | P1 | FIN-02 | F-FX-05 with tests. | US-14 |
| FIN-07 | Historical volatility | P1 | FIN-01, DATA-01 | F-FX-06 with tests on fixture series. | US-15 |

## DATA: ECB data

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| DATA-01 | ECB client and parsers | P0 | SPK-03, FND-02 | Fetches the primary series from FINANCIAL_DOMAIN §3. Typed results carry series key, observation date and source URL. Parser tests use recorded fixtures with no network. | US-05 |
| DATA-02 | Snapshot and fallback | P0 | DATA-01 | Build step writes a dated snapshot. The UI falls back to it on fetch failure or timeout and shows a "snapshot as of" badge. | US-05, ADR-007 |
| DATA-03 | Data validation | P0 | DATA-01 | Rejects malformed shapes, non-numeric values and implausible ranges. Flags stale data. Errors visible, never silent. | SECURITY §5 |
| DATA-04 | Euribor series | P2 | SPK-03 | Only if O-06 is resolved favorably. | O-06 |

## UI: Interface

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| UI-01 | App shell | P0 | FND-01 | Navigation Overview, Simulator, Agent Network. Persistent assistant panel on every page. | PRODUCT §7 |
| UI-02 | Company data editor | P0 | UI-01, FIN-01 | Demo company preloaded. Validated form. Local persistence. Reset to demo. Data notice shown. | US-01, US-02 |
| UI-03 | Overview exposure views | P0 | UI-02, FIN-02, FIN-03, DATA-02 | FX and rate cards plus charts with text alternatives. | US-03, US-04, US-05 |
| UI-04 | Simulator | P0 | UI-01, FIN-04 | Presets and custom inputs. Before/after table and chart. Updates under 200 ms. | US-06 |
| UI-05 | Explainability panel | P0 | FIN-05 | "How is this calculated?" on every headline figure. | US-07 |
| UI-06 | Agent Network page: structure | P0 | AGT-03, XS-01 | Renders agents, tools, action effects and the partner network from the published JSON. | US-11 |
| UI-07 | Agent Network page: session trace | P0 | SPK-02, AGT-05 | Lists agent and tool calls, partner origins, consent decisions, errors and timings, with no secrets. | US-11 |
| UI-08 | No-key experience | P0 | UI-03, UI-04, AGT-05 | Overview and Simulator fully usable without a key. The assistant shows setup guidance. | US-12 |
| UI-09 | Disclaimers and data notices | P0 | UI-01 | Not-advice disclaimer. LLM data-sharing notice. ECB information-purposes note. | SECURITY §2 |
| UI-10 | Accessibility and responsive pass | P1 | UI-03, UI-04, UI-06 | Keyboard walkthrough. Axe scan with no serious issues. 360 px layout usable. | PRODUCT §8 |

## AGT: Agent network (RiskMesh site)

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| AGT-01 | Add the pinned runtime | P0 | SPK-01 | Runtime copied from a recorded `agentic-web` commit, license file kept, commit noted in ARCHITECTURE ADR-002. | ADR-002 |
| AGT-02 | Site actions module | P0 | AGT-01, FIN-04, DATA-01 | Read actions from ARCHITECTURE §4.3 with strict JSON Schemas and `read` effect. Tested. | ADR-005, C-11 |
| AGT-03 | `riskmesh` network | P0 | AGT-02 | Two agents per ARCHITECTURE §4.1. `build_network.mjs --check` passes with no errors. Every warning fixed or justified. | I-01, C-01 to C-03 |
| AGT-04 | Manifest and links | P0 | AGT-03 | `agent-manifest.json` with closed peer policy, BYOK router, actions block. `links.json` present. | C-04, C-18 |
| AGT-05 | Mount the assistant | P0 | AGT-04, UI-01 | Greeting, sample queries (including one it must decline), settings panel, recommended models. | US-08, US-09 |
| AGT-06 | Shared stateless calculator | P1 | AGT-02 | `calculate_fx_shock` shared via bridge to `"*"`. `check_partner.mjs` from a foreign origin passes. | US-13 |

## XS: Cross-site interoperability

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| XS-01 | Market Data peer site | P0 | DATA-01, AGT-01 | Own UI showing ECB rates with sources. `ecb_market_data` network (2 agents). Read actions shared to `"*"`. Deployed on origin B. | ADR-008 |
| XS-02 | Link RiskMesh to Market Data | P0 | XS-01, AGT-04 | Peer URL in the advisor's tools, origin in `allowed_peers`, consent label set. Consent card shown before contact. Decline handled honestly. | US-10, I-04, C-14, C-15 |
| XS-03 | Partner checks on production origins | P0 | XS-02, FND-05 | `check_partner.mjs` passes in both directions with HTTPS origins. Output saved in the PR. | C-05 |
| XS-04 | Optional third-party peer | P2 | XS-02 | Only a listed site that passes `check_partner.mjs`. Failure degrades gracefully. | none |
| XS-05 | Community listing | P1 | XS-03 | A human opens a PR adding both sites to the official `docs/agentic_websites.md`. Registration in the NANDA Index considered. | S-13 |

## QA: Quality

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| QA-01 | Finance unit test suite | P0 | FIN-04 | Golden vectors and invariants from [TESTING.md](TESTING.md). Line coverage at least 90% for the finance package. | none |
| QA-02 | ECB fixture tests | P0 | DATA-03 | Valid, malformed, empty and stale fixtures. | none |
| QA-03 | Site action tests | P0 | AGT-02 | Schema accept/reject cases. Results equal engine results. | C-11 |
| QA-04 | E2E core journeys | P0 | UI-08, XS-02 | Playwright with a scripted LLM via route interception. Journeys in TESTING §5 pass on Chromium and Firefox. | none |
| QA-05 | Compliance verification | P0 | XS-03 | Every item in HACKATHON §7 has evidence (test, script output or recording). Official validator run once published. | Stage One |
| QA-06 | Manual BYOK smoke | P0 | AGT-05, XS-02 | Checklist in TESTING §7 executed on the production URLs. Results recorded in the PR. | I-02, I-05 |

## SEC: Security

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| SEC-01 | Headers, CSP and Trusted Types | P0 | FND-05, AGT-05 | Policy per [SECURITY.md](SECURITY.md) deployed. Chat, ECB fetch and partner call verified working under it. | C-19 |
| SEC-02 | Prompt injection and peer trust review | P1 | XS-02 | Adversarial prompts from SECURITY §6 run. Findings fixed or documented. | none |
| SEC-03 | Dependency audit | P1 | FND-04 | `npm audit` reviewed before submission. No high or critical issues unaddressed. | none |

## SUB: Submission

| ID | Task | Pri | Deps | Acceptance criteria | Refs |
| --- | --- | --- | --- | --- | --- |
| SUB-01 | Devpost text description | P0 | QA-05 | Addresses each judging criterion explicitly. States recommended models and what was built during the period. | S-07, HACKATHON §8 |
| SUB-02 | Demo video | P0 | QA-06 | Under 2 minutes. Real browser use. Narrated by a team member. Public on YouTube. No unlicensed music or trademarks. | S-08, O-01 |
| SUB-03 | Screenshots | P0 | UI-10 | At least 3: Overview, Simulator, Agent Network with trace. | S-09 |
| SUB-04 | Judge testing instructions | P0 | QA-06 | How to get or use a key, recommended models, demo path, no-key path. | S-11 |
| SUB-05 | Submit | P0 | SUB-01 to SUB-04 | Submitted by the Representative by 2027-01-08. Final review before 2027-01-11 16:00 UTC. | ROADMAP |
| SUB-06 | Keep sites live | P0 | SUB-05 | Both origins available until at least 2027-01-18 17:00 PT. Uptime checks during judging. | HACKATHON §10 |
