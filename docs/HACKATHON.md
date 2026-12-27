# Hackathon: Open Agentic Web Challenge

The [Devpost rules](https://cognizant-agenticweb.devpost.com/rules) prevail over any other material. The official repo
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) is the source of truth for the spec,
runtime, bridge and conformance check. It changes often: last reviewed at `3655714` (2026-12-25).

## Key dates

| Item | Date |
| --- | --- |
| **Submission deadline** | **Mon 2027-01-11, 08:00 PT = 17:00 Madrid** |
| Judging | 2027-01-11 to 2027-01-18 |
| Winners | around 2027-01-19 (public announcement around 2027-01-20) |

Prizes: USD 5,000 + USD 1,500 Otari credits, USD 3,000, USD 2,000, plus Aston Martin F1 merchandise.

## Stage One: conformance

Judges run `node conformance/check_site.mjs https://<our-site>/` (Node 22+, Chrome 120+) on the submitted URL. It
must serve `agent-manifest.json`; a missing manifest is the most common disqualifier.

| Code | Check | How we pass |
| --- | --- | --- |
| S2, M2, N2 | HTTPS; manifest and network readable cross-origin | `Access-Control-Allow-Origin: *` on agent files only |
| M3, N5, N6 | Manifest lists the network; network has agents and a valid `front_man` | `build_network.mjs`; `front_man` = orchestrator |
| M4, P2 | A router runs the network on a real model | `byok_router` with a visitor key; `llm_router.base_url` is the scripted demo |
| N10, P3 | At least one grounded capability | `website_*` actions calling our API |
| P1 | The page runs the network in the browser (a server-side chat fails) | Official runtime on the client |
| P4 | The page asks before an `irreversible` action | Everything that writes or moves money is `irreversible` |
| P5 | The page asks before contacting a partner | Runtime consent card |
| F1, P6 | No API key in public files; the visitor key goes only to the router | Our keys server-side only; BYOK from the browser |

Notes:

- The check calls our actions with made-up values, irreversible ones included: point it at demo data.
- It never contacts partners, so the Tessel Bank integration is judged in Stage Two.
- A custom chat needs `data-agent-check="input"` (and the send button mark) so the check finds it.
- A local-only router (Ollama) does not pass: the page must work with a visitor key through a reachable router.

## Stage Two: judging

Four equally weighted criteria; tie-break in this order:

1. **Technological implementation:** two real agentic sites calling each other, bridge read, bank-confirmed write,
   idempotent ledger.
2. **Design:** a complete product, not a proof of concept: one-click demo, error states, mobile.
3. **Potential impact:** a real problem (trips, shared flats); a pattern any bank that publishes its agent can follow.
4. **Quality of the idea:** an agent negotiating with the bank's agent while respecting the reserve.

## Deliverables

- Public URL of SplitFlow (manifest, network, runtime, interface). Tessel Bank is listed in the manifest.
- English description that addresses each criterion and stresses security and prompt-injection resistance.
- YouTube video under 2 minutes, in English (or subtitled), showing the real site in a browser, narrated by us. No
  unlicensed brands or music.
- At least one screenshot.
- Free, unrestricted test access until 2027-01-18.

## Organizer FAQ (office hour, 2026-12-17)

- **Keys:** judges bring their own (Otari, OpenAI, Anthropic): accept any OpenAI-compatible endpoint. **The visitor's
  key goes straight to the provider or router, never to our server; breaking this disqualifies.**
- **No key:** a demo mode is fine if it still executes the network's instructions and the visitor can enter a key.
  If our quota runs out, replying in the chat (HTTP 200) asking for the visitor's key does not fail Stage One.
- **Otari credits:** none left; do not rely on free credit for the default model.
- **Partners:** separate origins (we keep them, so the consent card shows). Own partners with sample data score the
  same.
- **Two roles:** a labelled persona switcher lets a judge see both sides.
- **Synthetic data:** fine if labelled. A guided demo mode helps.
- **Video:** real site, under 2 minutes; slides, zooms, sped-up segments (labelled) and voice-over are allowed.
- **After submitting:** bugs can still be fixed (we submit a URL, not a repo). Keep the site live until 2027-01-18.
- **Impact:** listing Tessel Bank on the official repo's partner page counts as community contribution.
- **Originality:** unique use cases score higher than copies of the examples.

## Devpost status

A draft exists under the name "Open Agentic Web Project". Rename it to SplitFlow. **A draft does not count until
Submit is pressed.**
