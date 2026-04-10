# PromptOps and EvalOps

This repository includes a minimal prompt + evaluation baseline.

## Prompt Assets

- `prompts/system/base.md`
- `prompts/system/agent.md`

## Eval Dataset

- `evals/datasets/agent-smoke.jsonl`

## Eval Runner

- Script: `scripts/evals/run-evals.mjs`
- NPM command: `npm run evals:run`

Current runner validates:

- required prompt files exist
- dataset exists and is valid JSONL
- each case has required fields (`id`, `input`, `expected`)

## Recommended Next Extension

- Add live model-based scoring against deterministic rubric.
- Track run history over time (trend by commit/branch).
- Fail CI when quality thresholds degrade.
