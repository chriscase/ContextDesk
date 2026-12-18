import { INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID } from "@cd-collab/contracts/investigation-label-search";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  evidenceLabelModel,
  useInvestigationLabelSearch,
  type InvestigationLabelSearchPageV1,
} from "../../runtime/public.js";
import { makePopulatedCase, makeSparseImportedCase } from "../../runtime/testkit/index.js";
import { EvidenceLabelSearchControl, type EvidenceLabelSearchControlProps } from "./index.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const first = makePopulatedCase();
const second = makeSparseImportedCase();
const exact = "Réseau / Synthetic?exact=Case";
const cursor = "opaque_page_two";
const facet = {
  state: "complete",
  top: [{ label: "Disk-full", count: 1 }, { label: "disk-full", count: 2 }, { label: "réseau", count: 1 }],
  capped: false,
} as const;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function page(overrides: Partial<InvestigationLabelSearchPageV1> = {}) {
  return json({
    schemaId: INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
    label: null,
    items: [first],
    hiddenArchivedCount: 12,
    nextCursor: null,
    labelFacet: { ...facet, top: [...facet.top] },
    ...overrides,
  } satisfies InvestigationLabelSearchPageV1);
}

const button = (name: string) => screen.getByRole("button", { name });
const input = () => screen.getByRole("textbox", { name: "Evidence label" }) as HTMLInputElement;
const open = () => fireEvent.click(button("Search by evidence label"));
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const enter = () => fireEvent.keyDown(input(), { key: "Enter" });

type Query = EvidenceLabelSearchControlProps["query"];

// Exercise the public hook with disposable responses. No strategy mount,
// protected endpoint, navigation or saved collection is needed.
function mount(canRead = true) {
  const request = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline fixture"));
  const change = vi.fn<(query: Query) => void>();
  const navigate = vi.fn<(caseId: string) => void>();
  function Fixture({ read }: { read: boolean }) {
    const [query, setQuery] = useState<Query>(null);
    const controller = useInvestigationLabelSearch({ scopeKey: "reader", enabled: true, canRead: read, query });
    return (
      <EvidenceLabelSearchControl
        scopeKey="reader"
        controller={controller}
        query={query}
        labelModel={evidenceLabelModel}
        onQueryChange={(next) => { change(next); setQuery(next); }}
        onOpenInvestigation={navigate}
      />
    );
  }
  const view = render(<Fixture read={canRead} />);
  return { request, change, navigate, setRead: (read: boolean) => view.rerender(<Fixture read={read} />) };
}

describe("Evidence label search", () => {
  it("opts in, follows the documented tab order and restores focus on Escape and Close", async () => {
    const { request, change } = mount();
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(page());
    const group = screen.getByRole("group", { name: "Evidence label search" });
    expect(group.textContent).toBe("Search by evidence label");
    expect(request).not.toHaveBeenCalled();
    open();
    expect(screen.getByRole("status").textContent).toBe("Loading labels…");
    expect(document.activeElement).toBe(input());
    expect(document.getElementById(input().getAttribute("aria-describedby")!)?.textContent)
      .toBe('Exact match. Case matters: "Disk" and "disk" are different.');
    await screen.findByRole("heading", { name: "Labels on investigations you can open" });
    const order = [
      input(), button("Search"), button("Close label search"), button("Disk-full, 1 investigation"),
      button("disk-full, 2 investigations"), button("réseau, 1 investigation"),
    ];
    expect([...group.querySelectorAll("input, button")]).toEqual(order);
    for (const target of order) expect(target.tabIndex).toBe(0);
    expect(screen.queryByText(first.title)).toBeNull();
    expect(screen.queryByText(/Showing the first/)).toBeNull();
    type("draft");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(document.activeElement).toBe(button("Search by evidence label"));
    open();
    expect(input().value).toBe("");
    fireEvent.click(button("Close label search"));
    expect(document.activeElement).toBe(button("Search by evidence label"));
    expect(change.mock.calls.flat()).toEqual([{ label: null }, null, { label: null }, null]);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("submits, pages, opens by ID, clears and chooses a facet exactly once without persisting labels", async () => {
    const { request, change, navigate } = mount();
    const before = [location.href, history.state, JSON.stringify(localStorage), JSON.stringify(sessionStorage)];
    const writes = [vi.spyOn(Storage.prototype, "setItem"), vi.spyOn(history, "pushState"), vi.spyOn(history, "replaceState")];
    const logs = (["log", "info", "debug", "warn", "error"] as const).map((key) => vi.spyOn(console, key));
    request.mockResolvedValueOnce(page())
      .mockResolvedValueOnce(page({ label: exact, nextCursor: cursor }))
      .mockResolvedValueOnce(page({ label: exact, items: [second] }))
      .mockResolvedValueOnce(page())
      .mockResolvedValueOnce(page({ label: "disk-full" }))
      .mockResolvedValueOnce(page());

    open();
    await screen.findByRole("button", { name: "disk-full, 2 investigations" });
    type(`  ${exact}  `);
    expect(request).toHaveBeenCalledTimes(1);
    enter();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText(exact).parentElement?.textContent).toBe(`Evidence label: ${exact}`);
    expect(document.activeElement).toBe(button("Clear label"));
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("Searching…");
    await screen.findByRole("button", { name: "Load more" });
    expect(status.textContent).toBe("1 investigation so far with this label on evidence you can see");
    fireEvent.click(button("Load more"));
    await screen.findByRole("button", { name: second.title });
    expect(status.textContent).toBe("2 investigations with this label on evidence you can see");
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
    fireEvent.click(button(second.title));
    expect(navigate.mock.calls).toEqual([[second.id]]);
    fireEvent.click(button("Clear label"));
    expect(document.activeElement).toBe(input());
    expect(input().value).toBe("");
    expect(screen.queryByText(second.title)).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "disk-full, 2 investigations" }));
    expect(document.activeElement).toBe(button("Clear label"));
    await screen.findByRole("button", { name: first.title });
    expect(screen.getByRole("status").textContent).toBe("1 investigation with this label on evidence you can see");
    fireEvent.click(button("Clear label"));
    await screen.findByRole("button", { name: "Disk-full, 1 investigation" });
    fireEvent.click(button("Close label search"));

    expect(change.mock.calls.flat()).toEqual([
      { label: null }, { label: exact }, { label: null }, { label: "disk-full" }, { label: null }, null,
    ]);
    expect(request.mock.calls.map(([url, init]) => {
      expect([url, init?.method]).toEqual(["/api/cases/label-search", "POST"]);
      const body = JSON.parse(String(init?.body));
      return [body.label, body.cursor];
    })).toEqual([[null, null], [exact, null], [exact, cursor], [null, null], ["disk-full", null], [null, null]]);
    expect([location.href, history.state, JSON.stringify(localStorage), JSON.stringify(sessionStorage)]).toEqual(before);
    for (const observer of [...writes, ...logs]) expect(observer).not.toHaveBeenCalled();
  });

  it("keeps all 32 capped buckets in server order and accepts an unlisted 120-character exact label", async () => {
    const { request } = mount();
    const top = Array.from({ length: 32 }, (_, index) => ({ label: `L${String(index).padStart(2, "0")}`, count: 1 }));
    const label = "Z".repeat(120);
    request.mockResolvedValueOnce(page({ labelFacet: { state: "complete", top, capped: true } }))
      .mockResolvedValueOnce(page({ label, items: [] }));
    open();
    await screen.findByText("Showing the first 32 labels in A–Z order. Type a label to find one that is not listed.");
    expect(screen.getAllByRole("button", { name: /^L\d+, 1 investigation$/ }).map((node) => node.getAttribute("aria-label")))
      .toEqual(top.map((bucket) => `${bucket.label}, 1 investigation`));
    type(label);
    fireEvent.click(button("Search"));
    await screen.findByText("No investigations you can open have this label on evidence you can see.");
    expect(request).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/Showing the first/)).toBeNull();
  });

  it.each([
    [{ state: "complete", top: [], capped: false }, "No evidence labels on investigations you can open."],
    [{ state: "unavailable" }, "Label counts are not available for this many investigations. You can still search for an exact label."],
  ] as const)("supports direct search with a %s facet and indistinguishable empty results", async (facetState, message) => {
    const { request } = mount();
    const labelFacet = facetState.state === "complete" ? { ...facetState, top: [] } : facetState;
    request.mockResolvedValueOnce(page({ items: [], labelFacet }))
      .mockResolvedValueOnce(page({ label: exact, items: [], labelFacet }));
    open();
    await screen.findByText(message);
    expect(screen.queryByRole("heading")).toBeNull();
    type(exact);
    enter();
    await screen.findByText("No investigations you can open have this label on evidence you can see.");
    expect(screen.getAllByRole("button")).toEqual([button("Clear label")]);
  });

  it("rejects invalid text locally, ignores IME Enter and lets the operator edit and resubmit", async () => {
    const { request, change } = mount();
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(page({ label: exact }));
    open();
    await screen.findByRole("heading");
    change.mockClear();
    request.mockClear();
    for (const text of ["   ", "x".repeat(121), "a\u2028b", "a\u202Eb"]) {
      type(text);
      enter();
      expect(screen.getByRole("alert").textContent).toBe("Labels are 1 to 120 characters on one line.");
      expect(input().getAttribute("aria-invalid")).toBe("true");
      expect(screen.queryByRole("heading")).toBeNull();
    }
    type(exact);
    fireEvent.paste(input(), { clipboardData: { getData: () => "two\nlines" } });
    enter();
    expect(screen.getByRole("alert")).toBeTruthy();
    type(exact);
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(request).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(button("Search"));
    await screen.findByRole("button", { name: first.title });
    expect(request).toHaveBeenCalledTimes(1);
    expect(change.mock.calls).toEqual([[{ label: exact }]]);
  });

  it("shows a controller validation failure as an editable input", async () => {
    const { request } = mount();
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(json({ error: "invalid_query" }, 400));
    open();
    await screen.findByRole("heading");
    type(exact);
    enter();
    await screen.findByRole("alert");
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(input());
    type("corrected");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([401, 403])("renders nothing without read permission or after a %i denial", async (status) => {
    const { request, setRead } = mount(false);
    expect(screen.queryByRole("group")).toBeNull();
    expect(request).not.toHaveBeenCalled();
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(json({}, status));
    setRead(true);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Disk-full, 1 investigation" }));
    await waitFor(() => expect(screen.queryByRole("group")).toBeNull());
    expect(document.body.textContent).toBe("");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["malformed", "Label search returned something unexpected. Try again."],
    ["transport", "Couldn't reach the server. Try again."],
  ])("drops the previous page on %s failure and retries only the selected label", async (kind, copy) => {
    const { request } = mount();
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(page({ label: exact, nextCursor: cursor }));
    if (kind === "malformed") request.mockResolvedValueOnce(json({ items: "unexpected" }));
    else request.mockRejectedValueOnce(new Error("Synthetic transport failure"));
    request.mockResolvedValueOnce(page({ label: exact, items: [second] }));
    open();
    await screen.findByRole("heading");
    type(exact);
    enter();
    const more = await screen.findByRole("button", { name: "Load more" });
    more.focus();
    fireEvent.click(more);
    if (kind === "malformed") button("Clear label").focus();
    expect((await screen.findByRole("alert")).textContent).toBe(copy);
    expect(screen.queryByText(first.title)).toBeNull();
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");
    expect(document.activeElement).toBe(button(kind === "malformed" ? "Clear label" : "Try again"));
    fireEvent.click(button("Try again"));
    await screen.findByRole("button", { name: second.title });
    expect(document.activeElement).toBe(screen.getByRole("status"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(request).toHaveBeenCalledTimes(4);
    expect(JSON.parse(String(request.mock.calls[3]?.[1]?.body))).toMatchObject({ label: exact, cursor: null });
  });

  it("announces one automatic restart while keeping the focused continuation in place", async () => {
    const { request } = mount();
    request.mockResolvedValueOnce(page())
      .mockResolvedValueOnce(page({ label: exact, nextCursor: cursor }))
      .mockResolvedValueOnce(json({ error: "stale_cursor" }, 400))
      .mockResolvedValueOnce(page({ label: exact, items: [second], nextCursor: "next_after_restart" }));
    open();
    await screen.findByRole("heading");
    type(exact);
    enter();
    const more = await screen.findByRole("button", { name: "Load more" });
    more.focus();
    fireEvent.click(more);
    expect(more.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(more);
    await screen.findByRole("button", { name: second.title });
    expect(screen.getByRole("status").textContent).toBe(
      "Results changed, so the list started again from the top. 1 investigation so far with this label on evidence you can see",
    );
    expect(screen.queryByText(first.title)).toBeNull();
    expect(document.activeElement).toBe(more);
    expect(request).toHaveBeenCalledTimes(4);
  });

  it("drops old labels, counts and actions on the first render of a different read or query", async () => {
    const request = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(page({ label: exact, nextCursor: cursor }))
      .mockResolvedValueOnce(page({ label: "different", items: [] }))
      .mockResolvedValueOnce(page({ items: [], labelFacet: { state: "unavailable" } }));
    const snapshots: string[] = [];
    function Probe({ scope, label }: { scope: string; label: string | null }) {
      const query = { label };
      const controller = useInvestigationLabelSearch({ scopeKey: scope, canRead: true, enabled: true, query });
      useLayoutEffect(() => {
        snapshots.push(screen.getByRole("group", { name: "Evidence label search" }).textContent ?? "");
      }, [scope, label]);
      return (
        <EvidenceLabelSearchControl
          scopeKey={scope} query={query} controller={controller} labelModel={evidenceLabelModel}
          onQueryChange={vi.fn()} onOpenInvestigation={vi.fn()}
        />
      );
    }
    const view = render(<Probe scope="private" label={exact} />);
    await screen.findByRole("button", { name: "Load more" });
    view.rerender(<Probe scope="private" label="different" />);
    await screen.findByText("No investigations you can open have this label on evidence you can see.");
    view.rerender(<Probe scope="public" label={null} />);
    await screen.findByText(/Label counts are not available/);
    expect(snapshots[1]).toContain("Searching…");
    expect(snapshots[1]).not.toContain(exact);
    expect(snapshots[1]).not.toContain(first.title);
    expect(snapshots[1]).not.toMatch(/Load more|so far/);
    expect(snapshots[2]).toContain("Loading labels…");
    expect(snapshots[2]).not.toMatch(/Evidence label: different|Clear label|No investigations/);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("conceals drafts and invalid input before a new scope's layout, including A → B → A", () => {
    const snapshots: string[] = [];
    function Probe({ scope }: { scope: string }) {
      useLayoutEffect(() => {
        snapshots.push(input().value + (screen.queryByRole("alert")?.textContent ?? ""));
      }, [scope]);
      return (
        <EvidenceLabelSearchControl
          scopeKey={scope} labelModel={evidenceLabelModel} controller={{ status: "loading" }}
          query={{ label: null }} onQueryChange={vi.fn()} onOpenInvestigation={vi.fn()}
        />
      );
    }
    const view = render(<Probe scope="private" />);
    type("x".repeat(121));
    enter();
    expect(screen.getByRole("alert")).toBeTruthy();
    view.rerender(<Probe scope="public" />);
    type(exact);
    view.rerender(<Probe scope="private" />);
    expect(snapshots).toEqual(["", "", ""]);
  });

  it("fences retained row actions on replacement and scope changes before passive cleanup", () => {
    const openCase = vi.fn();
    const actions: ((caseId: string) => void)[] = [];
    function Probe({ scope, row }: { scope: string; row: typeof first }) {
      useLayoutEffect(() => {
        for (const retained of actions.slice(0, -1)) retained(first.id);
      });
      return (
        <EvidenceLabelSearchControl
          scopeKey={scope} query={{ label: exact }} onQueryChange={vi.fn()} labelModel={evidenceLabelModel}
          controller={{
            status: "ready", items: [row], labelFacet: { state: "unavailable" },
            hasMore: false, restarted: false, loadMore: null,
          }}
          onOpenInvestigation={openCase}
          renderResults={([item], onOpen) => {
            actions.push(onOpen);
            return <button type="button" onClick={() => onOpen(item!.id)}>{item!.title}</button>;
          }}
        />
      );
    }
    const view = render(<Probe scope="private" row={first} />);
    actions[0]!(second.id);
    expect(openCase).not.toHaveBeenCalled();
    fireEvent.click(button(first.title));
    view.rerender(<Probe scope="private" row={second} />);
    view.rerender(<Probe scope="public" row={second} />);
    view.rerender(<Probe scope="private" row={first} />);
    view.unmount();
    actions.at(-1)!(first.id);
    expect(openCase.mock.calls).toEqual([[first.id]]);
  });
});
