# Contributing to RiskMesh

This guide defines how the team develops, reviews and delivers changes. AI coding assistants must also follow
[AGENTS.md](AGENTS.md).

## Workflow: GitHub Flow

1. Keep `main` stable and deployable at all times.
2. Never develop directly on `main`.
3. Create a short-lived branch from an up-to-date `main` for **one coherent objective**.
4. Commit in small, logical steps.
5. Open **one pull request per branch** as soon as feedback is useful (draft PRs are welcome).
6. Get at least **one human peer review** and **green automated checks**.
7. A human merges, then deletes the branch.

## Branches

Format: `<initials>_<short-description>`

- Initials in lowercase: `jan`, `gf`, `mdm` (see [docs/TEAM.md](docs/TEAM.md)).
- Description in English, lowercase, kebab-case, describing the objective.
- Examples (naming only, not assignments): `jan_risk-engine`, `gf_agent-runtime`, `mdm_dashboard`.

Rules:

- One branch per coherent objective. Split by functionality, responsibility, dependencies and risk, not by line
  count.
- Keep branches short-lived (days, not weeks). Sync with `main` often.
- Never rewrite the history of a shared branch without agreeing it with the team first.
- Delete branches after merging.

## Commits

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(<scope>): <description>

[optional body: what and why]

[optional footer: BREAKING CHANGE, refs]
```

| Type | Use for |
| --- | --- |
| `feat` | A new user-facing capability |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `refactor` | A code change that neither fixes a bug nor adds a feature |
| `test` | Adding or correcting tests |
| `chore` | Maintenance with no production code change |
| `ci` | CI configuration |
| `build` | Build system or dependencies |
| `perf` | Performance improvement |
| `style` | Formatting with no semantic change |
| `revert` | Reverting a previous commit |

Suggested scopes: `finance`, `ecb`, `ui`, `simulator`, `agents`, `runtime`, `peer`, `security`, `deps`, `docs`,
`repo`.

Description rules:

- English, imperative mood ("add", not "added"), lowercase start, no trailing period.
- About 50 characters where practical. Clarity comes first.
- Explain **why** in the body when it is not obvious.

Commit rules:

- Each commit is atomic, coherent and understandable on its own, and the build and tests pass at each commit where
  practical.
- Do not mix features, refactoring and formatting in one commit.
- Do not add AI authorship trailers or `Co-authored-by` lines for AI tools.

Examples:

```text
feat(finance): add net open position calculation
fix(ecb): handle empty observation sets
docs(architecture): record runtime pinning decision
test(finance): add golden vectors for combined stress
```

## Pull requests

- **Title:** a Conventional Commit, for example `feat(simulator): add preset scenarios`.
- **Description:** complete the [pull request template](.github/pull_request_template.md), including the real
  validation results.
- **Size:** big enough to deliver one coherent objective, and small enough to review carefully in one sitting. Avoid
  both oversized PRs and artificially fragmented ones.
- Link the backlog IDs ([docs/BACKLOG.md](docs/BACKLOG.md)) and update task status in the same PR.
- Update the documentation affected by the change in the same PR.

### Reviews

- At least one human approval from a teammate who is not the author.
- Reviewers check correctness, tests, spec compliance, security, financial accuracy and scope.
- Resolve every conversation before merging. Disagreements on scope go to the team (see
  [docs/TEAM.md](docs/TEAM.md#how-decisions-are-made)).

### Merging

- Only a human merges, and only with an approval and green required checks.
- **Recommended strategy (pending decision D-12):** "Rebase and merge" to keep atomic commits in a linear history.
  Use "Squash and merge" when a PR's intermediate commits are not individually meaningful.
- Delete the branch after merging.

### Protecting `main`

Where repository settings allow it: require pull requests, at least one approval and passing status checks, and block
force-pushes and deletion (backlog GOV-04).

## Quality standards

### Code (applies once implementation starts)

- TypeScript in strict mode. No `any` without a written justification.
- Pure functions for financial logic: no I/O, clock reads or randomness (ADR-006).
- Units in names where ambiguity is possible: `amountEur`, `rateDecimal`, `shockBps`.
- Validate at boundaries (UI forms, site actions, external data). See
  [docs/SECURITY.md](docs/SECURITY.md#5-input-validation).
- No new dependency without a stated reason in the PR.
- Never edit generated agent files or the pinned runtime directly (see [AGENTS.md](AGENTS.md)).

### Documentation

- English, concise, no duplication across documents. Link with relative paths.
- Label statements as Official, Guidance, Proposed or Open where relevant (see
  [docs/HACKATHON.md](docs/HACKATHON.md)).
- Formula changes update [docs/FINANCIAL_DOMAIN.md](docs/FINANCIAL_DOMAIN.md) and its tests together.

### Definition of Done

A task is done when:

- [ ] Its acceptance criteria in [docs/BACKLOG.md](docs/BACKLOG.md) are met.
- [ ] Tests are added or updated, and every required check passes (see [docs/TESTING.md](docs/TESTING.md)).
- [ ] Spec compliance impact is assessed against [docs/HACKATHON.md §7](docs/HACKATHON.md#7-technical-compliance-checklist).
- [ ] Security and privacy impact is assessed against [docs/SECURITY.md](docs/SECURITY.md).
- [ ] Affected documentation is updated.
- [ ] It is reviewed and approved by at least one teammate.
- [ ] It is merged to `main` by a human, and the branch is deleted.

## Security

Never commit credentials, API keys or confidential data. Report vulnerabilities privately as described in
[docs/SECURITY.md](docs/SECURITY.md#9-reporting-a-vulnerability).

## References

- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
- [GitLab: version control best practices](https://about.gitlab.com/es/topics/version-control/version-control-best-practices/)
- [Aprender21: Git and GitHub best practices](https://www.aprender21.es/blog/mejores-practicas-git-github)
