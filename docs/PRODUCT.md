# Product

Status: **Draft**, pending team approval.

## 1. Vision

Give every small and medium-sized business the clarity of a corporate treasury desk: understand in minutes how
exchange rates and interest rates affect the business, using official data, transparent formulas and agents that
explain instead of guess.

## 2. Problem

- European SMEs that export, import or borrow at floating rates carry FX and interest rate risk, but rarely have a
  treasury team.
- Typical tools are spreadsheets built once and never updated, or bank and enterprise platforms that are expensive,
  opaque or tied to a product sale.
- Generic AI chatbots answer financial questions fluently but can invent numbers and cannot show how a figure was
  produced.

## 3. Solution

RiskMesh is an open agentic website where a business:

1. Enters or loads its exposures (foreign-currency receivables, payables and loans).
2. Sees its FX and interest rate exposure computed from **official ECB data** by **deterministic, tested formulas**.
3. Stress-tests scenarios interactively.
4. Asks an assistant in plain language. The assistant runs the same calculations as tools and explains the results
   with sources, formulas and assumptions.
5. Watches the agents work: which agents, tools and partner sites were involved, and with what consent.

### Why agents (what the plain site cannot do)

- **Questions become scenarios:** "What happens if the dollar drops 8% and our loan rate rises 150 bp?" turns into a
  parameterized stress test without the user knowing which slider to move.
- **Explanation on demand:** the agent explains a result for the user's specific numbers, citing formula IDs and data
  dates.
- **Composable market context:** the assistant consults a separate agentic website for official market data, with
  user consent. Other agentic sites (marketplaces, invoicing tools) can call RiskMesh to assess FX impact.

## 4. Target users

| Segment | Description | Primary need |
| --- | --- | --- |
| **Primary:** SME owner-manager or finance lead | Euro-based company with foreign-currency trade or floating-rate debt, without a treasury team. | "How exposed am I, and what happens if markets move?" |
| **Secondary:** Advisor or accountant | Supports several SMEs and needs a quick, explainable analysis to discuss with clients. | Transparent, reproducible figures. |
| **Machine users:** Other agentic websites | Sites whose agents need official reference rates or an FX impact calculation. | A reliable, consent-based, public interface. |
| **Hackathon judges** | Evaluate usefulness, design, implementation and idea within minutes. | A clear demo path that works with their own LLM key. |

## 5. User stories

Priority: **P0** is required for the submission, **P1** is planned, **P2** is optional. Implementation tasks live in
[BACKLOG.md](BACKLOG.md).

| ID | Story | Priority |
| --- | --- | --- |
| US-01 | As a visitor, I see a preloaded demo company so I can explore without entering data. | P0 |
| US-02 | As an SME user, I edit my company's financial data so the analysis reflects my business. | P0 |
| US-03 | As an SME user, I see my FX exposure by currency, with EUR equivalents and shock sensitivity. | P0 |
| US-04 | As an SME user, I see my interest rate exposure: floating and fixed debt, annual interest, sensitivity and coverage. | P0 |
| US-05 | As a user, I see where each market value comes from, how recent it is and whether it is live. | P0 |
| US-06 | As an SME user, I run stress tests with presets or custom shocks and compare before and after. | P0 |
| US-07 | As a user, I open an explanation for any figure showing formula, inputs, assumptions and sources. | P0 |
| US-08 | As a user, I ask the assistant questions in plain language and get answers based only on RiskMesh calculations. | P0 |
| US-09 | As a user, I configure my own LLM provider and key and understand what data goes to it. | P0 |
| US-10 | As a user, I let the assistant consult a partner market-data site after explicit consent. | P0 |
| US-11 | As a user, I see the agent network structure and a trace of what the agents did in my session. | P0 |
| US-12 | As a user without an LLM key, I can still use Overview and Simulator fully. | P0 |
| US-13 | As another agentic website, I call RiskMesh to compute the EUR impact of an FX shock on an amount. | P1 |
| US-14 | As an SME user, I enter hedged amounts (forwards) and see the residual exposure. | P1 |
| US-15 | As a user, I see historical volatility for each currency as context for my shocks. | P1 |

## 6. Acceptance criteria

| Story | Acceptance criteria |
| --- | --- |
| US-01 | On first visit, Overview shows the demo company from [FINANCIAL_DOMAIN.md §8](FINANCIAL_DOMAIN.md#8-worked-example-demo-company), clearly labelled as fictional. "Reset to demo" restores it at any time. |
| US-02 | Every field is validated with inline errors and no silent coercion. Invalid data never reaches the engine. Edits persist only in this browser (local storage) and survive a reload. A visible notice says data stays in the browser unless the user chats with the assistant, which sends it to their chosen LLM provider. |
| US-03 | For each currency: net open position, EUR equivalent and P&L for ±10% shocks, consistent with F-FX-01 to F-FX-04. A chart compares currencies. |
| US-04 | Shows floating and fixed totals, annual interest, ΔI for +100 bp and ICR (F-IR-*). ICR shows "not applicable" when interest is zero. |
| US-05 | Each market value shows source (ECB), series key, observation date and a live or snapshot badge. When live data fails, the snapshot is used and the UI says so. No value appears without a date. |
| US-06 | Presets SC-01 to SC-04 and custom shocks within the documented bounds. Results update in under 200 ms after input on a mid-range laptop. A before/after table and chart are shown. The same inputs always produce the same outputs. |
| US-07 | Every headline figure has a "How is this calculated?" control showing formula ID and expression, the input values used, applicable assumptions (A-*) and data sources with dates. |
| US-08 | The assistant answers through tool calls. Any figure it states equals the figure the UI shows for the same inputs. When it cannot answer (advice, forecasts, trading), it says so plainly. Sample questions are offered. |
| US-09 | The settings panel lets the user choose provider, model and key, see which one is in use, and delete stored settings. The key never appears in URLs, published files, traces or requests to partner sites. Recommended models are listed. |
| US-10 | Before any contact with the partner origin, a consent card names the origin and purpose. Declining produces an honest answer without partner data. Partner requests contain no company figures or personal data. |
| US-11 | Agent Network shows both agents, their tools, the partner network and each action's effect classification. During a session it lists agent calls, tool calls, partner origins contacted, consent decisions, errors and timings, without secrets. |
| US-12 | With no key configured, Overview and Simulator are fully functional. The assistant explains how to configure a key. |
| US-13 | A caller site can run the `riskmesh` network and use only the shared stateless calculator and public market data. No RiskMesh visitor data is reachable. |
| US-14 | Hedged notional reduces the net open position per F-FX-05, with hedged and unhedged results shown side by side. |
| US-15 | Shows annualized volatility per F-FX-06, with its window and observation count. |

## 7. MVP scope

**In scope:** stories marked P0, the Market Data peer site, three-page navigation (Overview, Simulator, Agent
Network), and a persistent assistant panel available on every page.

**Out of scope for the MVP:** trading or order execution, real payments, bank connections, authentication or user
accounts, multi-company management, accounting, forecasts, and advanced financial features (VaR as a decision metric,
derivatives pricing, hedge recommendations).

## 8. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Accessibility | Target WCAG 2.2 AA. Keyboard-operable. Charts have text alternatives. |
| Responsiveness | Usable from 360 px wide. Optimized for desktop demos. |
| Browsers | Current Chrome, Edge, Firefox and Safari. |
| Performance | First meaningful view under 2.5 s on a broadband connection. Simulator updates under 200 ms. |
| Models | Works with the organizers' default small model and with at least one frontier model. Recommended models are stated in the UI and submission. |
| Privacy | No analytics, no third-party scripts, no server-side storage. See [SECURITY.md](SECURITY.md). |
| Language | English UI for the hackathon. |

## 9. Demo storyline (for the video and judges)

1. The problem in one sentence, then the Overview of the demo company: USD and CNY exposure and a floating loan.
2. Simulator: apply "Combined" and see the pre-tax result fall, with the formula shown.
3. Ask the assistant a scenario question in plain language. It runs the analysis and the figures match the Simulator.
4. Ask for market context. A consent card appears for the Market Data site, the user allows it, and the answer cites
   the ECB series and date.
5. Agent Network: the trace shows agents, tools, the partner origin and the consent decision.
6. Close on impact: an open, explainable risk building block that other agentic sites can call.

## 10. Success measures

- Passes Stage One: every item in [HACKATHON.md §7](HACKATHON.md#7-technical-compliance-checklist) is verified.
- A judge reaches a meaningful answer within 2 minutes of opening the site, with or without a key.
- Zero discrepancy between agent-stated figures and UI figures in the test suite.
- Golden test vectors from [FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md) pass in CI.
