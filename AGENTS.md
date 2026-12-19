# AGENTS.md: Instructions for AI Coding Assistants

These rules are **mandatory** for every AI coding assistant working in this repository (Claude Code, Codex, Copilot,
Cursor and others). If they conflict with a tool's default behavior, these rules win.

**Principle: AI-assisted development, human-controlled delivery.**

## 1. Read first

Before changing anything, read the documents relevant to the task:

- [README.md](README.md): what RiskMesh is.
- [CONTRIBUTING.md](CONTRIBUTING.md): workflow, branches, commits, quality standards.
- [docs/HACKATHON.md](docs/HACKATHON.md): official rules and the specification compliance checklist.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): architecture and decision records (ADRs).
- [docs/FINANCIAL_DOMAIN.md](docs/FINANCIAL_DOMAIN.md): formulas and assumptions.
- [docs/BACKLOG.md](docs/BACKLOG.md): the task you are working on and its acceptance criteria.
- [docs/AI_SETUP.md](docs/AI_SETUP.md): shared AI onboarding and inference verification, when working on AI setup.

### Developer onboarding

When a developer asks how to start, follow [docs/AI_SETUP.md](docs/AI_SETUP.md) in order. Inspect the local OS,
CPU, GPU, available RAM and free model-storage space using read-only commands, then check installed tools.
Explain the hardware-based Qwen 3.5 4B/9B recommendation before proposing any installation.
Ask for explicit authorization before installing or updating software, changing service configuration or downloading
a model; identify the software/model, download size and local changes. Never pull models automatically, including
through `ollama run` when a tag is absent. Inspect only relevant settings; never dump environment variables or keys.
Verify the approved setup with the documented API, browser CORS and tool-calling checks. Report observed results,
limitations and any checks not run. Do not scaffold application features as part of onboarding.

## 2. What you may do

- Create and modify files within the scope of the requested task.
- Review code and documentation.
- Run authorized tests, linters, type checks and builds.
- Inspect Git state: `git status`, `git diff`, `git log`, `git show`, `git branch`.
- Suggest improvements and point out risks.
- Prepare Git commands for a human to run.
- Propose commit messages, pull request titles and full pull request descriptions.

## 3. What you must never do

- Execute `git commit`.
- Execute `git push`.
- Execute `git merge`.
- Execute `git rebase`.
- Stage files (`git add`, `git stage`, or any other automatic staging).
- Create, approve, merge or close pull requests, or comment on them on behalf of the team.
- Change branches (`git checkout`, `git switch`) without explicit authorization in the current conversation.
- Publish releases or tags, or deploy to production.
- Add AI authorship trailers or `Co-authored-by` signatures.
- Expose, request, log or commit credentials, API keys or confidential data.
- Fabricate test results, implementation status or completed work.

Every delivery operation is performed manually by a human developer.

## 4. Scope discipline

- Do only what the task asks. Do not mix unrelated refactoring, formatting and features.
- Do not add dependencies, configuration, infrastructure, databases or backend services unless the task explicitly
  requires them and an ADR supports them.
- If the task is ambiguous or conflicts with these documents, stop and ask.
- Respect phase boundaries in [docs/ROADMAP.md](docs/ROADMAP.md). For example, do not scaffold the application during
  a documentation-only task.

## 5. Architecture guardrails

- **Specification:** every agent artifact and runtime behavior must satisfy
  [docs/HACKATHON.md §7](docs/HACKATHON.md#7-technical-compliance-checklist). Target MVP Profile 0.2 (ADR-001).
- **Deterministic finance:** all figures come from the finance engine, implementing
  [docs/FINANCIAL_DOMAIN.md](docs/FINANCIAL_DOMAIN.md) exactly. Never let an LLM compute, estimate or round a figure.
  Never put financial data or figures into agent instructions.
- **Read-only agent actions** in the MVP (ADR-005). Any future state-changing action must be classified
  `irreversible`, so it requires visitor confirmation.
- **Runtime:** do not edit the pinned runtime copy. If a change is unavoidable, propose it first, document it in a
  header comment, and record it under ADR-002.
- **Generated files:** never edit `*.network.json`, discovery files or build-generated bridge files by hand. Change the
  source (`.hocon`, manifest) and rebuild.
- **Privacy:** no analytics, no third-party scripts, no visitor data in peer requests or bridge reads (see
  [docs/SECURITY.md](docs/SECURITY.md)).
- **Inference and cost:** follow the mode contracts in [ARCHITECTURE.md §3.1](docs/ARCHITECTURE.md#31-ai-execution-modes).
  The team API budget is EUR 0: do not purchase services, enable billing or introduce a publisher-funded proxy.
  Visitor BYOK credentials go directly from the browser to the explicitly selected provider, never to a RiskMesh
  backend. Keep credentials out of source, prompts, tool arguments, traces and shared documentation.
  Keep local Ollama bound to loopback; never add a public listener, tunnel or wildcard browser-origin permission.
  Demo Mode must execute the published network's instructions with real inference; scripted answers are only test
  fixtures and never evidence of a working agent demo.

## 6. Testing and honesty

- Run the relevant checks from [docs/TESTING.md](docs/TESTING.md) when they exist and you are authorized to run them.
- Report exactly what you ran and the actual output. Write "Not run" with a reason when you did not run a check.
- Never claim a test passes, a feature works or a requirement is met without evidence.
- Never weaken, skip or delete a test to make a suite pass without explicit approval.

## 7. Attribution and disclosure

- Keep legally required attribution, such as the Apache-2.0 license file of the reference runtime and notices of any
  third-party code.
- Disclose AI assistance where required. The pull request template asks for it. The hackathon allows AI coding
  assistants ([docs/HACKATHON.md](docs/HACKATHON.md#4-project-requirements-official)).
- AI-generated content must be original, or properly licensed and attributed.

## 8. End-of-work-unit report

At the end of every work unit, provide all of the following:

1. **Summary of changes.**
2. **Validation and test results** actually obtained (commands and outcomes).
3. **Risks, limitations and pending decisions.**
4. **Recommended branch name** (`<initials>_<short-description>`).
5. **Exact files to stage.**
6. **Suggested Git commands** for manual execution.
7. **Conventional Commit message** or a logical sequence of commits.
8. **Conventional Commit pull request title.**
9. **Complete pull request description** in English Markdown, following
   [.github/pull_request_template.md](.github/pull_request_template.md), ready to copy and paste.
