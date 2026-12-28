import type { EvalCase, EvalReport, Extractor, FieldScore, InvoiceFields } from './types';

const FIELDS: Array<keyof InvoiceFields> = [
  'invoiceNumber',
  'invoiceDate',
  'vendorName',
  'totalAmount',
  'taxAmount',
  'currency',
];

function normalizeString(value: string | null): string | null {
  if (value === null) return null;
  return value.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,]$/, '');
}

function fieldMatches(
  field: keyof InvoiceFields,
  expected: InvoiceFields[keyof InvoiceFields],
  actual: InvoiceFields[keyof InvoiceFields],
): boolean {
  if (expected === null || actual === null) return expected === actual;
  if (typeof expected === 'number' && typeof actual === 'number') {
    // Money tolerance: 1 paisa/cent rounding differences are not failures.
    return Math.abs(expected - actual) <= 0.01;
  }
  return normalizeString(String(expected)) === normalizeString(String(actual));
}

/**
 * Scores any extractor (LLM, OCR pipeline, regex baseline) against the
 * labelled dataset. This is the harness you run before shipping a prompt
 * or model change — accuracy per field, not vibes.
 */
export async function evaluate(extractor: Extractor, cases: EvalCase[]): Promise<EvalReport> {
  const perField = new Map<keyof InvoiceFields, { correct: number; total: number }>(
    FIELDS.map((f) => [f, { correct: 0, total: 0 }]),
  );
  const failures: EvalReport['failures'] = [];
  let exactMatchCases = 0;

  for (const testCase of cases) {
    const actual = await extractor(testCase.input);
    let caseExact = true;
    for (const field of FIELDS) {
      const stats = perField.get(field)!;
      stats.total += 1;
      if (fieldMatches(field, testCase.expected[field], actual[field])) {
        stats.correct += 1;
      } else {
        caseExact = false;
        failures.push({
          caseId: testCase.id,
          field,
          expected: testCase.expected[field],
          actual: actual[field],
        });
      }
    }
    if (caseExact) exactMatchCases += 1;
  }

  const fieldScores: FieldScore[] = FIELDS.map((field) => {
    const { correct, total } = perField.get(field)!;
    return { field, correct, total, accuracy: total === 0 ? 0 : correct / total };
  });

  return {
    cases: cases.length,
    exactMatchCases,
    exactMatchRate: cases.length === 0 ? 0 : exactMatchCases / cases.length,
    fieldScores,
    failures,
  };
}

export function formatReport(name: string, report: EvalReport): string {
  const lines = [
    `## ${name}`,
    `Cases: ${report.cases} | Exact match: ${report.exactMatchCases}/${report.cases} (${(report.exactMatchRate * 100).toFixed(1)}%)`,
    '',
    '| Field | Correct | Accuracy |',
    '|---|---|---|',
    ...report.fieldScores.map(
      (s) => `| ${s.field} | ${s.correct}/${s.total} | ${(s.accuracy * 100).toFixed(1)}% |`,
    ),
  ];
  if (report.failures.length > 0) {
    lines.push('', 'Failures:');
    for (const f of report.failures) {
      lines.push(`- ${f.caseId} ${f.field}: expected ${JSON.stringify(f.expected)}, got ${JSON.stringify(f.actual)}`);
    }
  }
  return lines.join('\n');
}
