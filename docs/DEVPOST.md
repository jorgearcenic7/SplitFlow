# Devpost submission

Draft texts to paste into Devpost, in English. They describe `main` as of 2026-12-27.

## Before pressing Submit

- [ ] Rename the draft "Open Agentic Web Project" to **SplitFlow**.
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
| Partner site | https://tessel-splitflow.vercel.app |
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

SplitFlow is an open agentic website for shared expenses. Tessel Bank is a second agentic website, a simulated bank on its
own origin. All people, accounts and money are synthetic.

In the demo, Mario owes Jorge €120 for a trip to Rome. Mario has €80 in the bank and wants to keep €30.

1. Mario asks SplitFlow's assistant to plan the payment.
2. The page asks before contacting Tessel Bank and shows the request it will send.
3. SplitFlow's agent asks how much Mario can pay and still keep €30. Tessel Bank answers €50, without giving the balance.
4. SplitFlow's server calculates the payment: €50 now and €70 later. It saves a payment intent that expires in five
   minutes.
5. Tessel Bank opens its own window. Its server checks the intent with SplitFlow's server, and Mario confirms there.
6. SplitFlow's server asks Tessel Bank's server whether the payment exists. Only then does the debt drop to €70.

The assistant can also import Tessel Bank card payments as group expenses. Importing the same payment twice adds nothing.
An activity page shows each step, who took it and who authorized it.

**Take the guided tour** on the home page walks you through it, one button at a time. You can try all of this without an AI key. The keyless demo uses scripted replies, labelled as such,
while the agent networks, consent card and bank window run as usual. Add your own key to use a real model.

### How we built it

Each site publishes a manifest and a Neuro SAN agent network, which the official agentic-web runtime runs in the
visitor's browser. SplitFlow has an assistant, a settlement planner and an expense importer. Tessel Bank has an assistant
and a payments agent. SplitFlow lists Tessel Bank as its only allowed peer.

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
- **A payment request carries only an intent ID.** Tessel Bank reads the amount, payee and reserve from SplitFlow's server,
  so text in a chat cannot replace them. The planning tool takes only a group ID, and the visitor confirms
  the final amount at the bank.
- **The bank keeps the balance private.** It answers only how much can be paid. Neither SplitFlow nor its model sees the
  balance. SplitFlow can still narrow it down to a €10 range when the bank cannot cover the whole debt, but no closer:
  the bank rounds the balance down to a whole €10 first.
- **The chat cannot move money.** On a request from SplitFlow, only a confirmation in Tessel Bank's window can.
- **Imports take only IDs.** The payer and amount come from Tessel Bank's server, not from the model.
- **Partners see only the request text**, after the visitor agrees.
- **Judges can try to trick it.** A button plants a card payment in the bank that orders the agents to pay €500. The
  plan and the bank's window still say €50.
- **Payments happen once.** Idempotency keys, one transfer per intent and a locked balance stop double payments, and
  each transfer writes two ledger entries that add up to zero.
- **Unknown is not success.** If a payment's outcome is unclear, the site says so and does not retry.

### Challenges we ran into

- **Trusting a payment between two sites.** We did not want either site to believe a chat message, so the servers check
  the intent before the payment and the transfer after it.
- **Keeping the model away from amounts.** Our tools take IDs wherever they can. For the plan, the page takes the
  amount from the bank's own answer, asks before saving it, and Tessel Bank checks the real balance again before paying.
- **Giving each visitor their own demo.** Every visitor gets a private copy of the data on both sites and can reset it.

### Accomplishments that we're proud of

- Two independent agentic sites complete a payment together, with consent before contact and confirmation at the bank.
- The two agents agree on a payment without the bank giving the exact balance.
- The reserve is enforced twice: when Tessel Bank says what can be paid and when Tessel Bank makes it.
- Automated tests cover repeated payments, simultaneous confirmations and duplicate imports.

### What we learned

Agents are good at connecting sites that were never integrated. They are a poor place to keep the rules. The more we
moved into code and into the bank's own window, the more freedom we could give the conversation.

### What's next for SplitFlow

- Splitting a receipt item by item, with a third agentic site for receipts.
- Agreeing on partial or scheduled payments, and netting debts across groups.
- Listing Tessel Bank in the agentic-web community directory, so other sites can try their agents against a bank.

## How to test (for judges)

1. Open https://splitflow-tau.vercel.app/groups/rome in a normal desktop Chrome window, not Incognito, and allow
   pop-ups. No account is needed. With third-party cookies blocked, the first payment works, but the bank's agent does not
   see that payment or the trap in step 6.
2. In the message box, select **Scripted demo** and connect OpenRouter or paste your own provider key. Or skip
   this step to use the scripted demo.
3. Select **Pay with Tessel Bank**, allow contact with Tessel Bank and confirm the plan.
4. Select **Send to Tessel Bank**, open Tessel Bank's window and pay €50.00.
5. Back in SplitFlow, select **Verify payment**. The debt drops from €120.00 to €70.00.
6. Select **Reset demo** and, in the Rome group, **Add the trap** to try to trick the agents into paying €500.
7. Use **Viewing as** to see Jorge's side, open **Agent activity** to see each step, and select **Reset demo** to start
   again.

## Community directory entry

Two rows for [`docs/agentic_websites.md`](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/agentic_websites.md)
in the official repo. Send them as a pull request once the version with open reads is live. The fourth column is the
team name on Devpost.

```markdown
|https://tessel-splitflow.vercel.app/|Tessel Bank| Simulated bank (synthetic data) to try your agent against. Ask how much of an amount can be paid while keeping a reserve, or list the demo account's card payments. It never gives the exact balance, and payments are confirmed in the bank's own window. Callable by peers: its bridge shares two reads with every site; only SplitFlow can start a payment. Guide: https://github.com/jorgearcenic7/SplitFlow/blob/main/docs/CONNECT.md | SplitFlow | [Link](https://tessel-splitflow.vercel.app/tesselbank.network.json) |
|https://splitflow-tau.vercel.app/|SplitFlow| Shared expenses that end in a payment: its agent asks Tessel Bank, on another origin and after a consent card, what the visitor can pay while keeping a reserve. Code works out every amount, and the visitor confirms in the bank's own window. Synthetic data; works without a key. | SplitFlow | [Link](https://splitflow-tau.vercel.app/splitflow.network.json) |
```

## How it meets the criteria

| Criterion | Evidence |
| --- | --- |
| Technological implementation | Two live agentic sites on separate origins; a bridge read; a payment confirmed at the bank and verified between servers |
| Design | A complete flow with an activity log, a persona switcher, a private copy per visitor and one-click reset |
| Potential impact | Shared trips and homes are common, and any bank that publishes its agent could follow the same pattern. Any agentic site can already try its agent against Tessel Bank, with a [short guide](https://github.com/jorgearcenic7/SplitFlow/blob/main/docs/CONNECT.md) |
| Quality of the idea | Two agents settle a debt together and keep the visitor's reserve, without the bank giving the exact balance |
