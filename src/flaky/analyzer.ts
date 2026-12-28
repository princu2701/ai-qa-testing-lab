/**
 * Flaky-test analyzer: given pass/fail history per test across runs,
 * rank tests by flakiness so the team fixes the worst offenders first
 * instead of re-running CI and hoping.
 */
export interface TestHistory {
  title: string;
  results: Array<'passed' | 'failed'>; // oldest → newest
}

export interface FlakyReport {
  title: string;
  runs: number;
  failures: number;
  failureRate: number;
  /** Status flips between consecutive runs — the real flakiness signal. */
  flips: number;
  flakyScore: number; // 0-1, higher = flakier
  verdict: 'stable' | 'watch' | 'flaky' | 'broken';
}

export function analyzeFlakiness(histories: TestHistory[]): FlakyReport[] {
  return histories
    .map((h) => {
      const runs = h.results.length;
      const failures = h.results.filter((r) => r === 'failed').length;
      const failureRate = runs === 0 ? 0 : failures / runs;
      let flips = 0;
      for (let i = 1; i < runs; i++) {
        if (h.results[i] !== h.results[i - 1]) flips += 1;
      }
      const flipRate = runs <= 1 ? 0 : flips / (runs - 1);
      // A test that always fails is broken, not flaky; a test that flips is flaky.
      const flakyScore = Number((flipRate * (1 - Math.abs(failureRate - 0.5) * 2) * 0.5 + flipRate * 0.5).toFixed(3));
      const verdict: FlakyReport['verdict'] =
        failureRate === 1 ? 'broken' : flakyScore >= 0.4 ? 'flaky' : flakyScore >= 0.15 ? 'watch' : 'stable';
      return { title: h.title, runs, failures, failureRate, flips, flakyScore, verdict };
    })
    .sort((a, b) => b.flakyScore - a.flakyScore);
}
