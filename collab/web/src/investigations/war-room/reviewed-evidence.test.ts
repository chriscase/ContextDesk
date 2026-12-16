import { afterEach, describe, expect, it, vi } from "vitest";
import sample from "./fixtures/reviewed-evidence.json?raw";
import { fields, prepareReview, type ManualSummary } from "./reviewed-evidence.js";

const shared = JSON.parse(sample);
const draft = Object.fromEntries(fields.map(({ key }) => [key, shared[key]])) as ManualSummary;
const allow = () => false;

afterEach(() => vi.restoreAllMocks());

describe("manual reviewed evidence v1", () => {
  it("serializes the shared GrokPtah sample exactly and rejects unexpected input", () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue(shared.requestId);
    const review = prepareReview({ ...draft, caseRef: "  " + draft.caseRef, question: draft.question + "  " }, allow);
    expect(review).toEqual({ json: sample, bytes: new TextEncoder().encode(sample).byteLength });
    expect(prepareReview({ ...draft, enabled: true } as ManualSummary, allow)).toHaveProperty("error");
    expect(prepareReview(draft, () => true)).toHaveProperty("error");
    expect(prepareReview({ ...draft, observation: "first\nsecond" }, allow)).toHaveProperty("json");
  });

  it.each(fields)("enforces the $key bounds", ({ key, limit }) => {
    expect(prepareReview({ ...draft, [key]: "   " }, allow)).toHaveProperty("error");
    expect(prepareReview({ ...draft, [key]: "Example.".repeat(limit) }, allow)).toHaveProperty("error");
  });

  it.each(["\nA", "Case alias", "-incident", "spaces here", "X:1"])("rejects unsafe aliases %j", (caseRef) => {
    expect(prepareReview({ ...draft, caseRef }, allow)).toHaveProperty("error");
  });

  it.each([
    "ＰＡＳＳＷＯＲＤ = confidential", "／private", "glpat-example", "AIzaExample",
    "password = hidden", "Bearer synthetic", "xai-placeholder", "-----BEGIN PRIVATE KEY-----",
    "foo\u202ebar", "text\ud800", "a\tb", "text\r", "a\u0000b", "internal.local",
    "name@example.org", "/private/example", "C:\\sample.log", "12:34:56 WARN", shared.requestId,
  ])("rejects sensitive or malformed text %j without reflecting it", (observation) => {
    const result = prepareReview({ ...draft, observation }, allow);
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain(observation);
  });

  it("fails closed when no secure request ID is available", () => {
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => { throw new Error(); });
    expect(prepareReview(draft, allow)).toHaveProperty("error");
  });
});
