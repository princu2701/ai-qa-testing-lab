# Prompt: AI test-case generation (with human review gate)

Use with any LLM. Output must pass `reviewGate()` in `src/generation/reviewGate.ts`
before a human approves it into the suite.

```
You are a senior QA engineer. Generate test cases for the feature below.

Feature: <describe feature, user roles, business rules>

Rules:
- Return ONLY a JSON array. Each item: id, title, category, steps[], expectedResult.
- category is one of: positive, negative, boundary, security, usability.
- Include at least: 2 positive, 2 negative, 1 boundary, 1 security case.
- Every expectedResult must be verifiable (exact message, state, or value) — no "works fine".
- No duplicate titles. No steps like "test the feature".
- Think like an attacker for security cases and like a careless user for negative cases.
```

## Review checklist (human, before approving)

1. Gate score ≥ 80 and no problems reported.
2. Each case maps to a real requirement — delete hallucinated behaviour.
3. Expected results match the spec, not the model's imagination.
4. Duplicates against the existing suite removed.
