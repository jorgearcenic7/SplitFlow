# Architecture

Status: **Proposed**. Nothing here is implemented yet. Decisions marked Proposed need team approval through a pull
request. Official constraints come from [HACKATHON.md](HACKATHON.md), and financial logic is specified in
[FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md).

## 1. Principles

1. **Spec first.** Every published artifact and runtime behavior must satisfy the compliance checklist in
   [HACKATHON.md §7](HACKATHON.md#7-technical-compliance-checklist).
2. **Deterministic numbers.** Every figure comes from a pure, tested TypeScript function. LLMs choose which tool to
   call and explain the result. They never compute, round or invent a figure.
3. **Static by default.** No backend, no database, no server-side agent runtime. Everything runs in the visitor's
   browser.
4. **Visitor-controlled inference.** Local AI, BYOK and Demo Mode share one provider-independent network. The team
   API budget is EUR 0; RiskMesh pays for no inference (ADR-004, ADR-011).
5. **Useful without an LLM.** Overview and Simulator work fully without a key. The agent adds natural-language access,
   explanation and cross-site context.
6. **Minimal dependencies.** Every new dependency needs a reason recorded in its pull request.

## 2. System context

```mermaid
flowchart LR
  user([SME finance user])
  judge([Judge or other visitor])
  caller([Other agentic website])

  subgraph browser[Visitor browser]
    ui[RiskMesh UI<br/>Overview, Simulator, Agent Network]
    rt[Agent runtime<br/>reference runtime copy]
    acts[Site actions module]
    fin[Finance engine]
    ecbc[ECB data client]
  end

  main[(RiskMesh site<br/>static origin A)]
  peer[(Market Data site<br/>static origin B)]
  ecb[(ECB Data Portal API)]
  llm[(Visitor-selected router<br/>local Ollama or BYOK provider)]

  user --> ui
  judge --> ui
  ui --> fin
  ui --> ecbc
  rt --> acts --> fin
  acts --> ecbc
  ecbc -->|HTTPS, CORS| ecb
  rt -->|chat; dummy local value or visitor BYOK credential| llm
  rt -->|after consent| peer
  main -->|static files| browser
  caller -->|loads riskmesh network after its own visitor consents| main
```

## 3. Components

| Component | Responsibility | Notes |
| --- | --- | --- |
| **RiskMesh site** (origin A) | Main product: Overview, Simulator, Agent Network pages, assistant panel, published agent artifacts. | Static build (ADR-003, ADR-009). |
| **Market Data site** (origin B) | Small, separate open agentic website that publishes official ECB reference data through its own UI and agent network. A reusable building block for any agentic site. | Second origin, needed for interoperability check I-04 (ADR-008). |
| **Finance engine** | Pure functions for FX exposure, interest rate exposure and stress tests. Each result carries formula IDs, inputs, assumptions and data sources. | No I/O, no randomness, no clock reads. Shared by the UI and the site actions (ADR-006). |
| **ECB data client** | Fetches, parses and validates ECB series. Falls back to a bundled snapshot. Exposes source, series key, observation date and live/snapshot status. | Browser fetch (ECB returns `Access-Control-Allow-Origin: *`, verified 2026-12-11) (ADR-007). |
| **Agent runtime** | Parses, validates and runs the published network in the browser, with visitor inference settings, consent cards, limits and trace. | Pinned copy of the official agentify-website runtime (ADR-002); mode integration remains unverified. |
| **Site actions module** | Registers RiskMesh functions as `website_*` tools with JSON Schema inputs and effect classification. | Read-only in the MVP (ADR-005). |
| **Action bridge** | `bridge/action-bridge.html`, which other agent sites load in a hidden frame to run the reads RiskMesh shares. | Shares only stateless or public reads, never visitor data. |

### 3.1 AI execution modes

Status: **Proposed**, not implemented. These are three user-facing configurations over the same browser runtime and
published agent graph, not separate agent implementations. Setup commands and hardware guidance live only in
[AI_SETUP.md](AI_SETUP.md). ADR-011 extends ADR-004's inference policy.

| Mode | Configuration and prerequisites | Execution and cost |
| --- | --- | --- |
| **Local AI** | Developer/visitor selects local Ollama, `http://localhost:11434/v1`, installed `qwen3.5:4b` or `qwen3.5:9b`, and dummy key `ollama`. Requires suitable hardware and explicit approval for installation/downloads. | Browser orchestrates agents; loopback Ollama performs real inference. No paid API or RiskMesh inference server. |
| **BYOK** | Visitor chooses provider, OpenAI-compatible base URL, tool-capable model and their own private API key. Provider must support direct browser requests. Other API protocols require a separately justified adapter, not changes to the agent graph. | Browser calls only the selected provider directly. The visitor controls any provider charges; the team funds no usage and makes no automatic paid calls. |
| **Demo Mode** | Proposed guided preset: fictional demo company and a bundled, dated market snapshot, suggested questions, and a preflight for an already-installed local 4B/9B model. Uses the local endpoint and dummy value above; no private key entry. | The same runtime loads the published JSON instructions, delegates between agents and executes real read tools backed by the deterministic engine. No paid services, scripted answers or replay presented as inference. |

**Demo assumption and release risk:** this proposal requires local Ollama; it is not an installation-free demo for
every hosted-site visitor. No engine means no agent execution: show setup guidance and keep the non-agent Overview
and Simulator usable once implemented. Do not download models, start services or fall back to a hosted provider
silently. A demo that must work on an unprepared judge's browser needs a separately assessed free inference engine
(for example browser-local inference), hardware/download disclosure and a reviewed ADR. None is adopted here.
The team must confirm whether the local prerequisite is acceptable before advertising the demo or preparing judge
instructions. Test fixtures and conformance-script responses remain distinct from a functional demo.
The current official validator also blocks other loopback endpoints: its browser check needs the explicit BYOK
path rather than Ollama on port 11434. [AI_SETUP.md §8](AI_SETUP.md#8-official-specification-and-validation) records
the command, restriction and evidence required; a manual local demo alone cannot establish submission readiness.

In every mode:

- Provider settings belong to a visitor-controlled runtime profile, never to the public agent instructions.
  Changing provider/model must not change the network or its deterministic financial rules. Verify actual custom
  endpoint settings against the pinned runtime before implementation; do not patch its copy speculatively.
- Keys go only from the browser to the expressly selected model endpoint. There is no RiskMesh backend receiving
  keys, no shared team key and no inference proxy. Keep keys out of prompts, URLs, artifacts, traces and peer calls.
  A peer inherits the caller's active model policy and cannot replace its endpoint or receive its credential.
- Keep credentials in memory by default. Any later opt-in persistence must disclose same-origin JavaScript access,
  offer deletion and verify removal; inspect the pinned runtime's storage/cookie behavior before making guarantees.
  Clear the previous credential when changing providers; never forward it through a redirect to another origin.
- Read-only actions, validation, execution limits and peer-origin consent remain mandatory. Demo fixtures enter
  through the engine and site actions, never as financial figures embedded in agent instructions.
- Ollama stays on loopback with explicitly approved caller origins. Browser CORS, page CSP and local-network
  permissions are separate checks. Public artifact CORS does not authorize access to the local inference server.
- The future settings UI must expose provider, endpoint, model and key, identify the active mode and data recipient,
  and show an actionable error if browser access or tool calling fails. No provider is universally compatible just
  because it advertises an OpenAI API. Arbitrary custom endpoints and a restrictive static CSP need an explicit
  supported-endpoint policy in SEC-01; fail closed for blocked endpoints instead of adding a backend workaround.

Acceptance evidence is a real-model trace of loaded instructions, internal delegation, a grounded action and its
result, plus peer consent and key isolation checks. [AI_SETUP.md §7](AI_SETUP.md#7-verify-the-api-and-tool-calling)
defines the preliminary transport/tool probe; [TESTING.md](TESTING.md) owns the broader test strategy.

## 4. Agent networks

The two-agent minimum comes from interoperability check I-01. The organizers advise keeping each agent simple so small
models cope. Network and agent names below are proposals.

### 4.1 RiskMesh site: network `riskmesh`

| Agent | Role | Tools | Rules |
| --- | --- | --- | --- |
| `riskmesh_advisor` (front agent) | Talks to the visitor, clarifies intent, maps questions to analyses, explains results in plain language with sources. | `website_get_company_profile`, `website_get_market_snapshot`, `risk_analyst`, Market Data peer network URL | Figures only from tool results. Never sends company figures or personal data to a peer. States what RiskMesh cannot do: advice, trading, hedging execution, forecasts. |
| `risk_analyst` | Runs deterministic analyses for a structured request and returns results with formula IDs and assumptions. | `website_analyze_fx_exposure`, `website_analyze_rate_exposure`, `website_run_stress_test` | Validates parameters against the schemas. Never estimates a number itself. |

The specialist split follows the "separate workflow" test in the official network design guide: parameterized
analysis runs in one place, conversation in another. Only the front agent sees chat history, so `risk_analyst`
receives a self-contained `request`.

### 4.2 Market Data site: network `ecb_market_data`

| Agent | Role | Tools |
| --- | --- | --- |
| `market_data_desk` (front agent) | Answers questions about official ECB reference rates and benchmark rates, always citing series key and observation date. | `website_get_fx_reference_rates`, `website_get_rate_benchmarks`, `market_statistics` |
| `market_statistics` | Returns deterministic descriptive statistics (change over period, historical volatility) computed by site actions. | `website_get_fx_statistics` |

### 4.3 Site actions catalog

All MVP actions are `read`: they compute or fetch and never change page state (ADR-005). The `analyze_*` and
`run_stress_test` actions read the current company and market data from page state themselves. Their arguments carry
only scenario parameters (currencies, shocks), so the model never has to copy figures into a tool call.

| Site | Action | Purpose | Shared through bridge |
| --- | --- | --- | --- |
| RiskMesh | `get_company_profile` | Current company data (demo or visitor-edited) from page state. | **No.** Visitor data never leaves through the bridge. |
| RiskMesh | `get_market_snapshot` | ECB data used by the engine, with series keys, dates and live/snapshot status. | Yes, `"*"` (public data). |
| RiskMesh | `analyze_fx_exposure` | Net open positions, EUR equivalents, shock P&L (F-FX-*). | No |
| RiskMesh | `analyze_rate_exposure` | Floating/fixed split, interest cost, sensitivity, ICR (F-IR-*). | No |
| RiskMesh | `run_stress_test` | Combined scenario impact (F-ST-*), without changing the Simulator state. | No |
| RiskMesh | `calculate_fx_shock` | Stateless calculator: a given amount, currency and shock in, EUR impact out. | Yes, `"*"` (P1, backlog AGT-06). |
| Market Data | `get_fx_reference_rates` | ECB euro reference rates for a currency list and a bounded date range. | Yes, `"*"` |
| Market Data | `get_rate_benchmarks` | €STR, ECB key rates, AAA yield curve points. | Yes, `"*"` |
| Market Data | `get_fx_statistics` | Change and historical volatility over a bounded window. | Yes, `"*"` |

## 5. Data flows

### 5.1 Calculation in the UI (no LLM)

```mermaid
sequenceDiagram
  participant U as Visitor
  participant UI as RiskMesh UI
  participant D as ECB client
  participant E as Finance engine
  U->>UI: Open Overview or move a Simulator slider
  UI->>D: getMarketData(currencies, series)
  D-->>UI: values + source + date + live/snapshot
  UI->>E: analyze(company, market, scenario)
  E-->>UI: results + formula IDs + assumptions
  UI-->>U: Figures, charts, "How is this calculated?"
```

### 5.2 Question to the assistant

```mermaid
sequenceDiagram
  participant U as Visitor
  participant RT as Runtime
  participant L as Selected model endpoint (local or BYOK)
  participant A as Site actions
  participant E as Finance engine
  U->>RT: "What if the dollar falls 10% and rates rise 150 bps?"
  RT->>L: Prompt + tool schemas (advisor)
  L-->>RT: Call risk_analyst
  RT->>L: Prompt + tool schemas (analyst)
  L-->>RT: Call website_run_stress_test(args)
  RT->>A: Validate args against JSON Schema, execute
  A->>E: runStressTest(company, market, scenario)
  E-->>A: Deterministic result
  A-->>RT: Result JSON
  RT->>L: Tool result
  L-->>RT: Explanation that cites tool figures
  RT-->>U: Answer + trace (agents, tools, timings)
```

### 5.3 Cross-site call (RiskMesh to Market Data)

```mermaid
sequenceDiagram
  participant U as Visitor
  participant RT as Runtime (origin A)
  participant P as Market Data site (origin B)
  participant L as Selected model endpoint (local or BYOK)
  RT->>RT: Advisor proposes call to https://B/ecb_market_data
  RT->>RT: Check allowed_peers and limits
  RT->>U: Consent card naming origin B and the request
  U-->>RT: Allow
  RT->>P: GET agent-manifest.json, ecb_market_data.network.json (CORS, no credentials)
  RT->>RT: Validate, instantiate peer network locally
  RT->>L: Peer agents run on the visitor's router and key
  RT->>P: Shared reads via hidden bridge frame on origin B
  RT-->>U: Answer with ECB source and date; trace shows origin B
```

Any credential goes only to the visitor's router, never to origin B (C-19, C-20). Local and Demo Mode use local
inference for the peer network too; peer consent is still required. Requests to the peer contain only public
parameters such as currency codes and dates.

### 5.4 Another site calls RiskMesh

A third-party agentic site lists `https://<riskmesh-origin>/riskmesh` in an agent's tools. Its visitor consents, the
`riskmesh` network runs in that visitor's browser, and it can use only the reads shared in
`bridge/bridge-actions.js`: public market data and the stateless calculator. The caller never sees RiskMesh visitor
data, because the bridge does not expose it.

## 6. Published files and hosting

Per spec §3.3 and the official hosting guide. Exact file names are fixed during implementation.

| File | Purpose | Headers |
| --- | --- | --- |
| `agent-manifest.json` | Networks (`name`, `front_man`, `hocon`), `llm_router`, `allowed_peers`, `peer_policy` (`closed`), actions block, linking metadata. | `Access-Control-Allow-Origin: *` |
| `riskmesh.network.json` | Resolved network built from `riskmesh.hocon`. | `Access-Control-Allow-Origin: *` |
| `links.json` | Publisher-owned peer link map. | `Access-Control-Allow-Origin: *` |
| `agent-mcp.json`, `.well-known/nsdeploy*.json` | Discovery metadata generated by the build script. | `Access-Control-Allow-Origin: *` |
| `runtime/` | Runtime ES modules. | `runtime/sandbox-worker.js` gets the CSP from the hosting guide. |
| `bridge/action-bridge.html` | Bridge for callers. | No `X-Frame-Options` or `frame-ancestors` restriction. |
| All pages | Application. | Restrictive CSP with Trusted Types. `connect-src` allows the ECB API, supported LLM routers (including the selected loopback Ollama URL for local/demo use) and the peer origin. `frame-src` allows the peer origin. SEC-01 must reconcile custom endpoints with this policy. See [SECURITY.md](SECURITY.md). |

Generated files (`*.network.json`, discovery files, bridge files written by the build) are never edited by hand.

## 7. Proposed repository layout

Subject to ADR-003 and ADR-010.

```text
riskmesh/
├── apps/
│   ├── web/                 # RiskMesh site (Next.js static export, if ADR-003 is accepted)
│   └── market-data/         # Market Data peer site (static)
├── packages/
│   ├── finance/             # Deterministic engine, pure TypeScript
│   └── ecb/                 # ECB client, parsers, snapshot tooling
├── agents/                  # HOCON sources for both networks
├── docs/                    # This documentation
└── e2e/                     # Playwright tests
```

The site actions module must be a standalone ES module loadable by URL: the runtime imports it through
`actions.module`, and the bridge frame loads it without the React app. The proposed approach compiles
`packages/finance` and `packages/ecb` to plain ES modules served as static files, which both the React UI and the
actions module import. Spike SPK-01 validates this approach.

## 8. Technology stack evaluation

| Technology | Verdict | Justification | Risks and mitigations |
| --- | --- | --- | --- |
| **TypeScript** (strict) | Adopt | Type safety for financial models and schemas. Industry standard. | None significant. |
| **Next.js** (App Router, static export) | Adopt, conditional on SPK-01 | Recognized portfolio stack, good DX, file routing, first-class shadcn/ui support. Static export satisfies "no server". | The SSR/RSC model adds little because everything runs on the client. The runtime is vanilla ES modules that own their DOM. Agent artifacts need custom headers. **Fallback:** Vite + React with the same packages. |
| **Tailwind CSS** | Adopt | Fast, consistent styling. Needed by shadcn/ui. | Keep a small token set to stay coherent. |
| **shadcn/ui** | Adopt | Accessible Radix-based components copied into the repo, so no runtime dependency on a component library. | Only add the components actually used. |
| **Recharts** | Adopt | Declarative React charts that fit exposure bars and scenario comparisons. | Bundle size: import per chart. Provide accessible text alternatives. |
| **ECB Data Portal API** | Adopt | Official, free, no key. CORS enabled. Covers FX reference rates, €STR, key rates and yield curves. | Availability: bundled snapshot fallback. Euribor terms (O-06). |
| **Official reference runtime** (agentify-website copy) | Adopt | The fastest path to spec compliance, with BYOK, consent, limits and site actions already done. | Does not confirm `write` actions (O-05): read-only MVP. Pin a commit and track upstream fixes. |
| **Ollama + Qwen 3.5 4B/9B** | Proposed for local and demo inference | OpenAI-compatible endpoint on existing developer hardware; no paid API. | Actual memory, browser access, tool calling and full-network behavior require measurement. See [AI_SETUP.md](AI_SETUP.md). |
| **Vitest** | Adopt | Fast TS-native unit tests for the engine and parsers. | None. |
| **`node --test`** + official scripts | Adopt | `build_network.mjs --check` and `check_partner.mjs` are the official checks for agent artifacts. | Require Node.js 22+. |
| **Playwright** | Adopt | Cross-browser E2E. Route interception gives a deterministic, scripted LLM in CI. | Real-model behavior still needs a manual smoke test (see [TESTING.md](TESTING.md)). |
| **GitHub Actions** | Adopt | Native CI for required checks on pull requests. | Keep the workflow small and fast. |
| **Vercel** | Adopt, Proposed | Free static hosting with preview deployments and custom headers. Two projects can serve the two origins from one repository. | Header config differs with static export: verify on a preview (SPK-01). Any static host is an acceptable alternative. |
| Database, backend, auth | **Reject** for the MVP | Out of scope. They would add custody of visitor data and keys. | Revisit after the hackathon. |
| Publisher-funded LLM proxy | **Reject** for the MVP | Contradicts organizer guidance (BYOK). Adds a server and cost. | None. |

## 9. Architecture decision records

Status values: Proposed, Accepted, Rejected, Superseded. Acceptance happens through a reviewed pull request that
updates this table.

| ID | Decision | Status | Rationale |
| --- | --- | --- | --- |
| ADR-001 | Target MVP Profile 0.2 (repo tag `0.1.0`), compatible with 0.3. | Proposed | Rules and official FAQ. See [HACKATHON.md §6](HACKATHON.md#6-specification-version). |
| ADR-002 | Use the agentify-website runtime copy, pinned to a specific `agentic-web` commit recorded at scaffold time, keeping its Apache-2.0 license file. Local edits only if unavoidable, each documented in a header comment. | Proposed | Official reference with site actions and peer limits that upstream nsdeploy lacks. |
| ADR-003 | Next.js static export for the RiskMesh site, with Vite + React as fallback. | Proposed, gated by SPK-01 | See section 8. |
| ADR-004 | No backend or database. Visitor-controlled inference through Local AI, BYOK or Demo Mode, per ADR-011. | Proposed, revised by ADR-011 | Static orchestration and EUR 0 team API budget. |
| ADR-005 | Agent-callable actions are read-only in the MVP. State changes happen only through the UI. Any future agent write is classified `irreversible`, so it requires confirmation. | Proposed | Spec §3.1 (C-11) versus runtime behavior (O-05). |
| ADR-006 | Finance engine is a pure TypeScript package, the only source of figures for both UI and agents. | Proposed | Determinism and testability. |
| ADR-007 | ECB data: live browser fetch with a bundled, dated snapshot fallback. ECB-produced series only until Euribor terms are verified. | Proposed | Reliability during judging. O-06. |
| ADR-008 | Cross-site: a team-owned Market Data site on a second origin. RiskMesh exposes public reads to callers. Third-party peers are optional. | Proposed | A reliable I-04 demo, plus a reusable community building block (Potential Impact). |
| ADR-009 | Host both origins on Vercel. | Proposed | Section 8. |
| ADR-010 | Monorepo with npm workspaces (no extra tooling). | Proposed | Shared packages across both sites without publishing. |
| ADR-011 | Share one provider-independent browser agent graph across Local AI (Ollama + Qwen 3.5), visitor BYOK and a guided local-inference Demo Mode. | Proposed; demo prerequisite needs team confirmation | Real instruction execution without team API costs. No paid fallback, no publisher proxy, no automatic installs/downloads. Section 3.1 defines prerequisites and evidence. |

## 10. Technical risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Runtime conflicts with React or Next.js (DOM ownership, ES module loading, CSP) | High | SPK-01 first. Mount in a client-only container that React does not re-render. Vite fallback. |
| Small models fail to call tools reliably | High | Two simple agents, few tools, precise schemas. Test several models (SPK-04). State the recommended models in the UI and submission. |
| Local models exceed available memory or browser access fails | High | Inspect each machine; start with 4B; measure headroom and test actual CORS/CSP/browser permissions. Never expose Ollama publicly. |
| Demo requires software that a judge has not installed | High | State the local prerequisite before use; confirm the demo contract with the team. An installation-free alternative needs its own feasibility decision. |
| Custom BYOK endpoint conflicts with static CSP or provider CORS | Medium | Define supported-endpoint policy in SEC-01, show blocked settings honestly, and preserve direct browser requests. |
| ECB API unavailable during judging | Medium | Bundled snapshot with a visible "as of" date. |
| Peer origin down during judging | Medium | Team-owned peer on the same host. Monitoring before and during judging. |
| Runtime trace not consumable without edits | Medium | SPK-02. Fall back to the runtime's built-in activity view and developer log. |
| Spec or runtime changes upstream | Low | Pin the runtime commit. Weekly review of the official repository. |
