# Hackathon: Open Agentic Web Challenge

This document is the single source of truth for official hackathon facts. Other documents link here instead of
restating rules.

Every statement is labelled:

- **Official**: verified in an official source listed below.
- **Guidance**: stated by the organizers outside the Official Rules (office hours, FAQ). Useful but not binding.
- **Proposed**: a RiskMesh team decision that still needs approval.
- **Open**: not verified, ambiguous or blocked.

Per the Official Rules (section 11), the Official Rules prevail over any other hackathon material.

## 1. Sources

| Source | URL | Retrieved |
| --- | --- | --- |
| Devpost overview | <https://cognizant-agenticweb.devpost.com/> | 2026-12-11 |
| Official Rules | <https://cognizant-agenticweb.devpost.com/rules> | 2026-12-11 |
| Devpost update "Office Hour (Nov 24, 9am PT) - Q&A Summary" | <https://cognizant-agenticweb.devpost.com/updates/47965-office-hour-nov-24-9am-pt-q-a-summary> | 2026-12-11 |
| Official repository (spec, runtime, examples) | <https://github.com/cognizant-ai-labs/agentic-web> | 2026-12-11, `main` at `f977c39` |
| MVP specification | [`docs/worldwide_agentic_web_mvp_spec.md`](https://github.com/cognizant-ai-labs/agentic-web/blob/0.1.0/docs/worldwide_agentic_web_mvp_spec.md) | Tag `0.1.0` |

Access note: Devpost returns HTTP 403 to automated HTTP clients. The pages above were read in a real browser session.
Re-check the Rules and Updates pages weekly, because the Rules allow amendments (section 11).

## 2. Key facts

| Item | Value | Label |
| --- | --- | --- |
| Name | Open Agentic Web Challenge | Official |
| Sponsor and administrator | Cognizant Technology Solutions Corporation | Official |
| Partners | Cognizant AI Lab, Mozilla, NANDA (MIT Media Lab), AWS, UT Austin School of Computing, AI Commons | Official |
| Platform | Devpost, online, public | Official |
| Submission period start | 2026-11-11 20:00 PT (2026-11-12 04:00 UTC) | Official |
| **Submission deadline** | **2027-01-11 08:00 PT = 16:00 UTC = 17:00 CET** | Official |
| Judging period | 2027-01-11 10:00 PT to 2027-01-18 17:00 PT | Official |
| Winners announced | On or around 2027-01-19 08:00 PT | Official |
| RiskMesh internal submission target | 2027-01-08 (see [ROADMAP.md](ROADMAP.md)) | Proposed |

### Prizes

| Prize | Cash | Other | Label |
| --- | --- | --- | --- |
| First | USD 5,000 | USD 1,500 Otari credits, swag, social promotion | Official |
| Second | USD 3,000 | USD 750 Otari credits, swag, social promotion | Official |
| Third | USD 2,000 | USD 500 Otari credits, swag, social promotion | Official |
| Employee Prize | none | USD 250 Otari credits, swag, social promotion | Official |

A submission can win at most one prize. A Devpost update dated 2026-12-11 adds signed Aston Martin F1 team merchandise
to the three main prizes (Guidance: announced in an update, not yet in the Rules).

## 3. Eligibility (Official, summarized)

- Individuals at or above the age of majority where they reside, teams of such individuals, and organizations.
- Excluded: residents of jurisdictions where participation is prohibited (the Rules name Brazil, Quebec, Russia,
  Crimea, Cuba, Iran, North Korea and other comprehensively sanctioned countries), judges and their teams, and people
  involved in running the hackathon.
- Employees of the Sponsor, the Partners or their affiliates may enter, but **a team that includes an Employee Entrant
  can win only the Employee Prize**.
- A team must appoint one **Representative** who enters the submission. Prizes are paid to the Representative, who
  allocates them within the team.
- Projects must not have received financial or preferential support from the Sponsor or Administrator.

Team implications are tracked as pending decisions in [TEAM.md](TEAM.md#pending-decisions) (Representative,
eligibility and affiliation check).

## 4. Project requirements (Official)

From Official Rules section 4, "Project Requirements":

- **What to create:** "a working open agentic website built with standard open web technologies that conforms to the
  open agentic web specification published at <https://github.com/cognizant-ai-labs/agentic-web> as of the start of
  the Submission Period".
- **Functionality:** publicly accessible, runs consistently in a current web browser, and works as shown in the video
  and description.
- **New and existing:** newly created, or significantly updated during the Submission Period. The RiskMesh repository
  was created on 2026-12-11, inside the period.
- **Third-party integrations:** the entrant must be authorized to use any third-party SDK, API or data under its terms.
- **Intellectual property:** original work, solely owned by the entrant. Open source software may be used if its
  licenses are respected and the submission builds on it.
- **AI coding assistants:** allowed (Guidance, office hours Q13).

## 5. Submission requirements checklist (Official)

| # | Requirement | Status |
| --- | --- | --- |
| S-01 | URL of the public open agentic website | Not started |
| S-02 | Publicly accessible conforming `.json` file that describes an agent network and its capabilities | Not started |
| S-03 | A `runtime` file that runs the agent network in the browser | Not started |
| S-04 | An interface that lets users or agents interact with the agent network | Not started |
| S-05 | Optional interface to configure LLMs and keys | Not started |
| S-06 | The agent network interacts with the website, and optionally with other agentic websites or is called by them | Not started |
| S-07 | Text description of features and functionality | Not started |
| S-08 | Demo video under 2 minutes, showing the project running in a browser, with the entrant explaining it, public on YouTube, with no unlicensed third-party trademarks or music | Not started |
| S-09 | One or more screenshots | Not started |
| S-10 | All materials in English (or with English translations) | Not started |
| S-11 | Free, unrestricted access for testing until the judging period ends | Not started |
| S-12 | Only if Otari is used: the Otari account email, and one or two sentences on a problem faced with Otari and how it could improve | Not applicable unless decided (see [TEAM.md](TEAM.md#pending-decisions)) |
| S-13 | Optional: describe and link any tools or services built and shared with the community (counted under Potential Impact) | Proposed (see [ARCHITECTURE.md](ARCHITECTURE.md)) |

Drafts can be edited until the deadline. After it, the submission is frozen (Official, Rules section 5).

## 6. Specification version

**Official requirement:** conformance to the specification "published ... as of the start of the Submission Period"
(2026-11-11 20:00 PT).

**Evidence from the official repository:**

| Ref | Date (PT) | Spec header |
| --- | --- | --- |
| Tag `0.1.0`, commit `e4a8727` | 2026-11-11 19:57 | MVP Profile 0.2, 6 November 2026 |
| Tag `0.2.0` | 2026-11-18 | MVP Profile 0.3, 18 November 2026 |
| `main` at `f977c39` (retrieved 2026-12-11) | 2026-12-11 | MVP Profile 0.3, 18 November 2026 |

Commit `e4a8727` is the last commit on `main` before the Submission Period started. The diff between Profile 0.2 and
Profile 0.3 changes only links and typos. The official FAQ in the repository README states: "Which spec version does
the challenge use? MVP Profile 0.2 or 0.3. They are the same apart from fixed links and typos."

**Proposed:** RiskMesh targets **MVP Profile 0.2 (tag `0.1.0`)** as the normative baseline and stays compatible with
Profile 0.3. See ADR-001 in [ARCHITECTURE.md](ARCHITECTURE.md#9-architecture-decision-records).

The runtime, skill and examples in the repository have evolved since tag `0.1.0`. They are reference
implementations, not the specification.

## 7. Technical compliance checklist

Derived from MVP Profile 0.2. Section numbers refer to the specification. This list is the compliance baseline for
[TESTING.md](TESTING.md#6-specification-compliance-testing).

### 7.1 Publication

| ID | Requirement | Spec |
| --- | --- | --- |
| C-01 | The network follows the Neuro SAN HOCON data model. The published form is fully resolved JSON with no local includes, environment substitutions or publisher-only paths. | §2 |
| C-02 | The network has a stable name, a description, a front agent, and agents with unique names, function descriptions, instructions (when they use an LLM) and tool lists. | §2.1 |
| C-03 | Callable agents and tools expose JSON Schema-compatible inputs. Structured outputs SHOULD declare schemas. | §2.1 |
| C-04 | `agent-manifest.json` lists each network with `name`, `front_man` and `hocon`, plus LLM router metadata and peer policy. | §3.3 |
| C-05 | Public agent artifacts (manifest, network JSON, `links.json`) allow public GET with CORS for cross-origin callers. | §3.3, §3.4 |
| C-06 | HTTPS in production. | §3.2, §3.3 |
| C-07 | Published instructions are treated as public. No secrets in any published file. | §1.1, §2.2 |

### 7.2 Runtime behavior

| ID | Requirement | Spec |
| --- | --- | --- |
| C-08 | The runtime is usable from a normal web page and executes the graph in JavaScript. | §3 |
| C-09 | It rejects malformed networks, duplicate or missing agent references, an invalid front agent and unsupported executable definitions before any model call. | §3.1 |
| C-10 | It supports streaming, tool calls, agent-to-agent delegation, error propagation and bounded history. | §3.1 |
| C-11 | Site actions are validated against their schema. The destination and arguments are shown to the user **before any write or irreversible operation**. | §3.1 |
| C-12 | Timeouts after a write begins are reported as an unknown outcome and never retried by the browser. | §3.1, §5 |
| C-13 | Finite limits on depth, invocations, remote calls, concurrency and elapsed time. | §3.1 |
| C-14 | User consent before contacting any third-party origin (peer manifest, MCP). Redirects to another origin count as new destinations. | §3.2, §5 |
| C-15 | Peer network resolution uses an exact name match in the peer `agent-manifest.json` and fails otherwise. | §3.2 |
| C-16 | Private context (`sly_data`) is deny-by-default across networks. Only explicitly named fields pass. | §2.1, §5 |
| C-17 | Unavailable or unauthorized capabilities fail closed and are reported, never shown as successful. | §2.1, §5 |

### 7.3 Inference

| ID | Requirement | Spec |
| --- | --- | --- |
| C-18 | Default router or BYOK. When BYOK is offered, the user can set the router base URL, model and credential. | §4 |
| C-19 | The BYOK key stays in the browser and goes only to the selected router. It is never placed in URLs, manifests, networks, prompts, action arguments, traces, analytics or peer requests. | §4 |
| C-20 | A peer cannot replace the caller's router or receive the key. | §4 |
| C-21 | Users can delete stored BYOK profiles. | §4 |

### 7.4 Interoperability checks (spec §6)

| ID | Demonstration |
| --- | --- |
| I-01 | Publish a two-agent network and a manifest from an ordinary HTTPS host. |
| I-02 | Load and run it in a browser with the default router, and with the BYOK path if offered. |
| I-03 | Call an internal agent and at least one grounded capability (MCP or a registered site action). |
| I-04 | After user approval, load an exact named network from a second origin and run it in the caller's browser. |
| I-05 | With a user key active, show that the second site never receives the key and cannot change the router. |
| I-06 | Show that private context is absent at the peer unless a field is explicitly allowed. |
| I-07 | Stop an invalid network, a composition cycle, an over-budget request and a denied origin, with visible errors. |

## 8. Judging (Official)

- **Stage One (pass/fail):** is the project a conforming open agentic website per the Submission Requirements? An
  automated script will filter out invalid submissions first (Guidance, office hours Q3).
- **Stage Two:** four **equally weighted** criteria, in this order, which is also the tie-break order:
  1. **Technological Implementation:** how well the project is built and how effectively it uses the specification.
  2. **Design:** a complete, coherent product experience, not just a technical proof of concept.
  3. **Potential Impact:** a credible, specific case for solving a real problem for a real audience, backed by what is
     demonstrated, including any tools or services shared with the community.
  4. **Quality of the Idea:** a creative, non-obvious use of an open agentic website that shows genuine understanding
     of the problem space.
- Judging may use expert panels, peer review, automated AI-driven analysis, or a combination. Judges are not
  required to test the project or to watch more than two minutes of video.

### Organizer guidance that shapes RiskMesh (non-binding)

From the 2026-11-24 office hour summary:

- Usefulness matters most: show a problem agents solve that the plain site cannot.
- Judges probably read the submission text first, so it should address each criterion explicitly.
- Visitors and judges bring their own LLM key, and the site should not pay for tokens.
- The site should ideally work with any model, including small ones. State any model requirement in the site and the
  submission.
- The reference runtime and UI are optional. The only hard requirement is spec compliance.
- Synthetic or sample data is acceptable.
- The video should show real use, narrate what happens, and explain what agents add.
- Keep the site live until 2027-01-18 17:00 PT, and longer if asked. Sites that keep running are a strong signal of
  value.

## 9. Discrepancies and open questions

| ID | Topic | Detail | Handling |
| --- | --- | --- | --- |
| O-01 | Video narration | The overview page says the video "must include the Entrant explaining the Project (not AI generated)". The Rules say "should include the Entrant explaining the Project". Office hours say "A voiceover tool is fine". | Rules prevail. **Proposed:** a team member narrates in their own voice, which satisfies every version. |
| O-02 | Criteria count | Office hours list "Community contribution" as a separate criterion. The Rules fold it into Potential Impact. | Rules prevail. Shared tools still count, under Potential Impact. |
| O-03 | Validation tool | The repository README says an official validation script "will be in this repo before the challenge deadline". As of 2026-12-11 it is not published. | Watch the repository. Until then, use the skill scripts and community validators (see [TESTING.md](TESTING.md)). |
| O-04 | `actions.json` | Office hours Q10 mention "an actions.json". The reference examples declare actions in the `actions` block of `agent-manifest.json` plus a module, and contain no `actions.json`. | Follow the reference implementation. Re-check against the official validator when it ships. |
| O-05 | Write confirmation in the reference runtime | The runtime README states that `write` actions run without showing the visitor first, "which the spec does not allow" (spec §3.1, C-11). | **Proposed:** no agent-callable write actions in the MVP (ADR-005 in [ARCHITECTURE.md](ARCHITECTURE.md#9-architecture-decision-records)). |
| O-06 | Third-party data terms | Euribor series on the ECB Data Portal are labelled "provided by Refinitiv". Reuse terms for redistribution are not verified. | **Open.** Use ECB-produced series until terms are verified (see [FINANCIAL_DOMAIN.md](FINANCIAL_DOMAIN.md#3-data-sources)). |
| O-07 | Stage One script | The checks performed by the automated filter are not published. | Satisfy every item in section 7 and test against public validators. |

## 10. After submission

- Keep every RiskMesh origin (main site and peer site) live and unchanged in behavior at least until 2027-01-18
  17:00 PT (Official: testing access until the judging period ends).
- Changes after the deadline may not be seen by judges (Guidance), and the Devpost submission is frozen (Official).
- Winners must complete affidavits and tax forms within 10 business days of receiving them (Official, section 8).
