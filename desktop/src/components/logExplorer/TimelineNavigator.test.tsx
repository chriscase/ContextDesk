import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as host from "../../lib/host";
import { TimelineNavigator } from "./TimelineNavigator";

vi.mock("../../lib/host", () => ({
  hostLogSharedTimelineSummary: vi.fn(),
  hostLogQueryEvents: vi.fn(),
  hostLoadLogOperationalMetricsAttachment: vi.fn(),
  hostSaveLogOperationalMetricsAttachment: vi.fn(),
  hostRemoveLogOperationalMetricsAttachment: vi.fn(),
}));

const summary: host.SharedTimelineSummaryDto = {
  timeQuality: "wall",
  spanFrom: 1_700_000_000,
  spanTo: 1_700_000_040,
  bucketWidth: 10,
  bucketCount: 4,
  totalMatched: 42,
  buckets: [
    { index: 0, start: 1_700_000_000, end: 1_700_000_010 },
    { index: 1, start: 1_700_000_010, end: 1_700_000_020 },
    { index: 2, start: 1_700_000_020, end: 1_700_000_030 },
    { index: 3, start: 1_700_000_030, end: 1_700_000_040 },
  ],
  counts: [30, 0, 0, 12],
  severitySeries: [
    { severity: "error", counts: [1, 0, 0, 12] },
    { severity: "warn", counts: [0, 0, 0, 0] },
    { severity: "info", counts: [29, 0, 0, 0] },
    { severity: "debug", counts: [0, 0, 0, 0] },
    { severity: "other", counts: [0, 0, 0, 0] },
  ],
  lanes: [],
};

const target: host.ExplorerEventDto = {
  seq: 77,
  ts: 1_700_000_031,
  timeQuality: "wall",
  level: "error",
  service: null,
  host: null,
  templateId: 1,
  traceId: null,
  message: "target event",
  source: "api.log",
};

const sessionMetrics = {
  schemaVersion: 1,
  id: "performance-run",
  name: "Performance run",
  series: [
    {
      id: "cpu-percent",
      name: "CPU",
      unit: "%",
      timeQuality: "wall",
      provenance: { source: "synthetic test" },
      points: [
        { timestamp: 1_700_000_000, value: 20 },
        { timestamp: 1_700_000_040, value: 95 },
      ],
    },
    {
      id: "heap-bytes",
      name: "Heap",
      unit: "bytes",
      timeQuality: "wall",
      provenance: { source: "synthetic test" },
      points: [
        { timestamp: 1_700_000_000, value: 400_000_000 },
        { timestamp: 1_700_000_040, value: 800_000_000 },
      ],
    },
    {
      id: "clients",
      name: "Concurrent clients",
      unit: "clients",
      timeQuality: "wall",
      provenance: { source: "synthetic test" },
      points: [
        { timestamp: 1_700_000_000, value: 10 },
        { timestamp: 1_700_000_040, value: 120 },
      ],
    },
  ],
};

function metricFile(value: unknown, name = "metrics.json") {
  const json = JSON.stringify(value);
  const file = new File([json], name, { type: "application/json" });
  Object.defineProperty(file, "text", {
    configurable: true,
    value: async () => json,
  });
  return file;
}

function metricAttachment(
  value: unknown = sessionMetrics,
  displayName = "metrics.json",
): host.OperationalMetricsAttachmentDto {
  const documentText = JSON.stringify(value);
  return {
    metadata: {
      schemaVersion: 1,
      attachmentId: "019fb100-0000-7000-8000-000000000001",
      corpusId: "c1",
      contentSha256: "a".repeat(64),
      contentBytes: documentText.length,
      metricSchemaVersion: 1,
      displayName,
      validatedAtUnixSecs: 1_700_000_100,
      source: { kind: "manual_load" },
      timeQualityDeclarations: ["wall"],
    },
    documentText,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function moveTimelineTo(index: number, commit = false) {
  const scrubber = screen.getByLabelText("Timeline position");
  fireEvent.change(scrubber, { target: { value: String(index) } });
  if (commit) {
    fireEvent.pointerUp(scrubber, { target: { value: String(index) } });
  }
  return scrubber;
}

describe("TimelineNavigator", () => {
  it("waits for first evidence rows before requesting the timeline", async () => {
    const { rerender } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        ready={false}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    expect(screen.getByText("Waiting for first evidence rows…")).toBeTruthy();
    expect(host.hostLogSharedTimelineSummary).not.toHaveBeenCalled();

    rerender(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        ready
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(1),
    );
  });

  it("keeps the timeline on a full lane-strip row when adjacent disclosures can fit", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    const navigator = await screen.findByTestId("timeline-navigator");
    const style = getComputedStyle(navigator);
    expect(style.flexBasis).toBe("100%");
    expect(style.flexShrink).toBe("0");
    expect(style.maxWidth).toBe("100%");
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue(summary);
    vi.mocked(host.hostLogQueryEvents).mockResolvedValue({
      events: [target],
      nextCursor: null,
      totalMatched: 1,
      timeQuality: "wall",
    });
    vi.mocked(
      host.hostLoadLogOperationalMetricsAttachment,
    ).mockRejectedValue({ code: "missing" });
    vi.mocked(host.hostSaveLogOperationalMetricsAttachment).mockImplementation(
      async (_corpusId, documentText, displayLabel) =>
        metricAttachment(JSON.parse(documentText), displayLabel),
    );
    vi.mocked(host.hostRemoveLogOperationalMetricsAttachment).mockResolvedValue(
      undefined,
    );
  });

  const orderOnly = { count: 3, firstSeq: 17123, lastSeq: 18141 };
  const mixed: host.SharedTimelineSummaryDto = {
    ...summary,
    timeQuality: "mixed",
    totalMatched: 45,
    orderOnly,
  };
  const byOrder: host.SharedTimelineSummaryDto = {
    ...summary,
    timeQuality: "order_only",
    orderOnly: { count: 42, firstSeq: 1, lastSeq: 42 },
  };
  const noClockRow: host.ExplorerEventDto = {
    ...target,
    seq: 17123,
    timeQuality: "order_only",
  };

  function showTimeline(
    result: host.SharedTimelineSummaryDto,
    props: Partial<React.ComponentProps<typeof TimelineNavigator>> = {},
  ) {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue(result);
    return render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ wallTimeOnly: false }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
        {...props}
      />,
    );
  }

  it("keeps 3 untimed matches separate from 471 errors in 96 slots through a seek", async () => {
    const spanFrom = 1_735_986_749;
    const counts = Array<number>(96).fill(0);
    for (let i = 0; i < 471; i++) counts[Math.floor((i * 10) / 49)]++;
    vi.mocked(host.hostLogQueryEvents).mockResolvedValue({
      events: [{ ...target, ts: spanFrom }],
      totalMatched: counts[0],
      nextCursor: null,
      timeQuality: "wall",
    });
    showTimeline({
      ...mixed,
      totalMatched: 474,
      spanFrom,
      spanTo: spanFrom + 4701,
      bucketWidth: 49,
      bucketCount: 96,
      buckets: counts.map((_, index) => ({
        index,
        start: spanFrom + index * 49,
        end: spanFrom + Math.min(4701, (index + 1) * 49),
      })),
      counts,
      severitySeries: summary.severitySeries.map(({ severity }) => ({
        severity,
        counts: severity === "error" ? counts : Array<number>(96).fill(0),
      })),
    });
    const note = await screen.findByTestId("timeline-no-clock-time");
    expect(note.getAttribute("role")).toBe("note");
    expect(note.textContent).toBe(
      "3 matching events have no clock time and are not on this chart (seq 17123–18141).",
    );
    expect(
      screen.getByText(
        "474 matching events · 471 on the timeline in 96 fixed slots",
      ),
    ).toBeTruthy();
    const slots = screen.getAllByTestId(/^timeline-bucket-\d+$/);
    expect(slots).toHaveLength(96);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(471);
    moveTimelineTo(0, true);
    expect(screen.getByText(/Seeking /)).toBeTruthy();
    expect(screen.getByTestId("timeline-no-clock-time")).toBe(note);
    await screen.findByText(/Moved to seq 77/);
    expect(screen.getByTestId("timeline-no-clock-time")).toBe(note);
  });

  it("leaves wall status and UTC labels unchanged without a note", async () => {
    showTimeline(summary);
    await screen.findByText("42 matching events summarized in 4 fixed slots");
    expect(screen.queryByTestId("timeline-no-clock-time")).toBeNull();
    expect(
      screen.getByLabelText("Timeline position").getAttribute("title"),
    ).toContain("2023-");
  });

  it("shows no note for an empty result", async () => {
    showTimeline({
      ...summary,
      timeQuality: "order_only",
      totalMatched: 0,
      bucketCount: 0,
      spanFrom: null,
      spanTo: null,
      counts: [],
      buckets: [],
      severitySeries: [],
    });
    await screen.findByText("No events match the current filters");
    expect(screen.queryByTestId("timeline-no-clock-time")).toBeNull();
  });

  it("keeps all order-only matches on the chart without subtracting them", async () => {
    showTimeline(byOrder);
    await screen.findByText("42 matching events summarized in 4 fixed slots");
    expect(screen.getByTestId("timeline-no-clock-time").textContent).toBe(
      "None of the 42 matching events have a clock time. This chart shows event order.",
    );
    expect(screen.queryByText(/on the timeline/)).toBeNull();
  });

  it("uses singular copy and one plain sequence number for a single off-chart match", async () => {
    showTimeline({
      ...mixed,
      totalMatched: 43,
      orderOnly: { count: 1, firstSeq: 17123, lastSeq: 17123 },
    });
    expect(
      (await screen.findByTestId("timeline-no-clock-time")).textContent,
    ).toBe(
      "1 matching event has no clock time and is not on this chart (seq 17123).",
    );
  });

  it("uses singular copy for one order-only match", async () => {
    showTimeline({
      ...byOrder,
      totalMatched: 1,
      counts: [1, 0, 0, 0],
      orderOnly: { count: 1, firstSeq: 1, lastSeq: 1 },
    });
    expect(
      (await screen.findByTestId("timeline-no-clock-time")).textContent,
    ).toBe(
      "The 1 matching event has no clock time. This chart shows event order.",
    );
  });

  it("withholds the chart and explains legacy mixed summaries without orderOnly", async () => {
    showTimeline(
      { ...summary, timeQuality: "mixed" },
      { residentEvents: [noClockRow], viewportEvent: noClockRow },
    );
    const note = await screen.findByTestId("timeline-no-clock-time");
    expect(note.textContent).toContain("their count is unavailable");
    expect(note.textContent).toContain("Use the event list");
    expect(screen.queryByLabelText("Timeline position")).toBeNull();
    expect(screen.queryByTestId("timeline-navigator-bars")).toBeNull();
    expect(screen.queryByTestId("timeline-resident-range")).toBeNull();
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
    expect(screen.queryByText(/fixed slots/)).toBeNull();
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
  });

  it.each(["Enter", " ", "F10", "ContextMenu"])(
    "requires a new preview before %j after scrolling to an untimed row",
    async (key) => {
      const props = {
        corpusId: "c1",
        filter: { wallTimeOnly: false },
        residentEvents: [],
        onSeekSeq: vi.fn(),
      };
      const { rerender } = showTimeline(mixed, {
        ...props,
        viewportEvent: target,
      });
      const slider = await screen.findByLabelText("Timeline position");
      expect((slider as HTMLInputElement).value).toBe("3");
      rerender(<TimelineNavigator {...props} viewportEvent={noClockRow} />);
      fireEvent.focus(slider);
      fireEvent.keyDown(slider, { key, shiftKey: key === "F10" });
      expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
      expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
      expect(screen.getByTestId("timeline-current-summary").textContent).toBe(
        "Top visible row has no clock time",
      );

      moveTimelineTo(0);
      fireEvent.keyDown(slider, { key, shiftKey: key === "F10" });
      if (key === "F10" || key === "ContextMenu") {
        expect(
          screen.getByTestId("timeline-bucket-detail").textContent,
        ).toContain("30 events");
        expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
      } else {
        await screen.findByText(/Moved to seq 77/);
        expect(host.hostLogQueryEvents).toHaveBeenCalledWith(
          "c1",
          expect.objectContaining({
            timeFrom: summary.spanFrom,
            wallTimeOnly: true,
          }),
        );
      }
    },
  );

  it("explains an empty order-only lane only on the clock axis", async () => {
    showTimeline(
      {
        ...mixed,
        lanes: [
          {
            laneIndex: 0,
            sourceCount: 1,
            timeQuality: "wall",
            totalMatched: 42,
            counts: summary.counts,
          },
          {
            laneIndex: 1,
            sourceCount: 1,
            timeQuality: "order_only",
            totalMatched: 3,
            counts: [0, 0, 0, 0],
            orderOnly,
          },
        ],
      },
      {
        lanes: [
          { id: "a", label: "Clock", sources: ["clock.log"] },
          { id: "b", label: "File", sources: ["file.log"] },
        ],
      },
    );
    const coverage = await screen.findByTestId("timeline-lane-coverage");
    const clock = coverage.querySelector('[data-timeline-lane-id="a"]')!;
    const file = coverage.querySelector('[data-timeline-lane-id="b"]')!;
    expect(clock.textContent).toContain("wall clock");
    expect(clock.textContent).not.toContain("with no clock time");
    expect(file.textContent).toContain(
      "order only (not calendar time) · 3 with no clock time",
    );
    expect(file.querySelectorAll('i[data-count="0"]')).toHaveLength(4);
    expect(
      file.querySelectorAll(".log-explorer__navigator-lane-slot--filled"),
    ).toHaveLength(0);
  });

  it("does not mark event-order lane counts as missing from their own slots", async () => {
    const lane = {
      sourceCount: 1,
      timeQuality: "order_only" as const,
      totalMatched: 21,
      counts: [15, 0, 0, 6],
      orderOnly: { count: 21, firstSeq: 1, lastSeq: 41 },
    };
    showTimeline(
      {
        ...byOrder,
        lanes: [
          { ...lane, laneIndex: 0 },
          {
            ...lane,
            laneIndex: 1,
            orderOnly: { count: 21, firstSeq: 2, lastSeq: 42 },
          },
        ],
      },
      {
        lanes: [
          { id: "a", label: "First", sources: ["first.log"] },
          { id: "b", label: "Second", sources: ["second.log"] },
        ],
      },
    );
    const coverage = await screen.findByTestId("timeline-lane-coverage");
    expect(
      coverage.querySelectorAll(".log-explorer__navigator-lane-slot--filled"),
    ).toHaveLength(4);
    expect(coverage.textContent).not.toContain("with no clock time");
  });

  it("labels mixed clock slots as UTC even for early dates", async () => {
    showTimeline({
      ...mixed,
      spanFrom: 0,
      spanTo: 40,
      buckets: summary.buckets.map(({ index }) => ({
        index,
        start: index * 10,
        end: index * 10 + 10,
      })),
    });
    const slider = await screen.findByLabelText("Timeline position");
    fireEvent.focus(slider);
    expect(slider.getAttribute("aria-valuetext")).toMatch(
      /^00:00:00Z .*wall clock$/,
    );
    expect(slider.title).toContain("1970-");
    for (const label of [
      slider.title,
      slider.getAttribute("aria-valuetext"),
      screen.getByTestId("timeline-current-summary").textContent,
      screen.getByTestId("timeline-bucket-detail").textContent,
      document.querySelector(".timeline-navigator__axis")!.textContent,
    ]) {
      expect(label).toContain("Z");
      expect(label).not.toMatch(/mixed time\/order|~|order/i);
    }
  });

  it("hides the clock cursor on each untimed row and restores it on hover and wall rows", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue(mixed);
    const view = (viewportEvent: host.ExplorerEventDto) => (
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        viewportEvent={viewportEvent}
        onSeekSeq={vi.fn()}
      />
    );
    const { rerender } = render(view({ ...target, ts: 1_700_000_005 }));
    const bars = await screen.findByTestId("timeline-navigator-bars");
    const marker = () =>
      bars.querySelector<HTMLElement>(".timeline-navigator__preview-marker");
    const expectHidden = () => {
      expect(marker()).toBeNull();
      expect(
        screen
          .getByLabelText("Timeline position")
          .getAttribute("aria-valuetext"),
      ).toBe("Top visible row has no clock time");
      expect(
        bars.querySelector(".log-explorer__navigator-bucket--active"),
      ).toBeNull();
      expect(screen.getByTestId("timeline-current-summary").textContent).toBe(
        "Top visible row has no clock time",
      );
    };
    await waitFor(() => expect(marker()?.style.left).toBe("12.5%"));
    rerender(view(noClockRow));
    expectHidden();
    vi.spyOn(bars, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 100, 100),
    );
    fireEvent.pointerMove(bars, { clientX: 75, pointerId: 1 });
    expect(marker()?.style.left).toBe("75%");
    rerender(view({ ...noClockRow, seq: 18141 }));
    expectHidden();
    rerender(view({ ...target, ts: 1_700_000_035 }));
    expect(marker()?.style.left).toBe("87.5%");
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(1);
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
  });

  it("ignores an in-range order-only timestamp for clock residency", async () => {
    showTimeline(mixed, { residentEvents: [noClockRow] });
    const slot = await screen.findByTestId("timeline-bucket-3");
    expect(slot.className).not.toContain("--resident");
    expect(screen.queryByTestId("timeline-resident-range")).toBeNull();
  });

  it("restricts mixed slot seeks to wall time even in All evidence", async () => {
    showTimeline(mixed, { viewportEvent: noClockRow });
    await screen.findByTestId("timeline-bucket-3");
    const slider = screen.getByLabelText("Timeline position");
    fireEvent.keyDown(slider, { key: "End" });
    moveTimelineTo(3);
    expect(
      document.querySelector(".timeline-navigator__preview-marker"),
    ).toBeTruthy();
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
    fireEvent.keyUp(slider, { key: "End" });
    await screen.findByText(/Moved to seq 77/);
    expect(host.hostLogQueryEvents).toHaveBeenCalledWith(
      "c1",
      expect.objectContaining({
        wallTimeOnly: true,
        timeFrom: 1_700_000_030,
        timeTo: 1_700_000_040,
      }),
    );
    expect(
      document.querySelector(".timeline-navigator__preview-marker"),
    ).toBeTruthy();
  });

  it("retains order-only residency, cursor and seeks on an event-order axis", async () => {
    vi.mocked(host.hostLogQueryEvents).mockResolvedValue({
      events: [noClockRow],
      totalMatched: 1,
      nextCursor: null,
      timeQuality: "order_only",
    });
    showTimeline(byOrder, {
      residentEvents: [noClockRow],
      viewportEvent: noClockRow,
    });
    const slot = await screen.findByTestId("timeline-bucket-3");
    expect(slot.className).toContain("--resident");
    expect(slot.className).toContain("--active");
    moveTimelineTo(3, true);
    await screen.findByText(/Moved to seq 17123/);
    expect(
      vi.mocked(host.hostLogQueryEvents).mock.calls[0][1]?.wallTimeOnly,
    ).not.toBe(true);
  });

  it("is visible by default, collapses accessibly, and does no work while closed", async () => {
    const { rerender } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["error"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledWith(
        "c1",
        { levels: ["error"] },
        [],
        96,
      ),
    );
    await waitFor(() =>
      expect(screen.getAllByTestId(/^timeline-bucket-/)).toHaveLength(4),
    );
    expect(screen.getByText(/42 matching events summarized/)).toBeTruthy();
    const toggle = screen.getByTestId("timeline-navigator-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.getAttribute("aria-label")).toBe("Collapse timeline");

    fireEvent.click(toggle);
    const collapsedToggle = screen.getByTestId("timeline-navigator-toggle");
    expect(collapsedToggle.getAttribute("aria-expanded")).toBe("false");
    expect(collapsedToggle.getAttribute("aria-label")).toBe("Expand timeline");
    expect(screen.getByText("Collapsed · no timeline work")).toBeTruthy();
    const callsWhileOpen = vi.mocked(host.hostLogSharedTimelineSummary).mock
      .calls.length;
    rerender(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["warning"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(
      callsWhileOpen,
    );

    collapsedToggle.focus();
    fireEvent.click(collapsedToggle);
    const reopenedToggle = screen.getByTestId("timeline-navigator-toggle");
    expect(reopenedToggle.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(reopenedToggle));
    await waitFor(() =>
      expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(
        callsWhileOpen + 1,
      ),
    );
  });

  it("closes on Escape and restores focus to the disclosure", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    const scrubber = await screen.findByLabelText("Timeline position");
    fireEvent.focus(scrubber);
    expect(screen.getByTestId("timeline-bucket-detail")).toBeTruthy();
    fireEvent.keyDown(scrubber, { key: "Escape" });
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");
    fireEvent.keyDown(scrubber, { key: "Escape" });
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("false");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByTestId("timeline-navigator-toggle"),
      ),
    );
  });

  it("does not duplicate the global summary query for one visible lane", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ sources: ["api.log"] }}
        residentEvents={[]}
        lanes={[{ id: "lane-1", label: "API", sources: ["api.log"] }]}
        onSeekSeq={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(1),
    );
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledWith(
      "c1",
      { sources: ["api.log"] },
      [],
      96,
    );
    expect(screen.queryByTestId("timeline-lane-coverage")).toBeNull();
  });

  it("does not broaden an empty visible-lane source intersection", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ sources: [] }}
        emptySourceScope
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    expect(
      screen.getByText("No events match the visible lane sources"),
    ).toBeTruthy();
    expect(host.hostLogSharedTimelineSummary).not.toHaveBeenCalled();
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
  });

  it("seeks one bounded bucket page then delegates stable neighborhood loading", async () => {
    const onSeekSeq = vi.fn(async () => {});
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ sources: ["api.log"] }}
        residentEvents={[target]}
        onSeekSeq={onSeekSeq}
      />,
    );
    await screen.findByTestId("timeline-bucket-3");
    moveTimelineTo(3, true);

    await waitFor(() =>
      expect(host.hostLogQueryEvents).toHaveBeenCalledWith(
        "c1",
        expect.objectContaining({
          sources: ["api.log"],
          timeFrom: 1_700_000_030,
          timeTo: 1_700_000_040,
          limit: 1,
        }),
      ),
    );
    await waitFor(() => expect(onSeekSeq).toHaveBeenCalledWith(77, target));
    expect(await screen.findByText(/Moved to seq 77/)).toBeTruthy();
    expect(screen.getByTestId("timeline-bucket-3").className).toContain(
      "resident",
    );
  });

  it("previews range dragging without querying until the position is committed", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    const range = await screen.findByLabelText("Timeline position");
    fireEvent.change(range, { target: { value: "3" } });
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
    expect(screen.getByTestId("timeline-bucket-detail").textContent).toContain(
      "12 events",
    );
    fireEvent.pointerUp(range, { target: { value: "3" } });
    await waitFor(() =>
      expect(host.hostLogQueryEvents).toHaveBeenCalledTimes(1),
    );
  });

  it("materializes zero buckets and exposes stacked canonical levels", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      counts: [30, 0, 0, 0],
      severitySeries: [
        { severity: "error", counts: [4, 0, 0, 0] },
        { severity: "warn", counts: [3, 0, 0, 0] },
        { severity: "info", counts: [12, 0, 0, 0] },
        { severity: "debug", counts: [6, 0, 0, 0] },
        { severity: "other", counts: [5, 0, 0, 0] },
      ],
    });
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[target]}
        onSeekSeq={vi.fn()}
      />,
    );
    const first = await screen.findByTestId("timeline-bucket-0");
    expect(first.querySelectorAll(".timeline-navigator__stack i")).toHaveLength(
      5,
    );
    expect(first.getAttribute("aria-hidden")).toBe("true");
    expect(
      screen.getByLabelText("Timeline position").getAttribute("aria-valuetext"),
    ).toContain("Other 5");
    expect(screen.getByTestId("timeline-bucket-1").className).toContain(
      "timeline-navigator__bucket--empty",
    );
    expect(screen.getAllByTestId(/^timeline-bucket-/)).toHaveLength(4);
    expect(screen.getByTestId("timeline-resident-range")).toBeTruthy();
  });

  it("keeps controls inside a full-width track instead of reserving a side column", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    const track = await screen.findByTestId("timeline-navigator-track");
    expect(track.querySelector(".timeline-navigator__topline")).toBeTruthy();
    expect(track.querySelector(".timeline-navigator__chart")).toBeTruthy();
    expect(screen.getByTestId("timeline-current-summary").textContent).toMatch(
      /^\d{2}:\d{2}:\d{2}Z · 30 events$/,
    );
    expect(screen.queryByText("Timeline data")).toBeNull();
    expect(screen.getByTestId("timeline-bucket-0").className).not.toContain(
      "timeline-navigator__bucket--has-error",
    );
    const firstStack = screen
      .getByTestId("timeline-bucket-0")
      .querySelector(".timeline-navigator__stack");
    expect(
      Number.parseFloat(
        firstStack?.querySelector<HTMLElement>('i[data-level="error"]')?.style
          .height ?? "",
      ),
    ).toBeCloseTo((1 / 30) * 100);
    expect(
      Number.parseFloat(
        firstStack?.querySelector<HTMLElement>('i[data-level="info"]')?.style
          .height ?? "",
      ),
    ).toBeCloseTo((29 / 30) * 100);
    const scrubber = screen.getByLabelText("Timeline position");
    expect(scrubber.getAttribute("aria-valuetext")).toContain("Error 1");
    moveTimelineTo(3);
    expect(scrubber.getAttribute("aria-valuetext")).toContain("Error 12");
    expect(
      screen.getByTestId("timeline-error-presence-rail").querySelectorAll("i"),
    ).toHaveLength(2);
  });

  it("keeps the timeline error state clear of the interval label (#641)", async () => {
    const style = document.createElement("style");
    style.textContent = readFileSync(
      resolve(
        process.cwd(),
        "src/components/logExplorer/TimelineNavigator.css",
      ),
      "utf8",
    );
    document.head.appendChild(style);
    try {
      render(
        <TimelineNavigator
          corpusId="c1"
          filter={{}}
          residentEvents={[]}
          onSeekSeq={vi.fn()}
        />,
      );
      const track = await screen.findByTestId("timeline-navigator-track");
      const topline = track.querySelector<HTMLElement>(
        ".timeline-navigator__topline",
      );
      expect(topline).toBeTruthy();
      const errorKey = screen.getByTestId("timeline-error-present-key");
      const current = screen.getByTestId("timeline-current-summary");
      const legend = (topline as HTMLElement).querySelector<HTMLElement>(
        ".timeline-navigator__legend",
      ) as HTMLElement;
      const actions = (topline as HTMLElement).querySelector<HTMLElement>(
        ".timeline-navigator__actions",
      ) as HTMLElement;
      expect(legend).toBeTruthy();
      expect(actions).toBeTruthy();

      // DOM order: [error chip] [interval label] [legend] [actions] — the
      // chip sits immediately after the Timeline title, never beside the
      // shrinking label.
      const children = Array.from((topline as HTMLElement).children);
      expect(children.indexOf(errorKey)).toBe(0);
      expect(children.indexOf(errorKey)).toBeLessThan(
        children.indexOf(current),
      );
      expect(children.indexOf(current)).toBeLessThan(children.indexOf(legend));
      expect(children.indexOf(legend)).toBeLessThan(children.indexOf(actions));

      // The interval label is the ONLY shrinkable topline item.
      const currentStyle = getComputedStyle(current);
      expect(currentStyle.flexShrink).toBe("1");
      expect(currentStyle.minWidth).toMatch(/^0(px)?$/);
      expect(currentStyle.overflow).toBe("hidden");
      expect(currentStyle.textOverflow).toBe("ellipsis");
      expect(currentStyle.whiteSpace).toBe("nowrap");
      expect(getComputedStyle(errorKey).flexShrink).toBe("0");
      expect(getComputedStyle(legend).flexShrink).toBe("0");
      // The legend carries the spacer, pushing itself and the actions to the
      // trailing edge.
      expect(getComputedStyle(legend).marginLeft).toBe("auto");
      // State honesty: the error chip is rendered and visible.
      expect(getComputedStyle(errorKey).display).not.toBe("none");
      expect(errorKey.textContent).toContain("Error present");
    } finally {
      style.remove();
    }
  });

  it("compresses legend words below 1280px while never hiding the error chip (#641)", async () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    const callbacks: ResizeObserverCallback[] = [];
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    const style = document.createElement("style");
    style.textContent = readFileSync(
      resolve(
        process.cwd(),
        "src/components/logExplorer/TimelineNavigator.css",
      ),
      "utf8",
    );
    document.head.appendChild(style);
    try {
      render(
        <TimelineNavigator
          corpusId="c1"
          filter={{}}
          residentEvents={[]}
          onSeekSeq={vi.fn()}
        />,
      );
      const track = await screen.findByTestId("timeline-navigator-track");
      const topline = track.querySelector<HTMLElement>(
        ".timeline-navigator__topline",
      ) as HTMLElement;
      expect(topline).toBeTruthy();
      // Unmeasured (0px) containers keep the full legend.
      expect(topline.getAttribute("data-legend-density")).toBe("full");
      expect(callbacks.length).toBeGreaterThan(0);

      const setToplineWidth = (width: number) =>
        Object.defineProperty(topline, "getBoundingClientRect", {
          configurable: true,
          value: () => ({
            bottom: 20,
            height: 20,
            left: 0,
            right: width,
            top: 0,
            width,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          }),
        });

      // Simulated tight width (the verified ~1100px collision case).
      setToplineWidth(1100);
      act(() => {
        for (const callback of callbacks) {
          callback([], {} as ResizeObserver);
        }
      });
      expect(topline.getAttribute("data-legend-density")).toBe("compact");
      const words = topline.querySelectorAll<HTMLElement>(
        ".timeline-navigator__legend-word",
      );
      expect(words).toHaveLength(5);
      for (const word of words) {
        expect(getComputedStyle(word).display).toBe("none");
      }
      // Letter glyphs and title attributes stay for every severity.
      const legendEntries = topline.querySelectorAll<HTMLElement>(
        ".timeline-navigator__legend > span",
      );
      expect(
        [...legendEntries].map((entry) => entry.getAttribute("title")),
      ).toEqual(["Error", "Warning", "Info", "Debug", "Other"]);
      expect(
        [...legendEntries].map((entry) => entry.querySelector("b")?.textContent),
      ).toEqual(["E", "W", "I", "D", "O"]);
      // State honesty at tight width: the error chip is neither hidden nor
      // collapsed and still cannot shrink.
      const errorKey = screen.getByTestId("timeline-error-present-key");
      expect(getComputedStyle(errorKey).display).not.toBe("none");
      expect(getComputedStyle(errorKey).flexShrink).toBe("0");
      expect(errorKey.textContent).toContain("Error present");

      // Wide again: the density signal reverts. (happy-dom caches an
      // element's computed style across ancestor attribute flips, so the
      // visual reversal is proven by the attribute plus the stylesheet
      // scoping word-hiding exclusively under the compact density.)
      setToplineWidth(1600);
      act(() => {
        for (const callback of callbacks) {
          callback([], {} as ResizeObserver);
        }
      });
      expect(topline.getAttribute("data-legend-density")).toBe("full");
      const wordRules = (style.textContent ?? "")
        .split("}")
        .filter((rule) => rule.includes(".timeline-navigator__legend-word"));
      expect(wordRules).toHaveLength(1);
      expect(wordRules[0]).toContain('[data-legend-density="compact"]');
      expect(wordRules[0]).toContain("display: none");
    } finally {
      globalThis.ResizeObserver = originalResizeObserver;
      style.remove();
    }
  });

  it("loads bounded session metrics and shares their committed cursor with log seeking", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });

    const panel = await screen.findByTestId("timeline-session-metrics");
    expect(panel.textContent).toContain("attached to this corpus");
    expect(panel.textContent).toContain("not shared with the agent");
    expect(
      host.hostSaveLogOperationalMetricsAttachment,
    ).toHaveBeenCalledWith(
      "c1",
      JSON.stringify(sessionMetrics),
      "metrics.json",
    );
    expect(screen.getAllByRole("slider")).toHaveLength(4);
    expect(
      screen.getByTestId("operational-metric-track-cpu-percent"),
    ).toBeTruthy();
    const trackSize = screen.getByRole("combobox", {
      name: "Metric track size",
    }) as HTMLSelectElement;
    expect(trackSize.value).toBe("compact");
    expect(
      panel
        .querySelector(".operational-metric-tracks")
        ?.getAttribute("data-density"),
    ).toBe("compact");
    fireEvent.change(trackSize, { target: { value: "detailed" } });
    expect(trackSize.value).toBe("detailed");
    expect(
      panel
        .querySelector(".operational-metric-tracks")
        ?.getAttribute("data-density"),
    ).toBe("detailed");

    const cpu = screen.getByRole("slider", {
      name: "CPU shared time cursor",
    });
    Object.defineProperty(cpu, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        bottom: 100,
        height: 100,
        left: 0,
        right: 100,
        top: 0,
        width: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    fireEvent.pointerDown(cpu, { clientX: 75, pointerId: 1 });
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
    fireEvent.pointerUp(cpu, { clientX: 75, pointerId: 1 });
    await waitFor(() =>
      expect(host.hostLogQueryEvents).toHaveBeenCalledWith(
        "c1",
        expect.objectContaining({
          timeFrom: 1_700_000_030,
          timeTo: 1_700_000_040,
          limit: 1,
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Hide tracks" }));
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show tracks" }));
    expect(screen.getByTestId("timeline-session-metrics")).toBeTruthy();
  });

  it("restores a durable metric attachment when the same corpus reopens", async () => {
    vi.mocked(
      host.hostLoadLogOperationalMetricsAttachment,
    ).mockResolvedValueOnce(metricAttachment());

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    const panel = await screen.findByTestId("timeline-session-metrics");
    expect(
      host.hostLoadLogOperationalMetricsAttachment,
    ).toHaveBeenCalledWith("c1");
    expect(panel.textContent).toContain("metrics.json · attached to this corpus");
    expect(panel.textContent).toContain("not shared with the agent");
    expect(panel.textContent).toContain("aaaaaaaa");
  });

  it("keeps the prior attachment visible when replacement fails", async () => {
    vi.mocked(
      host.hostLoadLogOperationalMetricsAttachment,
    ).mockResolvedValueOnce(metricAttachment());
    vi.mocked(
      host.hostSaveLogOperationalMetricsAttachment,
    ).mockRejectedValueOnce({
      code: "invalid_document",
      diagnostics: [{ path: "$.series", message: "invalid" }],
    });

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-session-metrics");

    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics, "replacement.json")] },
    });

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Metrics not attached",
    );
    expect(screen.getByTestId("timeline-session-metrics").textContent).toContain(
      "metrics.json · attached to this corpus",
    );
  });

  it("removes only the stored attachment after inline confirmation", async () => {
    vi.mocked(
      host.hostLoadLogOperationalMetricsAttachment,
    ).mockResolvedValueOnce(metricAttachment());

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-session-metrics");

    fireEvent.click(
      screen.getByRole("button", { name: "Remove attachment" }),
    );
    const confirm = screen.getByRole("group", {
      name: "Confirm metric attachment removal",
    });
    expect(confirm.textContent).toContain(
      "Logs, findings, and the original file are unaffected",
    );
    fireEvent.click(
      within(confirm).getByRole("button", { name: "Confirm remove" }),
    );

    await waitFor(() =>
      expect(
        host.hostRemoveLogOperationalMetricsAttachment,
      ).toHaveBeenCalledWith("c1"),
    );
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
  });

  it("reports corrupt stored metrics instead of silently dropping them", async () => {
    vi.mocked(
      host.hostLoadLogOperationalMetricsAttachment,
    ).mockRejectedValueOnce({
      code: "corrupt",
      reason: "content digest mismatch",
    });

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "failed integrity checks",
    );
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
  });

  it("tracks the visible log viewport without querying or recomputing the timeline", async () => {
    const { rerender } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        viewportEvent={{ seq: 1, ts: 1_700_000_005, timeQuality: "wall" }}
        onSeekSeq={vi.fn()}
      />,
    );
    const bars = await screen.findByTestId("timeline-navigator-bars");
    await waitFor(() =>
      expect(
        bars.querySelector<HTMLElement>(".timeline-navigator__preview-marker")
          ?.style.left,
      ).toBe("12.5%"),
    );

    rerender(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        viewportEvent={{ seq: 2, ts: 1_700_000_035, timeQuality: "wall" }}
        onSeekSeq={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(
        bars.querySelector<HTMLElement>(".timeline-navigator__preview-marker")
          ?.style.left,
      ).toBe("87.5%"),
    );
    expect(
      (screen.getByLabelText("Timeline position") as HTMLInputElement).value,
    ).toBe("3");
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(1);
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
  });

  it("shares log-histogram hover with every metric readout without seeking", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });
    await screen.findByTestId("timeline-session-metrics");

    const chart = screen.getByTestId("timeline-navigator-bars");
    Object.defineProperty(chart, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        bottom: 100,
        height: 100,
        left: 0,
        right: 100,
        top: 0,
        width: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });

    act(() => {
      fireEvent.pointerMove(chart, { clientX: 90, pointerId: 1 });
    });

    expect(
      screen
        .getByTestId("timeline-navigator-bars")
        .querySelector<HTMLElement>(".timeline-navigator__preview-marker")
        ?.style.getPropertyValue("left"),
    ).toBe("90%");
    expect(
      screen.getByTestId("operational-metric-reading-cpu-percent").textContent,
    ).toContain("95 %");
    expect(
      screen.getByTestId("operational-metric-reading-heap-bytes").textContent,
    ).toContain("800M bytes");
    expect(
      screen.getByTestId("operational-metric-reading-clients").textContent,
    ).toContain("120 clients");
    expect(screen.getByTestId("timeline-bucket-detail").textContent).toContain(
      "12 events",
    );
    for (const id of ["cpu-percent", "heap-bytes", "clients"]) {
      expect(
        screen.getByTestId(`operational-metric-hover-reading-${id}`),
      ).toBeTruthy();
      expect(
        screen
          .getByTestId(`operational-metric-track-${id}`)
          .querySelector<HTMLElement>(".operational-metric-track__canvas")
          ?.style.getPropertyValue("--metric-cursor-position"),
      ).toBe("90%");
    }
    expect(
      screen.getByTestId("timeline-bucket-detail").getAttribute("role"),
    ).toBe("note");
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();

    act(() => {
      fireEvent.pointerLeave(chart);
    });
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
    expect(
      screen.queryAllByTestId(/operational-metric-hover-reading-/),
    ).toHaveLength(0);

    const cpuPlot = screen.getByRole("slider", {
      name: "CPU shared time cursor",
    });
    Object.defineProperty(cpuPlot, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        bottom: 100,
        height: 100,
        left: 0,
        right: 100,
        top: 0,
        width: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });
    fireEvent.pointerEnter(cpuPlot);
    fireEvent.pointerMove(cpuPlot, { clientX: 10, pointerId: 2 });
    expect(screen.getByTestId("timeline-bucket-detail").textContent).toContain(
      "30 events",
    );
    expect(
      screen.getAllByTestId(/operational-metric-hover-reading-/),
    ).toHaveLength(3);
    fireEvent.pointerLeave(cpuPlot);
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
  });

  it("keeps detailed metric tracks inside a bounded scrollable timeline pane", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });
    await screen.findByTestId("timeline-session-metrics");
    const trackSize = screen.getByRole("combobox", {
      name: "Metric track size",
    });
    fireEvent.change(trackSize, { target: { value: "detailed" } });
    fireEvent.keyDown(trackSize, { key: "Escape" });
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");

    const body = document.getElementById("log-explorer-timeline-navigator");
    expect(body).toBeTruthy();
    expect((body as HTMLElement).style.maxHeight).toBe("");
    expect((body as HTMLElement).style.overflowY).toBe("");
    const css = readFileSync(
      resolve(
        process.cwd(),
        "src/components/logExplorer/TimelineNavigator.css",
      ),
      "utf8",
    );
    expect(css).toContain("--timeline-body-max: min(44vh, 30rem)");
    expect(css).toContain("max-height: var(--timeline-body-max)");
    expect(css).toContain("overflow-y: auto");
    expect(body?.getAttribute("aria-label")).toBe(
      "Timeline and aligned metric tracks",
    );
    expect(body?.getAttribute("tabindex")).toBe("0");
    expect(
      screen
        .getByTestId("timeline-session-metrics")
        .querySelector(".operational-metric-tracks")
        ?.getAttribute("data-density"),
    ).toBe("detailed");
  });

  it("zooms a brushed metric range and restores the full shared timeline", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["error"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });

    const cpu = await screen.findByRole("slider", {
      name: "CPU shared time cursor",
    });
    Object.defineProperty(cpu, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        bottom: 100,
        height: 100,
        left: 0,
        right: 100,
        top: 0,
        width: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });

    fireEvent.pointerDown(cpu, { clientX: 25.5, pointerId: 1 });
    fireEvent.pointerMove(cpu, { clientX: 74.5, pointerId: 1 });
    fireEvent.pointerUp(cpu, { clientX: 74.5, pointerId: 1 });
    const histogramSelection = screen.getByTestId(
      "timeline-selection-range",
    ) as HTMLElement;
    expect(Number.parseFloat(histogramSelection.style.left)).toBeCloseTo(25.5);
    expect(Number.parseFloat(histogramSelection.style.width)).toBeCloseTo(49);
    const zoom = screen.getByRole("button", { name: "Zoom to selection" });
    expect(zoom.hasAttribute("disabled")).toBe(false);
    fireEvent.click(zoom);

    await waitFor(() =>
      expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledWith(
        "c1",
        expect.objectContaining({
          levels: ["error"],
          timeFrom: 1_700_000_010,
          timeTo: 1_700_000_030,
        }),
        [],
        96,
      ),
    );
    const zoomedCpu = await screen.findByRole("slider", {
      name: "CPU shared time cursor",
    });
    expect(zoomedCpu.getAttribute("aria-valuemin")).toBe("1700000010.2");
    expect(zoomedCpu.getAttribute("aria-valuemax")).toBe("1700000029.8");
    expect(screen.getByText(/zoomed/)).toBeTruthy();
    expect(screen.queryByTestId("timeline-selection-range")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Zoom to selection" }),
    ).toBeNull();

    const reset = screen.getByRole("button", { name: "Reset full range" });
    expect(
      screen.getAllByRole("button", { name: "Reset full range" }),
    ).toHaveLength(1);
    fireEvent.click(reset);
    await waitFor(() => {
      const calls = vi.mocked(host.hostLogSharedTimelineSummary).mock.calls;
      expect(calls[calls.length - 1]?.[1]).toEqual({ levels: ["error"] });
    });
    const restoredCpu = await screen.findByRole("slider", {
      name: "CPU shared time cursor",
    });
    expect(restoredCpu.getAttribute("aria-valuemin")).toBe("1700000000");
    expect(restoredCpu.getAttribute("aria-valuemax")).toBe("1700000040");
  });

  it("unwinds a zoomed brush before readings and collapse", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });

    const brush = (plot: HTMLElement, from: number, to: number) => {
      Object.defineProperty(plot, "getBoundingClientRect", {
        configurable: true,
        value: () => ({
          bottom: 100,
          height: 100,
          left: 0,
          right: 100,
          top: 0,
          width: 100,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }),
      });
      fireEvent.pointerDown(plot, { clientX: from, pointerId: 7 });
      fireEvent.pointerMove(plot, {
        buttons: 1,
        clientX: to,
        pointerId: 7,
      });
      fireEvent.pointerUp(plot, { clientX: to, pointerId: 7 });
    };

    let cpu = await screen.findByRole("slider", {
      name: "CPU shared time cursor",
    });
    brush(cpu, 20, 80);
    fireEvent.click(screen.getByRole("button", { name: "Zoom to selection" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("slider", { name: "CPU shared time cursor" })
          .getAttribute("aria-valuemin"),
      ).not.toBe("1700000000"),
    );

    cpu = screen.getByRole("slider", {
      name: "CPU shared time cursor",
    });
    brush(cpu, 25, 75);
    expect(screen.getByTestId("timeline-selection-range")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Zoom to selection" }),
    ).toBeTruthy();
    fireEvent.focus(cpu);
    expect(
      screen.getAllByTestId(/operational-metric-hover-reading-/),
    ).toHaveLength(3);

    fireEvent.keyDown(cpu, { key: "Escape" });
    expect(screen.queryByTestId("timeline-selection-range")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Reset full range" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("slider", { name: "CPU shared time cursor" })
        .getAttribute("aria-valuemin"),
    ).not.toBe("1700000000");
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");
    expect(
      screen.getAllByTestId(/operational-metric-hover-reading-/),
    ).toHaveLength(3);

    fireEvent.keyDown(cpu, { key: "Escape" });
    expect(
      screen.queryAllByTestId(/operational-metric-hover-reading-/),
    ).toHaveLength(0);
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");

    fireEvent.keyDown(cpu, { key: "Escape" });
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("false");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByTestId("timeline-navigator-toggle"),
      ),
    );
  });

  it("keeps partially overlapping metrics on the exact log timeline domain", async () => {
    const extended = structuredClone(sessionMetrics);
    for (const series of extended.series) {
      series.points = [
        { ...series.points[0]!, timestamp: 1_699_999_980 },
        { ...series.points[1]!, timestamp: 1_700_000_060 },
      ];
    }
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(extended)] },
    });

    const cpu = await screen.findByRole("slider", {
      name: "CPU shared time cursor",
    });
    expect(cpu.getAttribute("aria-valuemin")).toBe("1700000000");
    expect(cpu.getAttribute("aria-valuemax")).toBe("1700000040");
    expect(screen.getByText(/clipped to the shared log timeline/)).toBeTruthy();
  });

  it("persists metrics but does not render when their time cannot align honestly", async () => {
    const invalid = structuredClone(sessionMetrics);
    invalid.series[1]!.timeQuality = "order_only";
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(invalid, "ambiguous.json")] },
    });

    expect(
      (await screen.findByTestId("timeline-metric-load-reason")).textContent,
    ).toContain("need explicit wall-clock timestamps");
    expect(
      host.hostSaveLogOperationalMetricsAttachment,
    ).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
  });

  it("commits keyboard seeks only after a navigation key is released", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    const scrubber = await screen.findByLabelText("Timeline position");
    fireEvent.change(scrubber, { target: { value: "3" } });
    fireEvent.keyDown(scrubber, { key: "End" });
    expect(host.hostLogQueryEvents).not.toHaveBeenCalled();
    fireEvent.keyUp(scrubber, { key: "End" });
    await waitFor(() =>
      expect(host.hostLogQueryEvents).toHaveBeenCalledTimes(1),
    );
    expect(
      await screen.findByTestId("timeline-committed-position"),
    ).toBeTruthy();
    expect(
      screen
        .getAllByTestId(/^timeline-bucket-/)
        .every(
          (bucket) =>
            !bucket.classList.contains("timeline-navigator__bucket--committed"),
        ),
    ).toBe(true);
  });

  it("defines forced-colors chart encodings in the component stylesheet", () => {
    const css = readFileSync(
      resolve(
        process.cwd(),
        "src/components/logExplorer/TimelineNavigator.css",
      ),
      "utf8",
    );

    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain(".timeline-navigator__error-rail i");
    expect(css).toContain(".timeline-navigator__selection-range");
    expect(css).toContain(".timeline-navigator__committed-marker");
    expect(css).toContain('.timeline-navigator__stack i[data-level="error"]');
  });

  it("uses concise UTC labels while retaining exact bucket details", async () => {
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    const scrubber = await screen.findByLabelText("Timeline position");
    expect(scrubber.getAttribute("aria-valuetext")).toMatch(
      /^\d{2}:\d{2}:\d{2}Z · 30 events · Error 1, Info 29 · wall clock$/,
    );
    expect(scrubber.getAttribute("title")).toContain("2023-");
    expect(
      document.querySelectorAll(".timeline-navigator__axis span"),
    ).toHaveLength(2);
    expect(
      screen
        .getAllByTestId(/^timeline-bucket-/)
        .every((bucket) => bucket.getAttribute("aria-hidden") === "true"),
    ).toBe(true);
    fireEvent.focus(scrubber);
    const focusedDetail = screen.getByTestId("timeline-bucket-detail");
    expect(focusedDetail.getAttribute("role")).toBe("note");
    expect(focusedDetail.textContent).toContain("30 events");
    expect(focusedDetail.textContent).toContain("Error 1");
    expect(focusedDetail.textContent).toContain("2023-");
    fireEvent.keyDown(scrubber, { key: "F10", shiftKey: true });
    expect(scrubber.getAttribute("aria-describedby")).toBe(
      "timeline-bucket-detail",
    );
    fireEvent.keyDown(scrubber, { key: "Escape" });
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
    fireEvent.blur(scrubber);
    expect(screen.queryByTestId("timeline-bucket-detail")).toBeNull();
    expect(
      screen
        .getByTestId("timeline-navigator-toggle")
        .getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("labels order-only summaries as order rather than calendar time", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      timeQuality: "order_only",
      spanFrom: 1,
      spanTo: 41,
      buckets: [
        { index: 0, start: 1, end: 11 },
        { index: 1, start: 11, end: 21 },
        { index: 2, start: 21, end: 31 },
        { index: 3, start: 31, end: 41 },
      ],
    });
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    const scrubber = await screen.findByLabelText("Timeline position");
    expect(scrubber.getAttribute("title")).toBe("order 1–10");
    expect(scrubber.getAttribute("aria-valuetext")).toContain(
      "order only (not calendar time)",
    );
  });

  it("shows bounded per-lane coverage without upgrading an order-only lane", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      lanes: [
        {
          laneIndex: 0,
          sourceCount: 1,
          timeQuality: "wall",
          totalMatched: 30,
          counts: [30, 0, 0, 0],
        },
        {
          laneIndex: 1,
          sourceCount: 1,
          timeQuality: "order_only",
          totalMatched: 12,
          counts: [0, 0, 0, 12],
        },
      ],
    });
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["error"] }}
        residentEvents={[]}
        lanes={[
          { id: "lane-0", label: "API", sources: ["api.log"] },
          { id: "lane-1", label: "Worker", sources: ["worker.log"] },
        ]}
        onSeekSeq={vi.fn()}
      />,
    );
    const coverage = await screen.findByTestId("timeline-lane-coverage");
    expect(within(coverage).getByText("API")).toBeTruthy();
    expect(within(coverage).getByText("Worker")).toBeTruthy();
    expect(within(coverage).getByText("wall clock")).toBeTruthy();
    expect(
      within(coverage).getByText("order only (not calendar time)"),
    ).toBeTruthy();
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledTimes(1);
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledWith(
      "c1",
      { levels: ["error"] },
      [{ sources: ["api.log"] }, { sources: ["worker.log"] }],
      96,
    );
    expect(coverage.querySelectorAll("i")).toHaveLength(8);
    const scrubber = moveTimelineTo(3);
    fireEvent.focus(scrubber);
    fireEvent.keyDown(scrubber, { key: "F10", shiftKey: true });
    const detail = screen.getByTestId("timeline-bucket-detail");
    const breakdown = within(detail).getByRole("list", {
      name: "Bucket lane breakdown",
    });
    expect(within(breakdown).getByText("API")).toBeTruthy();
    expect(within(breakdown).getByText("Worker")).toBeTruthy();
    expect(within(breakdown).getByText("12")).toBeTruthy();
  });

  it("requests an all-source lane distinctly from a deliberately empty lane", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      lanes: [
        {
          laneIndex: 0,
          sourceCount: 241,
          timeQuality: "wall",
          totalMatched: 42,
          counts: [30, 0, 0, 12],
        },
        {
          laneIndex: 1,
          sourceCount: 0,
          timeQuality: "order_only",
          totalMatched: 0,
          counts: [0, 0, 0, 0],
        },
      ],
    });

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["error"] }}
        residentEvents={[]}
        lanes={[
          {
            id: "lane-all",
            label: "All sources",
            sources: [],
            allSources: true,
          },
          {
            id: "lane-empty",
            label: "No matching sources",
            sources: [],
            emptySourceScope: true,
          },
        ]}
        onSeekSeq={vi.fn()}
      />,
    );

    await screen.findByTestId("timeline-lane-coverage");
    expect(host.hostLogSharedTimelineSummary).toHaveBeenCalledWith(
      "c1",
      { levels: ["error"] },
      [{ sources: [], allSources: true }, { sources: [] }],
      96,
    );
  });

  it("sends all 241 sources in a specific lane without truncation", async () => {
    const sources = Array.from(
      { length: 241 },
      (_, index) => `region-${index + 1}/application.log`,
    );
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      lanes: [
        {
          laneIndex: 0,
          sourceCount: 241,
          timeQuality: "wall",
          totalMatched: 42,
          counts: [30, 0, 0, 12],
        },
        {
          laneIndex: 1,
          sourceCount: 1,
          timeQuality: "wall",
          totalMatched: 1,
          counts: [1, 0, 0, 0],
        },
      ],
    });

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        lanes={[
          { id: "lane-241", label: "241 sources", sources },
          {
            id: "lane-control",
            label: "Control",
            sources: ["control.log"],
          },
        ]}
        onSeekSeq={vi.fn()}
      />,
    );

    await screen.findByTestId("timeline-lane-coverage");
    const request = vi.mocked(host.hostLogSharedTimelineSummary).mock.calls[0];
    expect(request?.[2]?.[0]).toEqual({ sources });
    expect(request?.[2]?.[0]?.sources).toHaveLength(241);
  });

  it("ignores a stale summary after filters change", async () => {
    const old = deferred<host.SharedTimelineSummaryDto>();
    vi.mocked(host.hostLogSharedTimelineSummary)
      .mockImplementationOnce(() => old.promise)
      .mockResolvedValueOnce({ ...summary, totalMatched: 7 });
    const { rerender } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["info"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    rerender(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["error"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    expect(
      await screen.findByText(/7 matching events summarized/),
    ).toBeTruthy();
    old.resolve({ ...summary, totalMatched: 999 });
    await Promise.resolve();
    expect(screen.queryByText(/999 matching events/)).toBeNull();
  });

  it("ignores a stale seek and reports an empty sparse bucket honestly", async () => {
    const old = deferred<host.EventPageDto>();
    const newerTarget = { ...target, seq: 88, ts: 1_700_000_031 };
    vi.mocked(host.hostLogQueryEvents)
      .mockImplementationOnce(() => old.promise)
      .mockResolvedValueOnce({
        events: [newerTarget],
        nextCursor: null,
        totalMatched: 1,
        timeQuality: "wall",
      })
      .mockResolvedValueOnce({
        events: [],
        nextCursor: null,
        totalMatched: 0,
        timeQuality: "wall",
      });
    const onSeekSeq = vi.fn(async () => {});
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={onSeekSeq}
      />,
    );
    await screen.findByTestId("timeline-bucket-0");
    moveTimelineTo(0, true);
    moveTimelineTo(3, true);
    await waitFor(() =>
      expect(onSeekSeq).toHaveBeenCalledWith(88, newerTarget),
    );
    old.resolve({
      events: [target],
      nextCursor: null,
      totalMatched: 1,
      timeQuality: "wall",
    });
    await Promise.resolve();
    expect(onSeekSeq).not.toHaveBeenCalledWith(77, target);

    moveTimelineTo(2, true);
    expect(await screen.findByText(/No event in/)).toBeTruthy();
  });

  it("shows summary and seek failures as visible errors", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockRejectedValueOnce(
      new Error("summary unavailable"),
    );
    const { unmount } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "summary unavailable",
    );
    unmount();

    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue(summary);
    vi.mocked(host.hostLogQueryEvents).mockRejectedValueOnce(
      new Error("seek unavailable"),
    );
    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-bucket-0");
    moveTimelineTo(0, true);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "seek unavailable",
    );
  });

  it("attaches metrics but blocks rendering for order_only with an accessible explanation", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      timeQuality: "order_only",
    });
    const file = metricFile(sessionMetrics);
    const textSpy = vi.spyOn(file, "text");

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    const load = screen.getByTestId("timeline-metric-load");
    expect(load.hasAttribute("disabled")).toBe(false);
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [file] },
    });
    const reason = await screen.findByTestId("timeline-metric-load-reason");
    expect(reason.textContent).toBe(
      "Metrics need a wall clock. This corpus is order-only, so metric tracks cannot be aligned.",
    );
    load.focus();
    expect(document.activeElement).toBe(load);
    reason.focus();
    expect(document.activeElement).toBe(reason);
    expect(textSpy).toHaveBeenCalledTimes(1);
    expect(
      host.hostSaveLogOperationalMetricsAttachment,
    ).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
  });

  it("attaches metrics but blocks rendering for mixed corpus time", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      timeQuality: "mixed",
    });
    const file = metricFile(sessionMetrics);
    const textSpy = vi.spyOn(file, "text");

    render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    const load = screen.getByTestId("timeline-metric-load");
    expect(load.hasAttribute("disabled")).toBe(false);
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [file] },
    });
    expect(
      (await screen.findByTestId("timeline-metric-load-reason")).textContent,
    ).toBe(
      "Metrics need a reliable shared wall clock. Some sources in this corpus have unresolved time.",
    );
    expect(textSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();
  });

  it("renders an attached metric document when corpus time becomes wall-clock", async () => {
    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue({
      ...summary,
      timeQuality: "order_only",
    });
    const { rerender } = render(
      <TimelineNavigator
        corpusId="c1"
        filter={{}}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-navigator-track");
    fireEvent.change(screen.getByTestId("timeline-metric-input"), {
      target: { files: [metricFile(sessionMetrics)] },
    });
    expect(await screen.findByTestId("timeline-metric-load-reason")).toBeTruthy();
    expect(screen.queryByTestId("timeline-session-metrics")).toBeNull();

    vi.mocked(host.hostLogSharedTimelineSummary).mockResolvedValue(summary);
    rerender(
      <TimelineNavigator
        corpusId="c1"
        filter={{ levels: ["ERROR"] }}
        residentEvents={[]}
        onSeekSeq={vi.fn()}
      />,
    );
    await screen.findByTestId("timeline-session-metrics");
    expect(screen.queryByTestId("timeline-metric-load-reason")).toBeNull();
  });
});
