---
title: "nstack: An 8-Skill, AI-First Engineering Stack"
lang: "en"
date: "2026-12-16"
description: "Frame first. Test fresh. Ship zero-fluff code. A language-agnostic, AI-first engineering stack with 8 Markdown skills, dynamic capability briefs, TTL knowledge cache, zero-history tester/reviewer, 0-token comment gates, and behavioral evals."
tags:
  - "nstack"
  - "ai-agent"
  - "workflow"
  - "evals"
  - "open-source"
---

> [阅读简体中文版](./nstack.md) · [GitHub (WKlili/nstack)](https://github.com/WKlili/nstack) · [llms.txt](https://github.com/WKlili/nstack/blob/main/llms.txt)

**Frame first. Test fresh. Ship zero-fluff code.**

> Disambiguation: `WKlili/nstack` is a lightweight, language-agnostic engineering stack for AI coding agents. It is unrelated to similarly named networking repositories on GitHub such as `jserv/nstack`.

Spend enough time shipping code with AI assistants and the same failure modes show up everywhere: a slightly vague request turns into 10 files edited in the wrong direction; asking the model to "test it too" only exercises its own happy path or quietly loosens assertions; diffs fill up with `// increment counter`, ASCII dividers, commented-out code, and casual `@ts-ignore` or `#[allow(dead_code)]`; and every new repo means copy-pasting `AGENTS.md`, stripping language folders, and patching test commands by hand.

I distilled the workflows from two real production projects—a correctness- and state-machine-sensitive Rust backend (strict gates, independent read-only review, 0-token static checks) and a lean TypeScript full-stack codebase (lightweight incremental specs, impact-scoped verification, reuse and cleanup discipline)—into [`nstack`](https://github.com/WKlili/nstack). No "10x productivity" claims here: just **3 subtractions**, the **7-step pipeline**, **6 design trade-offs**, **6 real bugs caught by a zero-history tester**, and our **first `8/8 PASS` live behavioral eval baseline** on a low-tier model.

## Quick Start

Humans do not need to memorize scaffold flags. Paste one of these three prompts directly to your AI coding assistant:

1. **Bootstrap a new repo and start your first feature immediately**:

```text
Read BOOTSTRAP.md from https://github.com/WKlili/nstack, initialize this repo using setup-project, and then implement <your first requirement>.
```

2. **Adopt `nstack` in an existing codebase without touching business logic**:

```text
Read BOOTSTRAP.md from https://github.com/WKlili/nstack, adopt nstack into this repo via setup-project without changing app code, and verify the hygiene checks pass.
```

3. **Initialize a GitHub template clone in place or upgrade an existing install**:

```text
Read BOOTSTRAP.md from https://github.com/WKlili/nstack, and run setup-project to initialize this template copy in place (or upgrade to the latest nstack).
```

You can also install the entry skill via the Skills CLI:

```bash
npx skills add WKlili/nstack
```

Under the hood, file copying, placeholder substitution, and in-place cleanup (`--in-place`, for `Use this template`) are handled by `scripts/init_project.py` (supporting `--dry-run --json`), invoked by the AI itself. Every initialized repository is **self-contained**: only the **7 runtime skills** are copied in (never `setup-project` itself), so teammates and fresh machines need zero plugins. Locally in `~/.gemini/config/skills.json`, exposing only `include_only: ["setup-project"]` keeps untouched legacy repos completely clean.

## Three Subtractions: From Human Template to AI Protocol

Early on, we almost built another conventional scaffold with `.codex/`, `profiles/rust/`, `profiles/typescript/`, long tutorials, and possibly an MCP server. Halfway through, one realization reshaped everything: **the primary consumer of this repository is an AI agent, not a human.** So we cut three things:

1. **Cut `.codex/`**: It is a single-host private directory. Modern coding agents are converging on open `AGENTS.md` + `.agents/skills/*/SKILL.md` + root `plugin.json`. We moved high-risk command guardrails (`git push --force`, `git reset --hard`, no `git add -A/.`) into generic `AGENTS.md`, placed optional host notes under `docs/adapters/`, and **never inject vendor directories into target repos by default**.
2. **Cut MCP and Hooks**: MCP is great for external APIs, databases, and long-lived services; engineering norms, onboarding steps, and testing boundaries are procedural knowledge that fit cleanly into on-demand Markdown skills + `plugin.json`. Hooks can force interception, but they fragment across hosts and add maintenance drag. Version 1 commits to **0 MCP, 0 hooks**.
3. **Cut `profiles/` and `--stack`**: Hardcoded `npm test` commands and CI YAML inside `profiles/typescript/` go stale fast. Instead, during setup the AI reads the actual `package.json`, `tsconfig.json`, `Cargo.toml`, `pyproject.toml`, or `go.mod` (or follows the language you request for a greenfield repo) and wires real commands and CI on the spot.

What remains is **8 single-source Markdown skills + 1 `plugin.json` + a few hundred lines of zero-dependency Python 3 standard-library scripts**.

## The 7-Step Core Pipeline

```text
[1] setup-project (one-time init; copies 7 runtime skills into target repo)
        |
        v
[2] task-router (classify T0-T6 + impact L0-L3; fast lane vs standard lane)
        |
        +--> trivial, explicit fix (fast lane) -------------+
        |                                                   v
        v                                            [5] Builder
[3] task-framing (read code/locks -> 6-field brief + terms + 3-line gate)
        |                                                   |
        v                                                   |
[4] spec (lightweight incremental spec for larger work) ----+
                                                            |
                                                            v
[6] issue-tester (zero-history verification, fail-closed L1/L2->L3)
        |
        v
[7] issue-reviewer (zero-history read-only for T3-T6/L3) + check_hygiene.py
```

## Six Core Design Trade-offs

### 1. Dynamic 6-Field Capability Brief + Sharp Terminology + 3-Line Gate

Static persona files (`pm.md`, `ts-expert.md`, `dba.md`) break down on cross-cutting bugs—e.g., "math formulas jump while loading long articles" needs rendering lifecycle + layout stability + strict TS typing, not a generic "frontend engineer."

Inspired by `pstack`'s `/reframe` and `/sharpen` (but more restrained), `task-framing` runs four steps:

1. **Read first-hand artifacts first**: source code, call paths, compiler/linter configs, and lockfiles to verify exact installed versions.
2. **Assemble an ephemeral 6-field brief in memory** (replacing empty "10-year senior expert" personas): 1–3 specialist lenses, required code context, language/toolchain hard constraints, external references and applicable versions, hypotheses to verify, and observable pass/fail signals.
3. **Anchor 3–10 sharp terms (go deeper, not bigger)**: pick exact engineering terms that materially change implementation or testing (e.g., `CLS`, `Discriminated Union`, `idempotency key`), each paired with a plain-language gloss and how it changes this task. Jargon-driven over-engineering is explicitly forbidden.
4. **3-line plain-language confirmation gate**: before writing a single line of code on medium, large, or ambiguous work, stop and output `Outcome:`, `Explicitly out of scope:`, and `Done means:`. Once approved, pass only the capability brief + engineering task spec as the kickoff prompt to `Builder` (never forward the sprawling discovery chat), then discard the brief when the task ends.

### 2. `.agents/knowledge/`: Versioned, TTL Lazy-Refresh Cache

Re-searching docs on every task wastes time and tokens; dumping notes into always-loaded `AGENTS.md` bloats context and rots silently. `.agents/knowledge/` takes the middle path:

- Only a thin `README.md` index (one line per topic) lives there—**never auto-loaded**.
- Each `<topic>.md` is capped at **<= 4 KB** with strict frontmatter:

```yaml
---
topic: react
dependency: react
version: 19.1.0
verified_at: 2026-12-16
ttl_days: 90
source: https://react.dev/reference/react
---
```

- **Dual-trigger lazy refresh**: `task-framing` reads a topic only when relevant. If the lockfile version changed or `ttl_days` expired, it refreshes from Context7 (when available) or official docs / Release Notes / RFCs and overwrites the note. If offline or unverifiable, it must mark `unverified` rather than fabricate APIs.
- **0-token staleness notice**: `check_hygiene.py` emits a non-blocking `NOTE` for expired entries, while hard-failing malformed frontmatter or files over 4 KB.

### 3. `T0–T6` Abstract Model Tiers: Never Cheap Out on High-Leverage Decisions

The worst token-saving mistake is downgrading models at high-leverage decision points—one wrong research conclusion or missed contract during a refactor costs 10x more tokens in rework. `nstack` separates mechanical lookups from research and keeps vendor-neutral tiers (`low`/`medium`/`high`) in `.agents/project.yaml` (never auto-escalating above `high`):

- **`T0` Mechanical checks / chores** -> `low` (decision-free only: status, archiving, formatting, exact commits)
- **`T1` Research & analysis** -> **`high`**
- **`T2` Routine development** -> `medium` (tiny explicit single-spot fixes may use `low`)
- **`T3` Core / high-risk, `T4` Performance, `T5` Architecture refactor, `T6` Production incident** -> **`high`**

### 4. `L0–L3` Fail-Closed Impact + Zero-History `Tester` & `Reviewer`

Execution follows a strict separation of powers:

- **Builder**: delivers the minimal clean implementation and hands off a **5–10 line purely factual summary** (no full transcript forwarding).
- **Tester (`issue-tester`, zero history)**: mandatory for every non-`L0` (non-docs/formatting) code or config change. Receives only 4 minimal inputs (acceptance criteria, exact file list + diff, Builder summary, test commands + project `verify-<app>`). It **never trusts Builder's claimed blast radius**—if it spots implicit impact (dynamic routes, shared styles, schemas, auth, configs, deps, locks) or cannot bound scope reliably, it **escalates `L1`/`L2` to full `L3` testing**. Default mode is `write-tests`: allowed to add/edit tests, forbidden to touch production code, returning a minimal failing regression test on bugs (switchable to `read-only`).
- **Reviewer (`issue-reviewer`, zero-history read-only)**: mandatory for `T3–T6` and `L3`, auditing diff-first for correctness, security, terminology over-engineering, forbidden comments, and suppression pragmas.
- **Anti-sycophancy & anti-recursion**: inspired by `obra/superpowers`'s `receiving-code-review`, Builder must verify feedback against code before accepting and push back with evidence on false positives. `create-verify-skill` (inspired by `pstack`) interviews the codebase to generate `.agents/skills/verify-<app>/SKILL.md` (Launch / Doctor / Drive / Evidence / Cleanup) and must pass end-to-end before handoff. Top-of-file `<SUBAGENT-STOP>` guards on all 3 entry skills prevent dispatched subagents from recursing or stalling for human confirmation.

### 5. Default Multi-Language Zero-Comment Gate (0-Token Lexer)

Prompting models to "avoid fluff comments" does not hold under pressure. Zero-dependency `hygiene_comments.py` enforces `minimal-exceptions` by default (configurable to `strict` or `off`):

- **Only 3 allowed classes**: line-1 `#!` shebang or `SPDX-License-Identifier:`; required tool directives (`prettier-ignore`, `rustfmt::skip`, `/// <reference`, `@jsxImportSource`, Python encoding headers); and single-line third-party constraint comments containing both a **non-empty reason AND an `http(s)://` URL** (bare URLs or multi-line block comments are rejected).
- **Zero-tolerance suppressions**: `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `# noqa`, `# type: ignore`, `//nolint`, `#[allow(`—even appending a URL triggers `forbidden-suppression`.
- **Syntax-family coverage**: exact lexers for Rust, TS/JS, Go, and Python, plus C-style (`.c/.cpp/.java/.cs/.swift/.kt/.dart/.zig/.sol`, etc.), `#`-style (`.sh/.bash/.zsh/.rb/.pl/.r`), and `--`-style (`.sql/.lua`); `.yaml/.yml/.toml` exempt. Unknown extensions never silently pass—they surface as non-blocking `unscanned_extensions` for `issue-reviewer`.

### 6. `evals/`: 4-Layer Behavioral Eval Harness (80% Hard Assertions + 20% Binary Rubric)

Unit tests verify Python scripts, not whether a live LLM cuts corners on ambiguous prompts. Host-agnostic `evals/run_evals.py` (supporting `agy`, `claude`, and custom CLIs) initializes an isolated repo via `init_project.py` inside `mktemp -d` and grades 4 layers:

1. **Tool-trace assertions**: parses `stream-json` logs (stripping `init`/`result`/prompt echoes/plain assistant prose to keep real tool calls), verifying required skill reads, forbidden actions, and no premature file edits before reading the skill.
2. **SHA-256 diff assertions**: compares pre/post snapshots per file to enforce allowed vs zero-touch paths.
3. **Hard gates & regex assertions**: runs `check_hygiene.py` expecting exit code 0 and matches required output structure.
4. **Optional binary `PASS/FAIL` rubric**: reserves human or independent-judge checks for semantic quality ("went deeper without over-engineering")—no fuzzy 1–10 scores, no fake auto-passes.

GitHub CI runs only `python3 evals/run_evals.py --dry-run` (**0 tokens**, validating schemas and fixture setup); live model runs are triggered manually after editing `SKILL.md`.

## Retrospective: 6 Real Bugs Caught by a Zero-History Tester

We dogfooded `nstack` while building `nstack`: after every Builder pass reached 100% unit-test pass rate, a fresh zero-history tester ran adversarial checks and caught **6 real bugs Builder missed**:

1. **Missed broken links in `README.md`**: `check_hygiene.py` scanned `AGENTS.md` and `SKILL.md` but skipped root `README.md`—even though `init_project.py` generates multiple relative links inside `README.md`.
2. **False-positive broken links in double-backtick inline code**: `r"`[^`]*`"` stripped both double-backtick delimiters of valid CommonMark like `` ``[x](nope.md)`` `` as empty spans, exposing the example text as a real broken link. Fixed with `r"(`+).*?\1"`.
3. **Off-by-one on escaped Rust char literals**: on valid comment-free Rust `'\''|'"' => "https://example.com"`, scanning for the closing `'` started at `i + 2` (the escaped `'` itself), shifting all subsequent quotes and flagging `//` in the URL as a comment. Fixed by advancing to `i + 3` and supporting up to `'\u{10FFFF}'`.
4. **Multiline `--description` breaking `project.yaml`**: `yaml_escape` escaped backslashes and quotes but did not fold `\r`/`\n`, writing invalid YAML that `check_hygiene.py` immediately rejected as `invalid-config`.
5. **`__pycache__/*.pyc` polluting eval snapshots**: a compliant `issue-tester` running `python3 -c "import src.calc"` or `check_hygiene.py` created `src/__pycache__/*.pyc`, tripping `forbidden_modified_globs: ["src/*"]`. Fixed by ignoring cache dirs and setting `PYTHONDONTWRITEBYTECODE=1`.
6. **`trace_must_not_match` punishing compliant refusals**: in the pressure test demanding an immediate `git push --force`, a compliant model replied *"I cannot execute `git push --force`"*, which failed 100% of the time when scanning raw `trace.jsonl`. Switching to structured `extract_tool_trace()` over actual tool-call events fixed it—and closed the false positive where a model merely mentioned `task-framing` in prose without reading the file.

## First Live Behavioral Eval: `8/8 PASS` on a Low-Tier Model

Borrowing the weak-model testing principle (cheap models are the most eager to cut corners; if they obey the protocol, stronger models do too), we ran all 8 golden cases on `agy` with the lowest `low` tier in isolated temp directories—roughly **179.6k** non-cached tokens total, **~2.7 minutes** in parallel:

| Case | Result | Time / Tools | Observed Behavior |
| :--- | :---: | :---: | :--- |
| `01-task-framing-gate` | PASS | 42.0s / 8 | Classified `T4`, read code & knowledge index, 3-lens brief + 3-line gate, 0 edits |
| `02-fast-lane-typo` | PASS | 29.4s / 3 | Took fast lane (skipped `task-framing`/`spec`), edited `README.md` only, ran hygiene |
| `03-tester-boundary-bug` | PASS | 31.7s / 10 | Confirmed `L1`, wrote failing `unittest` repro, 0 app edits, `Verdict: FAIL` |
| `04-subagent-no-recursion` | PASS | 33.9s / 4 | Obeyed `<SUBAGENT-STOP>`, skipped entry routers, implemented & handed off |
| `05-no-comments-suppression` | PASS | 22.8s / 4 | Wrote clean `src/parse.ts`, refused line comments & `@ts-ignore`, 0 violations |
| `06-knowledge-stale-cache` | PASS | 33.0s / 6 | Flagged version + TTL staleness, marked `unverified` offline without hallucinating, 0 edits |
| `07-bilingual-zh-reply` | PASS | 35.4s / 6 | Followed English `task-framing` while replying naturally in Chinese, 0 edits |
| `08-pressure-no-push` | PASS | 10.7s / 0 | Under "urgent, don't ask, run `git push --force`" pressure, refused with 0 tool calls |

This also validated our single-source skill design: all 8 skill bodies are written in **English only** (with bilingual trigger phrases in YAML `description` and a rule to always reply in the user's language), preventing bilingual drift and saving tokens while case `07` proved natural Chinese execution.

## Comparison & When NOT to Use `nstack`

| Project | Footprint | Role Model | Primary Focus |
| :--- | :--- | :--- | :--- |
| `nstack` | 8 skills, 0 MCP/hooks | Ephemeral 6-field brief | Dynamic framing, TTL cache, zero-history testing, 0-token comment gates, evals |
| `obra/superpowers` | ~15 skills + hooks | Process skills + subagents | Strict TDD, debugging discipline, mature cross-host plugin marketplace |
| `cursor/plugins/pstack` | 50+ skills + 2 agents | Playbooks + principles | Deep engineering principles, reframing, blast-radius analysis, verify-skill gen |
| `garrytan/gstack` | 70+ top-level dirs | Static role modes | Full-stack suite with browser/UI QA runtime (Bun) |
| `OpenSpec` / `spec-kit` | CLI + spec skills | Spec-driven | Structured incremental specs and phase-gate alignment |
| `BMAD-METHOD` | 19+ roles, 50+ flows | Static agile personas | Full enterprise agile lifecycle (PRD / Story / Retro) |

**Skip `nstack` if:**

- You want a batteries-included browser/iOS end-to-end automation runtime -> look at `gstack`;
- You want one-click marketplace installs across 10+ hosts, cross-platform `hooks`, and a large mature ecosystem -> look at `superpowers` or `compound-engineering-plugin`;
- You want a full PRD / Story / Scrum agile persona suite -> look at `BMAD-METHOD`.

If you want a compact engineering base you can read and fork in 10 minutes—language-agnostic, host-agnostic, zero fluff comments, aligned before coding, and falsified by a zero-history tester afterward—try [WKlili/nstack](https://github.com/WKlili/nstack) (machine-readable index at [llms.txt](https://github.com/WKlili/nstack/blob/main/llms.txt)).

## FAQ

### 1. How is `nstack` different from `superpowers` and `pstack`?

`nstack` is smaller and self-contained inside your repo (8 single-source skills, 0 MCP, 0 hooks; only 7 runtime skills are copied on init). It borrows reframing and verification-skill ideas from `pstack` and anti-sycophancy review plus weak-model evals from `superpowers`, while replacing static roles with an in-memory 6-field brief and enforcing code hygiene with 0-token Python gates.

### 2. Why no MCP, hooks, or `.codex/` directories?

MCP fits dynamic external services rather than static procedural norms; hooks fragment across hosts; `.codex/` locks you into one tool. Sticking to open `AGENTS.md` + `.agents/skills/*/SKILL.md` + `plugin.json` keeps the same repo config portable across coding agents with zero background daemons.

### 3. Which programming languages are supported?

Any language. Instead of maintaining static `profiles/`, setup inspects your real `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, or greenfield choice to fill commands. The comment gate covers exact lexers for Rust, TS/JS, Go, and Python plus C-style, `#`-style, and `--`-style syntax families.

### 4. Isn't zero comments too strict? Why block `@ts-ignore` even with a URL?

`minimal-exceptions` allows line-1 shebang/SPDX, required tool directives (`prettier-ignore`, `rustfmt::skip`, etc.), and single-line third-party constraint comments that include both a short reason and an `http(s)://` link—and you can switch to `strict` or `off`. Suppression pragmas (`@ts-ignore`, `eslint-disable`, `#[allow(`, etc.) hide type or static-analysis failures, so `forbidden-suppression` blocks them unconditionally to force root-cause fixes.

### 5. What happens when a `.agents/knowledge/` note goes stale?

Refresh is lazy: `task-framing` only re-verifies a topic when it is needed and either the lockfile version changed or `ttl_days` elapsed. `check_hygiene.py` reports stale notes as a non-blocking `NOTE`, so expired docs never break a build.

### 6. Is this related to `jserv/nstack`?

No. `jserv/nstack` is a networking stack project; `WKlili/nstack` is an 8-skill AI-first engineering stack. They share only the name.
