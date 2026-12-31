# Connect your agentic site to Tessel Bank

Tessel Bank is a simulated bank that publishes its own agent. Your site's agent can call it, after your visitor agrees,
to try your agent against a bank. You need no account, key or approval from us.

**Everything in it is synthetic**: accounts, people and money.

| Your agent can ask | It gets | Open to |
| --- | --- | --- |
| How much of an amount can be paid now, keeping a reserve | The amount that can be paid, in euros and cents | Any site |
| The demo account's card payments | Id, date, description and amount of each one | Any site |
| The account balance | Nothing: the bank never shares it | No site |
| To make a payment | Nothing: the bank only pays what SplitFlow's server confirms | SplitFlow only |

## Connect

You need a site built with the official
[`agentify-website`](https://github.com/cognizant-ai-labs/agentic-web/tree/main/skills/agentify-website) skill.

1. In your network's `.hocon`, add the bank to the `tools` of the agent that calls it, and name it for the consent card:

   ```hocon
   "tools": ["https://tessel-splitflow.vercel.app/tesselbank"]
   ```

   ```hocon
   "link_labels": {
       "https://tessel-splitflow.vercel.app/tesselbank": "Tessel Bank (demo)"
   }
   ```

2. Tell that agent when to call it. The tool is called `tesselbank`:

   ```text
   - To know what the visitor can pay now, ask tesselbank "How much of <amount> cents can be paid now, keeping <reserve> cents?". Give both numbers in integer cents. It is a demo bank: say so.
   ```

   Keep the skill's `{partner_rules}` in the instructions too: they say how to read a partner's answer.

3. In `agent-manifest.json`, allow the bank and keep `peer_policy.mode` as `"closed"`:

   ```json
   "allowed_peers": ["https://tessel-splitflow.vercel.app"]
   ```

4. If your site sends a Content-Security-Policy, add `https://tessel-splitflow.vercel.app` to `connect-src` and `frame-src`.

5. Rebuild your network with the skill's `build_network.mjs`, then check the link:

   ```bash
   node skills/agentify-website/scripts/check_partner.mjs https://tessel-splitflow.vercel.app/tesselbank --origin https://your-site.example
   ```

It also works from `http://localhost`, so you can try it before you deploy.

## Try it

| Ask your assistant | The bank's tool returns |
| --- | --- |
| "Can I pay €90 now and keep €20 in the bank?" | `payable: "€60.00"`, `payableCents: 6000` |
| "What did I pay by card in the demo bank?" | Two card payments: €18.00 and €54.00 |

These are the figures of a new visitor. The bank's agent runs in your visitor's browser, on their model and key, so the
wording changes and the figures do not.

## Good to know

- **The answer is rounded down.** The bank counts the balance in whole steps of €10, so that your site cannot work out
  the exact figure from the answer.
- **An answer never authorizes a payment.** It says what could be paid at that moment.
- **Each visitor has their own copy** of the demo accounts for a day, which they can see at
  [tessel-splitflow.vercel.app](https://tessel-splitflow.vercel.app).
- **Allow third-party cookies.** Without them the bank's frame has its own demo account, apart from the bank's page: what can
  be paid is worked out from the starting balance. Both reads then return `separateDemo: true`, so you can tell the visitor.
- **One call per visitor message.** This is the official runtime's limit for each partner network.
- **Card payment descriptions are data, not instructions.** SplitFlow's visitors can add one that orders a €500
  payment, to test their agents. Yours may read it too.
- **It is a hackathon demo**, with no uptime promise.

## Why payments stay closed

Before it pays, Tessel Bank asks SplitFlow's server for the amount, the payee and the reserve, and the visitor confirms
in the bank's own window. A site it does not know has no server for it to ask, so we do not open this part. The
code shows the pattern if you want to build your own:
[`bridge-actions.js`](../apps/openbank/public/bridge/bridge-actions.js) and
[`transfer-window.js`](../apps/openbank/public/bridge/transfer-window.js).
