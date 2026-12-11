# Team

Status: **Draft.** Roles, responsibilities and availability are **not yet assigned or confirmed**. Nothing in this
document should be read as a commitment by any team member until the team approves it through a pull request.

## Members

| Name | Initials | Branch prefix | GitHub | Role | Availability |
| --- | --- | --- | --- | --- | --- |
| Jorge Arce Nicolás | JAN | `jan_` | Repository owner ([jorgearcenic7](https://github.com/jorgearcenic7)) | Pending (D-01) | Pending (D-02) |
| Gonzalo Fernández | GF | `gf_` | Pending | Pending (D-01) | Pending (D-02) |
| Mario de la Mora | MDM | `mdm_` | Pending | Pending (D-01) | Pending (D-02) |

The example branch names in [CONTRIBUTING.md](../CONTRIBUTING.md#branches) show the naming convention only. They do
not imply any assignment.

## Workstreams to assign

Proposed areas of ownership, taken from [ROADMAP.md §4](ROADMAP.md#4-workstreams). Each workstream needs one owner
and one reviewer. A person may own more than one.

| Workstream | Owner | Reviewer |
| --- | --- | --- |
| Finance and data | Unassigned | Unassigned |
| Agents and interoperability | Unassigned | Unassigned |
| Product and UI | Unassigned | Unassigned |
| Quality, security and submission | Unassigned | Unassigned |

## Pending decisions

Organizational decisions. Technical decisions are tracked as ADRs in
[ARCHITECTURE.md §9](ARCHITECTURE.md#9-architecture-decision-records).

| ID | Decision | Needed by | Notes |
| --- | --- | --- | --- |
| D-01 | Workstream ownership and review pairs | M0 (2026-12-14) | Table above. |
| D-02 | Availability of each member from 2026-12-14 to 2027-01-11, including holidays | M0 | Drives the [ROADMAP.md](ROADMAP.md) capacity re-plan. |
| D-03 | Devpost Representative, who enters the submission and receives any prize | M0 | Required by the Rules ([HACKATHON.md §3](HACKATHON.md#3-eligibility-official-summarized)). |
| D-04 | Eligibility check for every member: age of majority, country of residence, and any employment or affiliation with the Sponsor, Partners or their affiliates | M0 | One Employee Entrant limits the whole team to the Employee Prize. |
| D-05 | Who narrates the demo video | M3 | Human narration recommended (HACKATHON O-01). |
| D-06 | Repository license | M0 | Recommendation: Apache-2.0, matching the reference runtime and ecosystem. |
| D-07 | Branch protection settings for `main` | M0 | Requires repository admin rights. |
| D-08 | Communication channel and sync cadence | M0 | For example a short sync at each milestone, plus asynchronous chat. |
| D-09 | Whether to use Mozilla Otari | M2 | If used, the submission must include the Otari account email and feedback (HACKATHON S-12). |
| D-10 | Hosting account ownership and project domains for both origins | M1 | Shared team access avoids a single point of failure. |
| D-11 | Tool-specific pointer files for AI assistants (for example `CLAUDE.md` that references [AGENTS.md](../AGENTS.md)) | M1 | Avoid duplicating rules. |
| D-12 | Pull request merge strategy | M0 | Recommendation in [CONTRIBUTING.md](../CONTRIBUTING.md#merging). |

## How decisions are made

1. Propose the decision in a pull request that updates the relevant document.
2. At least one other team member approves it. Decisions affecting scope, deadline or eligibility need all three
   members.
3. Record the outcome in the document: move it from this table into the relevant section, or set the ADR status.
