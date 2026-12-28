/**
 * Human-review gate for AI-generated test cases.
 *
 * AI can draft test cases fast; shipping them unreviewed is how suites
 * fill up with duplicates and happy-path-only coverage. A generated set
 * must pass this gate — schema valid, category coverage present, no
 * duplicates, every case has an expected result — before a human
 * approves it into the suite.
 */
export type TestCategory = 'positive' | 'negative' | 'boundary' | 'security' | 'usability';

export interface GeneratedTestCase {
  id: string;
  title: string;
  category: TestCategory;
  steps: string[];
  expectedResult: string;
}

export interface GateResult {
  passed: boolean;
  score: number; // 0-100
  problems: string[];
  coverage: Record<TestCategory, number>;
}

const CATEGORIES: TestCategory[] = ['positive', 'negative', 'boundary', 'security', 'usability'];
const REQUIRED: TestCategory[] = ['positive', 'negative', 'boundary'];

export function reviewGate(cases: GeneratedTestCase[]): GateResult {
  const problems: string[] = [];
  const coverage = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<TestCategory, number>;

  if (cases.length === 0) problems.push('No test cases generated.');

  const seenTitles = new Set<string>();
  for (const tc of cases) {
    if (!tc.id || !tc.title) problems.push(`Case missing id/title: ${JSON.stringify(tc)}`);
    if (!CATEGORIES.includes(tc.category)) problems.push(`${tc.id}: unknown category "${tc.category}"`);
    else coverage[tc.category] += 1;
    if (!tc.steps || tc.steps.length === 0) problems.push(`${tc.id}: no steps.`);
    if (!tc.expectedResult || tc.expectedResult.trim().length < 10) {
      problems.push(`${tc.id}: expected result missing or too vague to verify.`);
    }
    const key = tc.title.trim().toLowerCase();
    if (seenTitles.has(key)) problems.push(`${tc.id}: duplicate title "${tc.title}".`);
    seenTitles.add(key);
  }

  for (const required of REQUIRED) {
    if (coverage[required] === 0) problems.push(`No ${required} cases — coverage gap.`);
  }

  const coveredRequired = REQUIRED.filter((c) => coverage[c] > 0).length;
  const coverageScore = (coveredRequired / REQUIRED.length) * 60;
  const qualityScore = cases.length === 0 ? 0 : Math.max(0, 40 - problems.length * 10);
  const score = Math.round(coverageScore + qualityScore);

  return { passed: problems.length === 0 && score >= 80, score, problems, coverage };
}
