# Roadmap

Status: **Proposed**. Dates assume team availability that is **not yet confirmed** (D-02 in
[TEAM.md](TEAM.md#pending-decisions)). Re-plan at milestone M0. Tasks are defined in [BACKLOG.md](BACKLOG.md).
Official dates are in [HACKATHON.md](HACKATHON.md#2-key-facts).

## 1. Timeline

| Phase | Dates (2026-2027) | Goal | Exit milestone |
| --- | --- | --- | --- |
| 0. Foundation | Dec 11 to Dec 14 | Shared understanding, documentation, team decisions | **M0** |
| 1. Spikes and scaffold | Dec 14 to Dec 18 | Remove the biggest technical unknowns. Working skeleton with CI and previews. | **M1** |
| 2. Core product | Dec 19 to Dec 27 | Overview, Simulator and explainability on real ECB data. Assistant running locally. | **M2** |
| 3. Agentic interoperability | Dec 28 to Jan 3 | Market Data site, cross-site consent flow, Agent Network page. P0 feature freeze. | **M3** |
| 4. Hardening and assets | Jan 4 to Jan 7 | Tests, compliance evidence, security review, video, text, screenshots | **M4** |
| 5. Submission | Jan 8 | Submit on Devpost (internal target) | **M5** |
| Buffer | Jan 9 to Jan 11 | Fixes only, no new features. Final review. | **M6** (official deadline) |
| Judging | Jan 11 to Jan 18 | Sites live and stable | **M7** |

Holidays in this window (24 to 26 Dec, 31 Dec to 1 Jan, 6 Jan in Spain) are not yet reflected in capacity.

## 2. Milestones and deliverables

| Milestone | Date | Deliverables | Backlog |
| --- | --- | --- | --- |
| **M0** Foundation approved | 2026-12-14 | Documentation merged. Roles, availability, Representative and eligibility confirmed. License chosen. `main` protected. | GOV-01 to GOV-04 |
| **M1** Skeleton | 2026-12-18 | ADR-003 decided. Scaffold, workspaces, CI and preview deployments. ECB feasibility done. Finance engine core with golden tests. | SPK-01 to SPK-03, FND-01 to FND-05, FIN-01 to FIN-03 |
| **M2** Core product | 2026-12-27 | Overview, Simulator, explainability, ECB live data and snapshot, `riskmesh` network with site actions, assistant mounted with BYOK. | FIN-04, FIN-05, DATA-01 to DATA-03, UI-01 to UI-05, UI-08, UI-09, AGT-01 to AGT-05 |
| **M3** Interoperable (P0 freeze) | 2027-01-03 | Market Data site live on origin B. Consent flow on production origins. Agent Network structure and trace. Partner checks pass. | XS-01 to XS-03, UI-06, UI-07, SPK-02, SEC-01 |
| **M4** Submission-ready | 2027-01-07 | E2E green. Compliance evidence complete. Manual BYOK smoke done. Video, text, screenshots and judge instructions ready. | QA-01 to QA-06, SUB-01 to SUB-04 |
| **M5** Submitted | 2027-01-08 | Devpost submission entered by the Representative (editable until the deadline). | SUB-05 |
| **M6** Deadline | 2027-01-11, 16:00 UTC (17:00 CET) | Final verification of URLs, video visibility and repository state. Recommended no later than 12:00 CET. | SUB-05 |
| **M7** Judging complete | 2027-01-18, 17:00 PT | Both sites live and unchanged in behavior. | SUB-06 |

P1 items (FIN-06, FIN-07, AGT-06, UI-10, XS-05, SEC-02, SEC-03, SPK-04) are scheduled into phases 2 to 4 only when the
P0 items of that phase are on track.

## 3. Critical path

```text
GOV-01 → SPK-01 → FND-01 → FND-02 → FIN-01 → FIN-04 → AGT-02 → AGT-03 → AGT-04
       → XS-01 → XS-02 → XS-03 → QA-05 → SUB-01 → SUB-05
```

SPK-01 carries the highest risk. If it fails, switch to the fallback in ADR-003 immediately rather than prolonging it.

## 4. Workstreams

These can proceed in parallel once M1 is reached. Ownership is pending (D-01).

| Workstream | Scope | Main backlog |
| --- | --- | --- |
| Finance and data | Engine, ECB client, snapshot, golden tests | FIN-*, DATA-*, QA-01, QA-02 |
| Agents and interoperability | Runtime, actions, networks, Market Data site, partner checks | AGT-*, XS-*, SPK-02, SPK-04, QA-03 |
| Product and UI | Shell, Overview, Simulator, explainability, Agent Network page, accessibility | UI-*, QA-04 |
| Quality, security and submission | CI, compliance evidence, security review, video and text | FND-04, QA-05, QA-06, SEC-*, SUB-* |

## 5. Delivery risks

| Risk | Mitigation |
| --- | --- |
| Holiday availability reduces capacity | Confirm availability at M0. Keep P1 strictly optional. |
| Spike overruns | Hard time-box of 2 days with a pre-agreed fallback. |
| Late integration between workstreams | Integrate on `main` continuously through small PRs. Hold a demo at every milestone. |
| Official validator published late with new findings | Check the official repository weekly. Keep the buffer for compliance fixes only. |
| Submission-day failures (video upload, Devpost form) | Submit at M5 and edit if needed. Never submit on the last day for the first time. |
