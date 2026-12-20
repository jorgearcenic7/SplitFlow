# Contributing to SplitFlow

AI assistants also follow [AGENTS.md](AGENTS.md).

## Branches

- `main` is protected: no direct pushes, everything enters through a pull request.
- One branch per task: `<initials>_<short-description>`, English, lowercase, kebab-case.
- Initials: `jan` (Jorge Arce Nicolás), `gf` (Gonzalo Fernández), `mm` (Mario de la Mora).
- Examples: `jan_bank-ledger`, `gf_openbank-bridge`, `mm_settlement-plan`.
- Bring in the latest `main` before opening or updating a PR. Delete the branch after merging.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): description`, English,
imperative, lowercase start, no trailing period.

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
Append `!` for breaking changes, for example `feat(agents)!: rename settlement tool`.

Scopes: `splitflow`, `openbank`, `agents`, `api`, `db`, `ui`, `domain`, `contracts`, `ci`, `docs`.

```text
feat(api): add settlement plan endpoint
fix(openbank): reject transfer when reserve would be broken
test(domain): cover remainder cents in expense split
```

Several small, coherent commits per PR. Do not mix features, refactors and formatting in one commit.

## Pull requests

- Title in Conventional Commits format, for example `feat(openbank): bridge write window for transfers`.
- Fill in the [template](.github/pull_request_template.md): what changes, how to test it, and whether it touches
  money, permissions or the conformance check.
- Merge needs green CI (tests and conformance check) and approval from another team member.
- Merge strategy (merge commit or squash): pending, see [docs/ROADMAP.md](docs/ROADMAP.md#decisions-and-status).

## Code standards

- TypeScript strict. No `any` without a comment explaining why.
- Money is always integer cents plus an ISO currency (`amountCents`, `reserveCents`). Never floats.
- Domain logic in `packages/domain` is pure: no I/O, clock or randomness.
- Route handlers follow controller, service, repository. Validate every input with Zod at the boundary.
- No new dependency without a reason in the PR.

## Definition of done

- Works on the deployed URL, with a test or a written manual check.
- Amounts come from the API; anything that moves money goes through the bank window.
- `conformance/check_site.mjs` stays green.
- Reviewed by another team member.

## Security

Never commit credentials or `.env` files. See [docs/SECURITY.md](docs/SECURITY.md).
