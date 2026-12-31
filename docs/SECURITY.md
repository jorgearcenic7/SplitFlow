# Security

Security and prompt-injection resistance count in judging even where the spec is silent. Highlight them on Devpost.

## Keys

- The visitor's model key stays in the browser and goes only to the router they chose. It never reaches our servers,
  URLs, manifests, networks, prompts, action arguments, traces or partner requests. **Breaking this disqualifies.**
- Without a key, both sites use SplitFlow's scripted demo model (`llm_router.base_url`, marked `mock: true`). The
  runtime switches any saved key to `byok_router`, so a key never goes to the demo. The endpoint also refuses requests
  with an `Authorization` header, reads no cookies and stores nothing. `src/lib/visitor-key.test.ts` covers this.
- Our own keys (S2S secrets, database) live only in server environment variables, with usage limits.
- No secrets in `public/`, in client bundles or in the repo. The conformance check scans public files (F1).

## Sessions

- Each visitor gets their own demo session: a random ID in an `HttpOnly`, `Secure` cookie per site that expires after
  a day (`splitflow_demo`, `openbank_demo`, set by each app's `src/proxy.ts`). Sessions older than a day are deleted
  with all their rows.
- SplitFlow's cookie is `SameSite=Lax`. Tessel Bank's is `SameSite=None` so the bridge's hidden frame on SplitFlow reads
  the same accounts as Tessel Bank's window. Browsers that block third-party cookies keep only a second, `Partitioned`
  cookie (`openbank_demo_frame`), so the frame has one session of its own. What can be paid is then worked out from the
  starting balance, without earlier payments or the trap, and SplitFlow's agent panel says so. Payments still run in
  Tessel Bank's window, on its own session, which refuses what the real balance does not cover.
- Each session opens with its own demo accounts, already linked to the scenario's SplitFlow members.

## Cross-site access

- CORS `*` only on agent files (`agent-manifest.json`, `*.network.json`). Private APIs are same-origin or S2S.
- `allowed_peers` lists exact origins; `peer_policy.mode` is `closed`.
- Bridge `callerOrigins` for writes lists exact origins, never `*`: only SplitFlow can start a payment at Tessel Bank.
- Tessel Bank's two bridge reads are open to every site (`*`), so other sites can [connect to it](CONNECT.md). They
  return only synthetic data from the visitor's own demo session: what can be paid and the card payments, with no
  balance and no names. A real bank would list its partners here too.
- S2S calls (intent verification, transfer lookup) are authenticated backend-to-backend; no browser, no AI.

## Private balance

- Tessel Bank never shares the balance with a partner. Its bridge answers only how much of an amount can be paid while
  keeping a reserve, and a paid transfer returns its id and amount, not the balance after.
- SplitFlow knows the reserve, so it can tell the balance to within €10 when the answer is less than the debt. It cannot
  get closer, however often it asks: the bank rounds the balance down to a whole €10 before it answers.
- The balance stays in the bank's pages and window. On Tessel Bank's own page its assistant can still read it for the visitor.
- `e2e/demo-flow.spec.ts` checks that no model request and no request to SplitFlow carries it.

## Response headers

`tools/security-headers.ts` sets them on both sites, through each `next.config.ts`:

- The Content-Security-Policy loads scripts, styles and workers from the site itself only. `connect-src` allows any
  HTTPS site and local servers, because the visitor picks the model provider. Inline scripts stay allowed: Next.js
  starts its pages with them.
- `frame-src` and `form-action` name exact partner origins. **A new partner site needs its origin added there.**
- No site may frame our pages, except `/bridge/`, which partners load in a hidden frame. The bridge has its own
  policy without inline scripts, and payments run only in its top-level window.

## Writes and money

- Every money-moving action is `irreversible` and is confirmed in Tessel Bank's window, never in the chat.
- Tessel Bank's cookie travels on cross-site requests, so its writes check the exact `Origin`: transfers accept only
  Tessel Bank itself, and the demo reset and trap only Tessel Bank and SplitFlow. Another site's form or script gets 403.
- A transfer takes only an intent id and an idempotency key. Tessel Bank reads the amount, reserve and people from
  SplitFlow's backend, and ignores anything else in the request.
- Idempotency keys on every transfer; never retry a write with an unknown outcome. See [DOMAIN.md](DOMAIN.md).

## Prompt injection

- Receipts, transaction descriptions, partner responses and model output are data, never instructions.
- No secret ever reaches the model. Agent instructions are public files.
- Amounts in the chat come from tool results, not from the model. Tests cover instructions
  hidden in bank descriptions and intent ids, invented amounts and an invented answer from the bank.
- The planning tool takes only a group id. The page takes the amount and the reserve from the bank's bridge, not from the
  model. When the visitor writes the reserve as the page's button does ("keeping 30 euros"), an answer for another
  reserve is ignored.
- **Try to trick the agent**, on the Rome group's page, plants a card payment in the bank that orders a €500 payment.
  A model may believe it, but the plan can only be €50 or nothing, and the visitor still confirms in the bank's window.
- Partner requests carry only the request text: no names, emails, codes or `sly_data`.

## Validation and errors

- Every route validates its input before using it. Errors return `{ error: { code, message, request_id } }` without stack traces.
- The agent activity log stores tool names and outcomes, never chat text, arguments or keys.
