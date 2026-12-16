import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ComparisonBar, EventPair, residentComparison } from "./EventComparison";
import type { ExplorerEventDto } from "../../lib/engine/investigationReports";

const event = (seq: number, source: string, ts: number): ExplorerEventDto => ({
  seq,
  source,
  ts,
  level: "error",
  service: null,
  host: null,
  message: "redacted preview",
  traceId: "8fa21d",
  timeQuality: "wall",
  templateId: 1,
});
const lanes = [{ id: "left" }, { id: "right" }];
const a = event(41, "gateway.jsonl", 1700000002.481);
const b = event(47, "payments.log", 1700000002.104);
afterEach(cleanup);

describe("resident comparison", () => {
  it("retains ties but counts overlapping records once and excludes hidden pages", () => {
    const c = event(50, "payments.log", a.ts);
    const view = residentComparison(
      lanes,
      { left: [a], right: [b, c, { ...a }], hidden: [event(77, "private", b.ts)] },
      "wall",
    );
    expect(view.events).toEqual([b, a, c]);
    expect(view.sources).toBe(2);
    expect(view.laneFor.get(a.seq)).toBe("left");
    expect(view.errors).toHaveLength(3);
    render(
      <EventPair
        view={view}
        active={a}
        selected={new Set([41, 50])}
        onInspect={vi.fn()}
        onPair={vi.fn()}
      />,
    );
    expect(screen.getByText("Same timestamp")).toBeTruthy();
  });

  it.each(["mixed", "order_only", "legacy_unknown", "invalid"] as const)(
    "uses only sequence with %s time",
    (kind) => {
      const other: ExplorerEventDto = { ...b };
      if (kind === "legacy_unknown") other.timestampProvenance = kind;
      else if (kind === "invalid") other.ts = NaN;
      else other.timeQuality = kind;
      const view = residentComparison(
        lanes,
        { left: [a], right: [other] },
        kind === "mixed" ? "mixed" : "wall",
      );
      expect(view.events.map((e) => e.seq)).toEqual([41, 47]);
      render(
        <EventPair
          view={view}
          active={a}
          selected={new Set([41, 47])}
          onInspect={vi.fn()}
          onPair={vi.fn()}
        />,
      );
      expect(screen.getByText("Sequence order only")).toBeTruthy();
      expect(screen.queryByText(/ms apart|same timestamp/i)).toBeNull();
    },
  );

  it("offers the nearest identical trace ID across sources, without matching messages, substrings or the same source", () => {
    const hidden = event(48, "hidden.log", a.ts);
    const other = { ...b, traceId: a.traceId + "0", message: "8fa21d" };
    const sameSource = { ...b, seq: 53, source: a.source };
    const pages = { left: [a, sameSource], right: [other], hidden: [hidden] };
    const onPair = vi.fn();
    const props = { active: a, selected: new Set([a.seq]), onInspect: vi.fn(), onPair };
    const { rerender } = render(
      <EventPair {...props} view={residentComparison(lanes, pages, "wall")} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    const next = { ...pages, right: [b, { ...b, seq: 55, ts: b.ts + 4 }] };
    rerender(<EventPair {...props} view={residentComparison(lanes, next, "wall")} />);
    fireEvent.click(screen.getByRole("button", { name: "Compare with #47" }));
    expect(onPair).toHaveBeenCalledWith(a, b);
  });

  it("navigates the loaded severity levels in display order and wraps", () => {
    const next = vi.fn();
    const view = residentComparison(
      lanes,
      {
        left: [
          { ...a, level: "crit" },
          { ...a, seq: 99, level: "info" },
        ],
        right: [{ ...b, level: "fatal" }],
      },
      "wall",
    );
    render(
      <ComparisonBar
        view={view}
        merged
        multiple
        active={a}
        onJump={next}
        onMode={vi.fn()}
        onCompose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Next loaded error" }));
    expect(next.mock.calls[0][0].seq).toBe(b.seq);
    expect(screen.getByText("2 errors")).toBeTruthy();
  });
});
