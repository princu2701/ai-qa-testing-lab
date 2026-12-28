# AI-QA Testing Lab

![CI](https://github.com/princu2701/ai-qa-testing-lab/actions/workflows/ci.yml/badge.svg)

How a QA engineer tests AI systems — and uses AI without trusting it blindly.
Built from production experience testing an AI-native ERP (OCR invoice capture,
AI document imports, bank reconciliation): **every AI feature gets an eval,
every AI-generated test gets a review gate.**

## What's inside

### 1. LLM output evaluation harness (`src/eval/`, `data/`)
A labelled dataset of invoice-extraction cases — GST formats, date variants,
missing fields, credit notes, and traps (order numbers, due dates) — scored
field-by-field for accuracy and exact-match rate.

- `regexExtractor` — deterministic baseline. **Current score: 8/8 exact match, 100% per-field.**
- `llmExtractor` — any OpenAI-compatible endpoint, opt-in via `LLM_API_KEY`.
- Rule: **an LLM prompt/model ships only if it beats the baseline on this dataset.**
  Missing-field cases catch hallucination; trap cases catch confusion.

```bash
npm test          # baseline eval + gate + analyzer tests (CI-safe, no API key)
LLM_API_KEY=... npm run eval:llm   # head-to-head: baseline vs your model/prompt
```

### 2. AI test-generation review gate (`src/generation/`)
AI drafts test cases fast; unreviewed, they fill suites with duplicates and
happy-path-only coverage. `reviewGate()` blocks a generated set unless it has
positive/negative/boundary coverage, no duplicates, and verifiable expected
results — then a human approves. Prompt + checklist in `prompts/test-generation.md`.

### 3. Flaky-test analyzer (`src/flaky/`)
Ranks tests by status flips across runs, separating *flaky* (fix the test)
from *broken* (fix the product) from *stable* — so teams stop re-running CI and hoping.

## Run it

```bash
npm ci
npm run typecheck
npm test
```

## Structure

```
src/eval/         types + scorer (field accuracy, exact match, failure list)
src/extractors/   regex baseline + LLM extractor (OpenAI-compatible)
src/generation/   review gate for AI-generated test cases
src/flaky/        flakiness scoring from run history
data/             labelled invoice cases with notes on why each exists
prompts/          versioned prompts + human review checklists
tests/            node:test suite — eval bar, hallucination checks, gate, analyzer
```

## Roadmap

- [ ] Grow dataset to 50+ cases (scanned/OCR-noise variants, multi-currency)
- [ ] Publish LLM vs baseline results table per model/prompt version
- [ ] Playwright MCP agent workflow: generate → gate → run → report
- [ ] Self-healing locator experiment with failure-rate measurement
- [ ] Cost/latency tracking per eval run

## Author

**Prince Raj** — QA Automation Engineer @ NextBill, testing AI features in
production (OCR invoices, AI imports, reconciliation) plus Playwright TypeScript,
Selenium Java, REST Assured, JMeter.
[GitHub](https://github.com/princu2701) · [LinkedIn](https://www.linkedin.com/in/prince-raj-a1493b228) · [Flagship framework](https://github.com/princu2701/playwright-typescript-erp-framework)

MIT licensed.
