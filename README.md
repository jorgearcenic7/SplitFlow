# RiskMesh

**Open agentic financial risk intelligence for SMEs.**

RiskMesh helps small and medium-sized businesses understand their foreign exchange and interest rate exposure, using
official European Central Bank data, reproducible financial calculations, interactive stress tests and interoperable
AI agents that run in the browser.

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/), hosted by Cognizant with
technology contributions from Cognizant AI Lab, MIT Media Lab's NANDA, Mozilla and AWS.

> **Project status:** documentation and planning phase. No application code exists yet. See
> [docs/ROADMAP.md](docs/ROADMAP.md).

## Problem

European SMEs that trade in foreign currencies or borrow at floating rates carry real financial risk, but rarely have
a treasury team. Their options are fragile spreadsheets, expensive and opaque platforms, or AI chatbots that can invent
numbers.

## Solution

RiskMesh is an open agentic website that:

- computes FX and interest rate exposure with **deterministic, tested formulas** on **official ECB data**;
- lets users **stress-test** scenarios interactively and see **every formula, input, assumption and source**;
- offers an **assistant** that turns plain-language questions into those same calculations, never inventing figures;
- consults a **partner agentic website** for official market data, with explicit user consent, and can be called by
  other agentic websites;
- runs entirely in the browser with the visitor's own LLM key, conforming to the Open Agentic Web
  [MVP specification](https://github.com/cognizant-ai-labs/agentic-web/blob/0.1.0/docs/worldwide_agentic_web_mvp_spec.md).

## MVP at a glance

| Page | What it does |
| --- | --- |
| **Overview** | Preloaded fictional demo company, editable financial data, FX and interest rate exposure with sources. |
| **Simulator** | Preset and custom FX and rate shocks, before/after comparison, explainable results. |
| **Agent Network** | The agents, their tools and partner sites, plus a live trace of what the agents did. |

Full scope, user stories and acceptance criteria are in [docs/PRODUCT.md](docs/PRODUCT.md).

> RiskMesh provides educational risk analytics. It is not financial, investment, accounting or tax advice.

## Team

- Jorge Arce Nicolás (JAN)
- Gonzalo Fernández (GF)
- Mario de la Mora (MDM)

Roles and responsibilities are pending approval. See [docs/TEAM.md](docs/TEAM.md).

## Documentation

| Document | Contents |
| --- | --- |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Vision, target users, user stories, MVP scope, acceptance criteria |
| [docs/HACKATHON.md](docs/HACKATHON.md) | Official rules, specification version, compliance checklist, judging, submission |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, agent networks, data flows, technology stack, decision records |
| [docs/FINANCIAL_DOMAIN.md](docs/FINANCIAL_DOMAIN.md) | Financial concepts, formulas, data sources, worked example, assumptions, limitations |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phases, milestones, dependencies, deliverables |
| [docs/BACKLOG.md](docs/BACKLOG.md) | Prioritized tasks with acceptance criteria and dependencies |
| [docs/TESTING.md](docs/TESTING.md) | Unit, integration, end-to-end and specification compliance testing |
| [docs/SECURITY.md](docs/SECURITY.md) | Privacy, API keys, input validation, prompt injection, agent security |
| [docs/TEAM.md](docs/TEAM.md) | Members, responsibilities, availability, pending decisions |
| [CONTRIBUTING.md](CONTRIBUTING.md) | GitHub Flow, branch and commit conventions, quality standards |
| [AGENTS.md](AGENTS.md) | Mandatory rules for AI coding assistants |

## License

Not yet chosen (pending decision D-06 in [docs/TEAM.md](docs/TEAM.md#pending-decisions)).
