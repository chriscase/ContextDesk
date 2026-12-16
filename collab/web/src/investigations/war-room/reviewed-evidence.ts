// Only these manually entered fields can cross the boundary. This module
// deliberately has no access to a case projection, session or transport.
export const fields = [
  { key: "caseRef", label: "Case alias", limit: 64 },
  { key: "question", label: "Question", limit: 500 },
  { key: "observation", label: "Observation", limit: 1200 },
  { key: "uncertainty", label: "Uncertainty", limit: 400 },
  { key: "expectedCheck", label: "Expected check", limit: 500 },
] as const;

type FieldKey = typeof fields[number]["key"];
export type ManualSummary = Record<FieldKey, string>;
export type Review = { json: string; bytes: number };
export const blank: ManualSummary = {
  caseRef: "", question: "", observation: "", uncertainty: "", expectedCheck: "",
};

// Keep aligned with GrokPtah's agent proposal checks. These patterns catch
// common mistakes only. Human review is required for every download.
const possibleSecret = /-----BEGIN [^-]*PRIVATE KEY-----|\bbearer\s+\S+|\b(?:authorization|password|passwd|cookie|api[_ -]?key|[\w-]*token|[\w-]*secret[\w-]*)\s*["']?\s*[:=]|(?:^|[^a-z0-9])(?:sk-|xai-|github_pat_|gh[pousr]_|AKIA|xox[baprs]-|glpat-|AIza)\S+|[a-z]+:\/\/[^\s/]*@|[a-z0-9_+/=-]{48,}/i;
const control = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const likelyRawData = /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b|\b(?:\d{1,3}\.){3}\d{1,3}\b|\S+@\S+|[\\/]|\b\d{2}:\d{2}:\d{2}\b|\b\w+\.(?:log|internal|local|corp)\b/i;

export function prepareReview(
  input: ManualSummary,
  containsCaseText: (text: string) => boolean,
): Review | { error: string } {
  if (Object.keys(input).length !== fields.length) return { error: "Unexpected fields. Start again." };
  const clean = { ...blank };
  for (const { key, label, limit } of fields) {
    const raw = input[key];
    if (typeof raw !== "string" || !raw.trim() || raw.trim().length > limit) {
      return { error: `${label} requires 1–${limit} characters.` };
    }
    if (control.test(key === "caseRef" ? raw : raw.replaceAll("\n", ""))) {
      return { error: `Remove control or invisible formatting characters from ${label.toLowerCase()}.` };
    }
    const value = raw.trim();
    if (key === "caseRef" && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(value)) {
      return { error: "Start the alias with a letter or digit. Only letters, digits, dots, underscores and hyphens are allowed." };
    }
    const normalized = value.normalize("NFKC");
    if (possibleSecret.test(normalized)) return { error: "Remove possible credentials before review." };
    if (likelyRawData.test(normalized) || containsCaseText(value)) {
      return { error: "Remove case identifiers, copied content, addresses, paths and raw log details." };
    }
    clean[key] = value;
  }
  let requestId: string;
  try {
    requestId = crypto.randomUUID();
    if (!uuid.test(requestId)) throw new Error();
  } catch {
    return { error: "A secure request ID is unavailable. Use a secure browser connection." };
  }
  const json = JSON.stringify({ format: "reviewed-evidence", version: 1, enabled: false, requestId, ...clean }, null, 2) + "\n";
  const bytes = new TextEncoder().encode(json).byteLength;
  if (bytes > 16 * 1024) return { error: "Shorten this summary to fit 16 KiB." };
  return { json, bytes };
}
