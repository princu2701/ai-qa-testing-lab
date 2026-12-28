import { readFileSync } from 'node:fs';
import { evaluate, formatReport } from '../src/eval/scorer.js';
import type { EvalCase } from '../src/eval/types.js';
import { regexExtractor } from '../src/extractors/regexExtractor.js';
import { llmExtractor } from '../src/extractors/llmExtractor.js';

const cases = JSON.parse(
  readFileSync(new URL('../data/invoice-cases.json', import.meta.url), 'utf8'),
) as EvalCase[];

const baseline = await evaluate(regexExtractor, cases);
console.log(formatReport('Regex baseline', baseline));
console.log('');
const llm = await evaluate(llmExtractor, cases);
console.log(formatReport(`LLM (${process.env.LLM_MODEL ?? 'gpt-4o-mini'})`, llm));
console.log('');
console.log(
  llm.exactMatchRate > baseline.exactMatchRate
    ? 'Verdict: LLM beats the baseline — prompt/model is a candidate to ship.'
    : 'Verdict: LLM does NOT beat the baseline — do not ship this prompt/model yet.',
);
