/**
 * A small, self-contained reading exercise. The chart and search results use
 * these same records. A citation is a line in this array, never a host path.
 */
export const latencySamples = [
  ["14:00", 245], ["14:01", 230], ["14:02", 248], ["14:03", 235],
  ["14:04", 280], ["14:05", 910], ["14:06", 1650], ["14:07", 1860],
  ["14:08", 1730], ["14:09", 1800], ["14:10", 1380], ["14:11", 300],
  ["14:12", 240], ["14:13", 248], ["14:14", 230], ["14:15", 235],
] as const;

export const peakLatency = latencySamples.reduce((best, point) =>
  point[1] > best[1] ? point : best,
);

export const sampleFiles = [
  {
    name: "Incident notes.md",
    lines: [
      "14:05 UTC · Support opens the checkout incident. No failed payments reported.",
      "Checkout latency rose as requests queued for a database connection. The new release reduced the connection pool from 40 to 10.",
      "Rolling back restored the pool to 40. Checkout recovered by 14:12 UTC.",
      "Follow-up · Add a load test for the database pool before the next release.",
    ],
  },
  {
    name: "releases.log",
    lines: [
      "13:56 UTC · Catalog deployment v3.8 complete.",
      "14:04 UTC · Checkout deployment v2.7 complete. Database pool changed from 40 to 10.",
      "14:06 UTC · Checkout alert. Waiting requests crossed the pool threshold.",
      "14:10 UTC · Checkout rollback to v2.6 complete. Pool restored to 40.",
    ],
  },
  {
    name: "checkout-metrics.log",
    lines: [
      `Checkout p95 latency peaked at ${peakLatency[1]} ms at ${peakLatency[0]} UTC.`,
      ...latencySamples.map(([time, ms]) =>
        `${time} UTC · Checkout p95 latency ${ms} ms`,
      ),
    ],
  },
];

const aliases: Record<string, string> = {
  slow: "latency", slower: "latency", slowness: "latency", spike: "latency",
  change: "changed", changes: "changed", deploy: "deployment", deployed: "deployment",
  db: "database", connections: "connection", errors: "failed", failures: "failed",
  recover: "recovered", recovery: "recovered", fix: "recovered", fixed: "recovered",
  rollback: "recovered", restored: "recovered", peak: "peaked",
};

function terms(text: string): Set<string> {
  const words = text.toLowerCase().match(/\d{2}:\d{2}|[a-z0-9]+/g) ?? [];
  return new Set(words
    .filter((word) => !/^(a|an|the|is|are|to|was|were|why|what|when|how|did|do|i|of|in|at|for|with|and|it)$/.test(word))
    .map((word) => Object.hasOwn(aliases, word) ? aliases[word]! : word));
}

export type SampleMatch = {
  file: typeof sampleFiles[number];
  line: number;
};

/** Return the strongest matching passage per file. No generated answer. */
export function searchSample(question: string): SampleMatch[] {
  const query = terms(question);
  return sampleFiles.flatMap((file) => {
    const matches = file.lines.map((text, line) => {
      const words = terms(text);
      const score = [...query].filter((term) => words.has(term)).length;
      return { file, line, score };
    });
    const first = matches.sort((a, b) => b.score - a.score)[0];
    return first?.score ? [first] : [];
  }).sort((a, b) => b.score - a.score);
}
