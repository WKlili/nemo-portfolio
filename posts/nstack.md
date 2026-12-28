---
title: "nstack"
lang: "en"
date: "2026-12-16"
description: "How nstack initializes a GitHub template, scopes verification by risk, and reuses test results across implementation, independent testing, and release."
tags:
  - "nstack"
  - "ai-agent"
  - "workflow"
---

> Repository: [github.com/WKlili/nstack](https://github.com/WKlili/nstack) · [简体中文 README](https://github.com/WKlili/nstack/blob/main/README.zh-CN.md) · [llms.txt](https://github.com/WKlili/nstack/blob/main/llms.txt)

**nstack** gives coding agents a shared workflow across languages and projects. Eight Markdown skills cover setup, implementation, testing, review, and release. The setup skill stays in the source repository. The other seven travel with your project, so a teammate can clone it and start work without installing a plugin.

The [December 19–23 updates](https://github.com/WKlili/nstack/compare/7e955e4...7998523) simplify setup and reduce duplicate test runs. GitHub Actions can now initialize a new repository for you. During development, agents can share test results when they can prove exactly what ran and which code it covered.

## Why nstack?

- **Project context** comes from the source, toolchain configuration, and lockfiles. For tasks that need framing, `task-framing` builds a six-field brief, identifies the terms that affect implementation, and asks for a three-line confirmation.
- **Library notes** in `.agents/knowledge/` load on demand. The agent checks the dependency version and expiration date before using a note. Each file is limited to 4 KB.
- **Independent verification** starts with a fresh context. The tester checks the impact of the diff, challenges critical behavior, and distinguishes new results from reused evidence. The builder cannot declare a change `L0` on its own to skip testing.
- **Local checks** use the Python 3 standard library. The default comment policy catches error-suppression directives such as `@ts-ignore` without calling a model.

## 3 Copy-Paste Prompts to Start Immediately

1. **Local `setup-project` registered (recommended daily workflow)**:
   > "Use `setup-project` to initialize `nstack` in this repository, then help me build <your first feature>."
2. **Any fresh machine — drop the GitHub URL**:
   > "Shallow-clone `https://github.com/WKlili/nstack` into a temporary directory, initialize this repository following its `BOOTSTRAP.md`, then delete the temporary directory."
3. **New repository from GitHub’s `Use this template`**. Wait for the [initial workflow](https://github.com/WKlili/nstack/blob/main/.github/workflows/ci.yml) to finish, then clone or pull the new repository.
   > "Read `AGENTS.md` and `.agents/project.yaml`, fill in my real build/test commands and project context, then help me build <your first feature>."

On the first push to `main` or `master`, GitHub Actions runs `--in-place --keep-workflows`, checks project hygiene, and commits the initialized project. It removes the template sources and keeps the CI workflow for future hygiene checks.

If Actions is disabled and `.nstack-root` is still present, use this fallback in the new repository.

> "Follow the root `BOOTSTRAP.md` to preview the in-place initialization with `--dry-run`, then initialize with `--in-place` and tell me the next step."

## 7-Step Main Pipeline

```text
Task Input
  └─► 1. task-router (T0-T6 tier + abstract model tier + fast lane vs full pipeline)
        ├─[Fast lane: T0 or tiny unambiguous edit]────────────────────┐
        └─[Full pipeline: T1 / T3-T6 / ambiguous or cross-domain T2]  │
              └─► 2. task-framing                                     │
                    (first-hand code & configs                        │
                      + .agents/knowledge/ cache hit or lazy refresh  │
                      + 6-field Capability Brief & precision terms    │
                      + 3-line plain-language confirmation)           │
                    └─► 3. spec (for ambiguous behavior/contracts)    │
                          └─► 4. Builder implementation & smoke ◄─────┘
                                └─► 5. issue-tester (L1–L3)
                                      └─► 6. issue-reviewer (T3–T6, L3, or high risk)
                                            └─► 7. release (audit evidence and close gaps)
```

The [workflow contract](https://github.com/WKlili/nstack/blob/main/docs/workflow-contract.md) describes the handoff between roles. A small, unambiguous edit can skip framing and still require an independent test.

## How much verification does a change need?

A typo in a README and a change to a shared stylesheet can both fit in one line. The typo needs a static check. The stylesheet can affect every page that uses it. For example, moving a terminal prompt on desktop calls for checking the pages that share it, submitting a command, and confirming that the mobile keyboard still leaves room to type.

The [task router](https://github.com/WKlili/nstack/blob/main/skills/task-router/SKILL.md#3-code-impact-scope-l0-l3-fail-closed) applies the highest impact level that matches the change and its callers. Preparing to merge or release does not raise that level by itself. Stricter project requirements and explicit requests for a full run still apply.

- **L0 · Documentation and formatting.** Check hygiene, formatting, and links. Skip dynamic tests only when the change has no effect on code or configuration logic.
- **L1 · Local behavior.** For a fix confined to one module, run its unit tests, affected lint and type checks, and a test of the changed path.
- **L2 · Shared behavior.** For shared styles, functions, configuration, or interfaces, check direct and indirect callers, integrations, and relevant end-to-end paths.
- **L3 · High or uncertain impact.** Changes to authentication, billing, schemas, or build dependencies require the full `commands.check`, key end-to-end tests, and independent review. The same applies when the impact is unclear.

### When can a test result carry over?

Suppose the builder has already run an expensive browser suite. Before scheduling it again, the tester checks the recorded commit, clean source tree, covered paths, exact command and arguments, configuration, dependencies, fixtures, environment, and accessible output. A matching success can count toward the release checks if the project’s freshness rules allow it. A flaky pass, a missing log, or a different fixture leaves a gap.

For every non-`L0` candidate, the [tester](https://github.com/WKlili/nstack/blob/main/skills/issue-tester/SKILL.md) still runs focused checks independently, including a boundary or failure case. The report labels reused results separately and preserves the first failure alongside any retries. Each required role gives its own verdict on the current candidate.

At [release](https://github.com/WKlili/nstack/blob/main/skills/release/SKILL.md), a new base or commit triggers a fresh look at the combined diff and resulting tree. Rerun invalidated checks and fill missing coverage. Assign one owner to each expensive run and record the remaining risk and budget before starting. Missing, failed, or disputed requirements block release.

During active work, agents report progress and risks every 30 minutes. After **three consecutive blocked repair rounds**, they stop automatic retries and bring the evidence, blockers, and options to the decision maker. Elapsed time alone no longer triggers escalation.

## One-Time Local Registration (Optional, Antigravity / `skills.json` Hosts)

```bash
git clone https://github.com/WKlili/nstack.git ~/template/nstack
```

Register only `setup-project` in `~/.gemini/config/skills.json` (to avoid polluting global runtime skills):

```json
{
  "entries": [
    {
      "path": "~/template/nstack/skills",
      "include_only": ["setup-project"]
    }
  ]
}
```

### Underlying CLI Reference (for AI invocation)

```bash
python3 ~/template/nstack/scripts/init_project.py \
  --target ./my-app --name "my-app" --description "One-line project summary" \
  --mode new --comment-policy minimal-exceptions --json

python3 ~/template/nstack/scripts/init_project.py \
  --target ./existing-repo --mode adopt --dry-run --json
python3 ~/template/nstack/scripts/init_project.py \
  --target ./existing-repo --mode adopt --json

python3 scripts/init_project.py --target . --name "my-app" --in-place --dry-run --json
python3 scripts/init_project.py --target . --name "my-app" --in-place --json
```

> **`adopt` behavior**: `adopt` neither generates nor overwrites existing `README.md` or `.gitignore` (both stay byte-for-byte untouched and are omitted from `skipped`; only overlapping managed template files such as `AGENTS.md`, `.agents/project.yaml`, and `.agents/knowledge/README.md` appear in `skipped`).


## 8 Single-Source Skills

`skills/` is the single source of truth. Initialization copies **only the 7 runtime skills** into `<target>/.agents/skills/` (never `setup-project`). All skill protocols are maintained in English with bilingual triggers, and AI always replies in the user's language:

- [skills/setup-project/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/setup-project/SKILL.md): Project initialization (`new` / `adopt` / `--in-place`), stack upgrades, and immediate first-task handoff (source repo only)
- [skills/task-router/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/task-router/SKILL.md): `T0-T6` tiering, `L0-L3` impact scope, three-role trigger matrix, and context hygiene
- [skills/task-framing/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/task-framing/SKILL.md): `.agents/knowledge/` cache & lazy refresh, 6-field Capability Brief, precision terminology reframing, 3-line confirmation, and Builder injection
- [skills/spec/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/spec/SKILL.md): Concise incremental specs (Goal / `ADDED-MODIFIED-REMOVED` / `WHEN-THEN`) and Issue archival
- [skills/issue-tester/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/issue-tester/SKILL.md): Fresh-context independent dynamic testing, blast-radius audit, safety proofs, and 4-section evidence report
- [skills/issue-reviewer/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/issue-reviewer/SKILL.md): Fresh-context strictly read-only static diff review, anti-over-engineering, and comment/suppression auditing
- [skills/create-verify-skill/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/create-verify-skill/SKILL.md): Codebase-first interview and end-to-end self-verified generation of `.agents/skills/verify-<app>/SKILL.md`
- [skills/release/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/release/SKILL.md): Authorization boundaries, exact-path staging, pre-release gates, rollback readiness, and compounding close-out check

## Customization, Thin Adapters & Upgrades

- **Project config**: `.agents/project.yaml` controls `model_tiers` (`low` / `medium` / `high`), `tester.mode` (`write-tests` / `read-only`), `hygiene.comment_policy` (`minimal-exceptions` / `strict` / `off`), `hygiene.max_knowledge_kb`, `commands`, and `max_file_lines`; AI reads real manifests/configs after init to fill `commands.*` and optionally generate minimal CI/lint configs.
- **Optional thin adapters** (not copied by `init_project.py` by default; `setup-project` adds a one-line `CLAUDE.md` pointer to `AGENTS.md` when Claude Code is detected or requested): [Claude Code](https://github.com/WKlili/nstack/blob/main/docs/adapters/claude-code.md), [Cursor](https://github.com/WKlili/nstack/blob/main/docs/adapters/cursor.md), [Codex](https://github.com/WKlili/nstack/blob/main/docs/adapters/codex.md).
- **Upgrading**: compare `project.template_version` in `.agents/project.yaml` against `version` in `plugin.json`, then follow [skills/setup-project/SKILL.md](https://github.com/WKlili/nstack/blob/main/skills/setup-project/SKILL.md) to refresh the 7 runtime skills and `scripts/{check_hygiene,hygiene_comments}.py` while strictly preserving `AGENTS.md`, `.agents/knowledge/`, `verify-*`, and custom settings.

## When to Use & How It Compares

**Use `nstack` if you want:**
- A lean, self-contained workflow copied directly into your repo so teammates clone and run with zero plugins or hooks.
- Dynamic per-task 6-field Capability Briefs built from first-hand source and lockfiles rather than maintaining static persona files.
- Independent zero-history testing (`issue-tester`), fail-closed `L0-L3` blast-radius gating, and 0-token default zero-comment hygiene gates.

**Skip `nstack` if you want:**
- 50+ static agile personas, sprint ceremonies, or enterprise PM dashboards.
- A built-in browser automation or iOS/mobile UI QA runtime engine.
- Automatic background shell hooks that intercept every agent tool call outside explicit skill protocols.

| Project | Footprint | Role Model | Project Setup | Key Focus |
| :--- | :--- | :--- | :--- | :--- |
| **`nstack` (`WKlili/nstack`)** | 8 skills, 0 MCP/hooks | Dynamic in-memory 6-field brief | Self-contained (7 runtime skills copied) | Framing, TTL knowledge cache, zero-history tester, 0-token comment gate, evals |
| `obra/superpowers` | ~15 skills + hooks | Process skills + subagents | Global plugin | Strict TDD, debugging discipline, cross-host plugin marketplace |
| `cursor/plugins/pstack` | 50+ skills + 2 agents | Playbooks + principles | Plugin | Deep engineering principles, reframing, blast radius, verification skill gen |
| `garrytan/gstack` | 70+ top-level dirs | Static role modes (`/qa`, `/review`, etc.) | Tool suite (Bun) | End-to-end toolset including browser/UI QA runtime |
| `Fission-AI/OpenSpec` / `github/spec-kit` | CLI + spec skills | Spec-driven workflow | CLI `init` into repo | Structured delta specs / phase-gated specification alignment |
| `bmad-code-org/BMAD-METHOD` | 19+ personas, 50+ workflows | Static agile roles | Framework | Full enterprise agile ceremony (PRD, stories, retros) |

## FAQ

- **How is `nstack` different from `superpowers` or `pstack`?** `nstack` stays at 8 single-source Markdown skills with 0 MCP servers and 0 hooks, copying 7 runtime skills directly into each target repo. It focuses on dynamic 6-field capability framing, version+TTL knowledge caching, zero-history testing/review, and 0-token comment hygiene gates.
- **Does `nstack` require MCP servers, hooks, or `.codex/`?** No — `nstack` has zero runtime dependencies beyond Python 3 stdlib for its scripts, installs no hooks or MCP servers, and never creates `.codex/`.
- **Which programming languages does `nstack` support?** All languages. Initialization never ships hardcoded language profiles; after init, the agent inspects real manifests and configs to fill `.agents/project.yaml`, while `hygiene_comments.py` covers Rust, TS/JS, Go, Python, and C/`#`/`--` syntax families.
- **How does `nstack` stop AI from writing noisy comments or `@ts-ignore`?** Target repos include a 0-token stdlib scanner (`scripts/check_hygiene.py` + `hygiene_comments.py`) whose default `minimal-exceptions` policy blocks narrative/dead-code comments and unconditionally forbids error-suppression directives across languages.
- **How does `nstack` keep library knowledge from going stale?** `.agents/knowledge/` is never auto-loaded into context; `task-framing` checks dependency version and TTL before reading a cached `<= 4 KB` note, lazy-refreshing from Context7 or official versioned docs on mismatch or expiry.
- **Is this related to other GitHub repositories named `nstack`?** No. `WKlili/nstack` is an AI coding workflow stack and has no affiliation with unrelated network-stack repositories named `nstack` (such as `jserv/nstack`).

## Self-Checks & Behavioral Evals

```bash
python3 scripts/validate_template.py
python3 -m unittest discover -s tests -v
python3 evals/run_evals.py --dry-run
```

- The [December 23 revision](https://github.com/WKlili/nstack/tree/79985230a847c05a38003c8d6c356f4110d87e3f) includes **48 unit tests** and **8 behavioral evaluation cases**. The dry run checks all eight fixtures without invoking a model.
- `evals/run_evals.py --dry-run` runs in CI at 0 tokens to validate eval fixtures and baseline hygiene; see [evals/README.md](https://github.com/WKlili/nstack/blob/main/evals/README.md) for manual/pre-release live LLM runs (intentionally excluded from per-commit CI).
- `skills/` also follows a standard skill directory layout compatible with `npx skills add WKlili/nstack`.

## License

[MIT](https://github.com/WKlili/nstack/blob/main/LICENSE) © 2026 chen.h
