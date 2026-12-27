# Devpost submission

Draft texts to paste into Devpost, in English. They describe `main` as of 2026-12-27. Text marked **[needs PR #27]**
is true only once that PR is merged and deployed: delete it or remove the mark before submitting.

## Before pressing Submit

- [ ] Rename the draft "Open Agentic Web Project" to **SplitFlow**.
- [ ] Resolve every **[needs PR #27]** mark below.
- [ ] Run `check_site.mjs` on both live URLs with a real key ([TESTING.md](TESTING.md#conformance)). Without one
      (`--scripted-only`), both passed on 2026-12-27.
- [ ] Add the YouTube link (under 2 minutes, [script](DEMO_SCRIPT.md)) and at least one screenshot.
- [ ] Press **Submit** before Mon 2027-01-11, 17:00 Madrid. A draft does not count.

## Form fields

| Field | Text |
| --- | --- |
| Name | SplitFlow |
| Tagline | Split shared expenses, then let your agent settle up with your bank's agent, without going below the balance you want to keep. |
| Agentic website URL | https://splitflow-tau.vercel.app |
| Partner site | https://openbank-two.vercel.app |
| Repository | https://github.com/jorgearcenic7/SplitFlow |
| Video | _Pending_ |
| Built with | agentic-web runtime, Neuro SAN agent networks (HOCON), TypeScript, Next.js, React, Tailwind CSS, PostgreSQL (Neon), Drizzle ORM, Zod, Vitest, Vercel |

## Description

### Inspiration

After a trip, an expense app tells you what you owe. Then you open your bank, check whether you can afford it, make the
transfer, come back and mark it as paid. The two sites know nothing about each other, and connecting them usually takes
a custom integration for every bank.

We wanted to see what happens when both sites publish an agent instead.

### What it does

SplitFlow is an open agentic website for shared expenses. OpenBank is a second agentic website, a simulated bank on its
own origin. All people, accounts and money are synthetic.

In the demo, Mario owes Jorge €120 for a trip to Rome. Mario has €80 in the bank and wants to keep €30.

1. Mario asks SplitFlow's assistant to plan the payment.
2. The page asks before contacting OpenBank and shows the request it will send.
3. OpenBank's agent reads the balance through OpenBank's own bridge.
4. SplitFlow's server calculates the payment: €50 now and €70 later. It saves a payment intent that expires in five
   minutes.
5. OpenBank opens its own window. Its server checks the intent with SplitFlow's server, and Mario confirms there.
6. SplitFlow's server asks OpenBank's server whether the payment exists. Only then does the debt drop to €70.

The assistant can also import OpenBank card payments as group expenses. Importing the same payment twice adds nothing.
An activity page shows each step, who took it and who authorized it.

**[needs PR #27]** You can try all of this without an AI key. The keyless demo uses scripted replies, labelled as such,
while the agent networks, consent card and bank window run as usual. Add your own key to use a real model.

### How we built it

Each site publishes a manifest and a Neuro SAN agent network, which the official agentic-web runtime runs in the
visitor's browser. SplitFlow has an assistant, a settlement planner and an expense importer. OpenBank has an assistant
and a payments agent. SplitFlow lists OpenBank as its only allowed peer.

We split the work into three roles:

- **The AI understands the request and picks the tools.** It never decides an amount.
- **Code does the maths**, in integer cents, on the server.
- **The person authorizes**, in the bank's own window.

Both sites are Next.js apps with separate PostgreSQL schemas. They share a small tested package for splits, balances and
payment plans.

### Security and prompt injection

We assumed that the model can be wrong or manipulated, and designed so that it matters as little as possible.

- **The visitor's key stays with the visitor.** It goes from the browser to the AI provider they choose, never to our
  servers.
- **A payment request carries only an intent ID.** OpenBank reads the amount, payee and reserve from SplitFlow's server,
  so text in a chat cannot replace them. The model does pass on the balance and reserve when planning, so the visitor
  sees the plan and confirms the final amount at the bank.
- **The chat cannot move money.** On a request from SplitFlow, only a confirmation in OpenBank's window can.
- **Imports take only IDs.** The payer and amount come from OpenBank's server, not from the model.
- **Partners see only the request text**, after the visitor agrees.
- **Payments happen once.** Idempotency keys, one transfer per intent and a locked balance stop double payments, and
  each transfer writes two ledger entries that add up to zero.
- **Unknown is not success.** If a payment's outcome is unclear, the site says so and does not retry.

### Challenges we ran into

- **Trusting a payment between two sites.** We did not want either site to believe a chat message, so the servers check
  the intent before the payment and the transfer after it.
- **Keeping the model away from amounts.** Our tools take IDs wherever they can. For the plan, the model passes on the
  balance and the reserve, the page asks before saving it, and OpenBank checks the real balance again before paying.
- **Giving each visitor their own demo.** Every visitor gets a private copy of the data on both sites and can reset it.

### Accomplishments that we're proud of

- Two independent agentic sites complete a payment together, with consent before contact and confirmation at the bank.
- The reserve is enforced twice: when SplitFlow plans the payment and when OpenBank makes it.
- Automated tests cover repeated payments, simultaneous confirmations and duplicate imports.

### What we learned

Agents are good at connecting sites that were never integrated. They are a poor place to keep the rules. The more we
moved into code and into the bank's own window, the more freedom we could give the conversation.

### What's next for SplitFlow

- Splitting a receipt item by item, with a third agentic site for receipts.
- Agreeing on partial or scheduled payments, and netting debts across groups.
- Listing OpenBank in the agentic-web community directory, so other sites can try their agents against a bank.

## How to test (for judges)

1. Open https://splitflow-tau.vercel.app/groups/rome in desktop Chrome and allow pop-ups. No account is needed.
2. In **AI model settings**, paste your own provider key and select **Save and start**. **[needs PR #27]** Or skip this
   step to use the scripted demo.
3. Select **Pay with OpenBank**, allow contact with OpenBank and confirm the plan.
4. Select **Send to OpenBank**, open OpenBank's window and pay €50.00.
5. Back in SplitFlow, select **Verify payment**. The debt drops from €120.00 to €70.00.
6. Use **Viewing as** to see Jorge's side, open **Agent activity** to see each step, and select **Reset demo** to start
   again.

## How it meets the criteria

| Criterion | Evidence |
| --- | --- |
| Technological implementation | Two live agentic sites on separate origins; a bridge read; a payment confirmed at the bank and verified between servers |
| Design | A complete flow with an activity log, a persona switcher, a private copy per visitor and one-click reset |
| Potential impact | Shared trips and homes are common, and any bank that publishes its agent could follow the same pattern |
| Quality of the idea | The agent works with the bank's agent to settle a debt while keeping the visitor's reserve |
