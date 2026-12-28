import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, formatReport } from '../src/eval/scorer';
import type { EvalCase } from '../src/eval/types';
import { regexExtractor } from '../src/extractors/regexExtractor';
import { llmExtractor } from '../src/extractors/llmExtractor';
import { reviewGate, type GeneratedTestCase } from '../src/generation/reviewGate';
import { analyzeFlakiness } from '../src/flaky/analyzer';

const cases = JSON.parse(readFileSync(new URL('../data/invoice-cases.json', import.meta.url), 'utf8')) as EvalCase[];

test('regex baseline scores high on the labelled invoice dataset', async () => {
  const report = await evaluate(regexExtractor, cases);
  console.log('\n' + formatReport('Regex baseline', report));
  assert.equal(report.cases, 8);
  // Baseline bar: an LLM extractor must beat this before it ships.
  assert.ok(report.exactMatchRate >= 0.75, `exact match rate ${report.exactMatchRate} below bar`);
  for (const score of report.fieldScores) {
    assert.ok(score.accuracy >= 0.75, `${score.field} accuracy ${score.accuracy} below bar`);
  }
});

test('extractor does not invent missing tax or vendor', async () => {
  const noTax = cases.find((c) => c.id === 'inv-004')!;
  assert.equal(regexExtractor(noTax.input).taxAmount, null);
  const noVendor = cases.find((c) => c.id === 'inv-008')!;
  assert.equal(regexExtractor(noVendor.input).vendorName, null);
});

test('trap case: order number and due date are ignored', async () => {
  const trap = cases.find((c) => c.id === 'inv-005')!;
  const actual = regexExtractor(trap.input);
  assert.equal(actual.invoiceNumber, 'NH-2026-77');
  assert.equal(actual.invoiceDate, '2026-04-01');
});

test('LLM extractor refuses to run without an API key', async () => {
  delete process.env.LLM_API_KEY;
  await assert.rejects(() => llmExtractor('anything'), /LLM_API_KEY is not set/);
});

const goodSet: GeneratedTestCase[] = [
  { id: 'TC-1', title: 'Login with valid credentials', category: 'positive', steps: ['Enter valid user', 'Submit'], expectedResult: 'User lands on dashboard' },
  { id: 'TC-2', title: 'Login with wrong password', category: 'negative', steps: ['Enter wrong password', 'Submit'], expectedResult: 'Error shown, access denied' },
  { id: 'TC-3', title: 'Password at max length boundary', category: 'boundary', steps: ['Enter 64-char password', 'Submit'], expectedResult: 'Accepted without truncation' },
  { id: 'TC-4', title: 'SQL injection in username', category: 'security', steps: ["Enter ' OR 1=1 --", 'Submit'], expectedResult: 'Rejected, no session created' },
];

test('review gate passes a balanced generated set', () => {
  const result = reviewGate(goodSet);
  assert.equal(result.passed, true);
  assert.ok(result.score >= 80);
});

test('review gate blocks happy-path-only duplicates', () => {
  const bad: GeneratedTestCase[] = [
    { id: 'TC-1', title: 'Login works', category: 'positive', steps: ['Login'], expectedResult: 'Works fine ok' },
    { id: 'TC-2', title: 'Login works', category: 'positive', steps: ['Login'], expectedResult: 'Works fine ok' },
  ];
  const result = reviewGate(bad);
  assert.equal(result.passed, false);
  assert.ok(result.problems.some((p) => p.includes('duplicate')));
  assert.ok(result.problems.some((p) => p.includes('negative')));
});

test('flaky analyzer ranks flipping tests above stable and broken ones', () => {
  const reports = analyzeFlakiness([
    { title: 'stable test', results: ['passed', 'passed', 'passed', 'passed'] },
    { title: 'flaky test', results: ['passed', 'failed', 'passed', 'failed', 'passed'] },
    { title: 'broken test', results: ['failed', 'failed', 'failed'] },
  ]);
  assert.equal(reports[0].title, 'flaky test');
  assert.equal(reports[0].verdict, 'flaky');
  assert.equal(reports.find((r) => r.title === 'broken test')!.verdict, 'broken');
  assert.equal(reports.find((r) => r.title === 'stable test')!.verdict, 'stable');
});
