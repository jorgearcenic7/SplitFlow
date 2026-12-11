# Testing

Status: **Proposed** strategy. No tests exist yet. Tools are justified in
[ARCHITECTURE.md §8](ARCHITECTURE.md#8-technology-stack-evaluation).

## 1. Principles

- **Never fabricate results.** Report only tests that were actually run, with the command and its real output.
- **Deterministic by default.** CI never calls a real LLM or the live ECB API. Real services are covered by recorded
  fixtures and by documented manual checks.
- **Test the contract, not the model.** We test that the right tools are offered, validated and executed, and that
  figures match the engine. We do not assert exact LLM wording.
- **Formulas are specified first.** Every formula in [FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md) has golden vectors
  before or with its implementation.

## 2. Test pyramid

| Layer | Tool | Scope | Runs in CI |
| --- | --- | --- | --- |
| Unit | Vitest | Finance engine, validation, ECB parsers, formatting | Yes |
| Agent artifacts | Official `build_network.mjs --check` | Network parses and validates, manifest consistency, no placeholders, partner calls allowed, generated files up to date | Yes |
| Integration | Vitest or `node --test` | Site actions with their JSON Schemas against the engine. Snapshot fallback. | Yes |
| End-to-end | Playwright | User journeys in a real browser with a scripted LLM | Yes (Chromium); Firefox before milestones |
| Partner checks | Official `check_partner.mjs` | Public files, CORS, network validity and bridge, as another origin sees them | Against previews and production |
| Compliance | Checklist and validators | [HACKATHON.md §7](HACKATHON.md#7-technical-compliance-checklist) | Partly automated |
| Manual | Checklists | Real BYOK models, consent UX, accessibility, browsers | Before M4 and before submission |

## 3. Unit tests

**Finance engine (target: at least 90% line coverage of the finance package):**

- **Golden vectors** from [FINANCIAL_DOMAIN.md §8](FINANCIAL_DOMAIN.md#8-worked-example-demo-company), asserted with
  an absolute tolerance of 0.005 EUR on money and 0.005 on ratios.
- **Invariants:**
  - x = 0 or Δr = 0 gives zero impact.
  - ΔV_c(x) has the opposite sign to NOP_c for x > 0.
  - Portfolio P&L equals the sum of per-currency P&L.
  - ΔI is linear in Δr and in floating notional.
  - Fixed loans never change with Δr.
- **Edge cases:** zero positions, only payables, zero interest (ICR not applicable), negative EBIT, bounds of custom
  scenarios, rejection of NaN, Infinity, negative amounts and unknown currencies.
- **Determinism:** the same input object gives a deep-equal output across repeated runs, and inputs are not mutated.

**ECB parsers:** recorded fixtures for each series (valid, empty, malformed, missing observation, stale date). No
network access in unit tests.

## 4. Agent artifact and integration tests

- `node <skill>/scripts/build_network.mjs <network>.hocon --manifest agent-manifest.json --check` for both networks:
  zero errors, and every warning fixed or justified in the PR.
- For each site action:
  - Valid arguments return the same result as calling the engine directly.
  - Invalid arguments are rejected by schema.
  - The effect is `read`.
  - Shared bridge actions expose no visitor data.
- Network content assertions: two agents per network, the front agent named in the manifest, peer URL present in the
  front agent's tools, and the peer origin in `allowed_peers`.

## 5. End-to-end tests

Playwright intercepts requests to the configured LLM router (`page.route`) and replies with scripted,
OpenAI-compatible streaming responses, including tool calls. This makes agent journeys deterministic without editing
the runtime.

| Journey | Asserts |
| --- | --- |
| E2E-01 Navigation | All three pages render. The assistant panel persists across navigation. |
| E2E-02 Demo company | The demo company loads. Figures match the golden vectors (fixture market data). |
| E2E-03 Edit data | Invalid input shows errors. Valid edits update results and persist after reload. Reset restores the demo. |
| E2E-04 Simulator | Each preset gives the expected figures. Custom bounds are enforced. |
| E2E-05 Explainability | Formula, inputs, assumptions and sources are shown for a headline figure. |
| E2E-06 No key | Overview and Simulator work. The assistant shows setup guidance. |
| E2E-07 Assistant tool call | A scripted model calls `website_run_stress_test`. The answer shows figures equal to the Simulator's. |
| E2E-08 Consent | A scripted peer call shows a consent card naming origin B. Declining sends no request to origin B (network log). Allowing loads the peer manifest. |
| E2E-09 Key isolation | With a test key set, no request to origin B and no URL contains the key. |
| E2E-10 Trace | Agent Network lists the agents, tool calls, peer origin and consent decision of the session. |
| E2E-11 Data fallback | With the ECB API blocked, the snapshot badge appears and figures still render. |

## 6. Specification compliance testing

Each item in [HACKATHON.md §7](HACKATHON.md#7-technical-compliance-checklist) needs **evidence** before M4: an
automated test, a script output saved in a PR, or a short recording.

| Items | Evidence |
| --- | --- |
| C-01 to C-04, I-01 | `build_network.mjs --check` output. Network content assertions. |
| C-05, C-06 | `curl -I` with an `Origin` header against production. `check_partner.mjs` output. |
| C-08 to C-10, C-13 | Runtime validation tests with invalid network fixtures. E2E-07. |
| C-11, C-12 | Action tests (read-only by ADR-005). Recorded confirmation flow if any write is ever added. |
| C-14, C-15, I-04 | E2E-08. Manual check on production origins. |
| C-16, I-06 | Test that peer requests contain no private context. RiskMesh does not use `sly_data` in the MVP. |
| C-17, I-07 | Fixtures for an invalid network, a composition cycle, an over-budget request and a denied origin, each with a visible error. |
| C-18 to C-21, I-02, I-05 | E2E-09. Manual BYOK smoke (section 7). |

**Validators:**

1. The official skill scripts `build_network.mjs` and `check_partner.mjs` (Node.js 22+).
2. The official validation script announced for the repository, once published ([HACKATHON.md
   O-03](HACKATHON.md#9-discrepancies-and-open-questions)). Run it well before M5.
3. Community validators listed in the official `docs/agentic_websites.md` (for example Agent Atlas), as a secondary
   signal only.

## 7. Manual checklists

**BYOK smoke (production URLs), per model:**

1. Configure the provider, model and a low-limit key. The "in use" line is correct.
2. Run every sample query, including the one it must decline. Figures match the UI.
3. Trigger the partner call: consent card, allow, decline.
4. Inspect the network panel: the key goes only to the router, nothing goes to origin B before consent, and nothing in
   any URL.
5. Delete the stored settings. The key is gone after reload.

Models: at least the organizers' default small model and one frontier model (SPK-04).

**Other manual checks:** keyboard-only walkthrough, screen reader spot check on the Simulator, 360 px viewport, and
the latest Chrome, Firefox and Safari.

## 8. CI quality gates (proposed)

Required on every pull request once FND-04 exists: lint, typecheck, unit tests, agent artifact checks, build, and
E2E on Chromium. A PR cannot merge with a failing gate. Coverage is reported. The finance package threshold is
enforced once FIN-04 lands.

## 9. Reporting

Every pull request lists the exact commands run and their actual results in the template's Validation section. Write
"Not run" with a reason when a check was skipped.
