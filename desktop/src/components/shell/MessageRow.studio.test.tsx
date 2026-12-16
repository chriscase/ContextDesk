import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MessageRow,
  messageRowPropsEqual,
  type MessageRowProps,
} from "./MessageRow";
import type { ChatCitation } from "../../lib/turn";

const { read, web } = vi.hoisted(() => ({ read: vi.fn(), web: vi.fn() }));
vi.mock("../../lib/host", () => ({
  hostOpenExternalUrl: web,
  hostReadFile: read,
}));

function props(
  citations: ChatCitation[],
  content = "Follow the onboarding guide.",
): MessageRowProps {
  return {
    msg: { id: "answer-1", role: "assistant", content, citations },
    studio: true,
    turnStartedAt: null,
    effectiveChatModel: null,
    setSourcePath: vi.fn(),
    setSourceContent: vi.fn(),
    setPane: vi.fn(),
    onOpenHelpCitation: vi.fn(),
    onOpenLogCitation: vi.fn(),
    openCompositionFromMemoryId: vi.fn(),
  };
}
const card = (name: RegExp) =>
  within(screen.getByRole("region", { name: "Answer sources" })).getByRole(
    "button",
    { name },
  );
const file = {
  id: "guides/onboarding.md",
  label: "Onboarding",
  title: "Grant editor access",
};
const log = { id: "log_event:9", label: "gateway.jsonl", corpusId: "original" };
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("Studio answer sources", () => {
  it("matches an inline source to its card and reads only after the explicit open action", async () => {
    read.mockRejectedValue(new Error("Permission denied"));
    const row = props(
      [log, file, file],
      "See [setup](#cite:guides/onboarding.md)",
    );
    render(<MessageRow {...row} />);
    expect(screen.getByText("2 sources cited")).toBeTruthy();
    const marker = screen.getByRole("button", { name: "setup" });
    fireEvent.click(marker);
    const panel = screen.getByRole("region", { name: "Citation 2 details" });
    expect(panel.textContent).toContain(file.id);
    expect(read).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(panel));
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(document.activeElement).toBe(marker);
    fireEvent.click(card(/Grant editor access/));
    fireEvent.click(card(/Open file/));
    expect(read).toHaveBeenCalledWith(file.id);
    await waitFor(() =>
      expect(row.setSourceContent).toHaveBeenCalledWith(
        expect.stringContaining("Permission denied"),
      ),
    );
  });

  it("preserves log provenance and requires an explicit choice when IDs repeat across corpora", () => {
    const row = props(
      [log, { ...log, corpusId: "older" }],
      "[request](#cite:log_event:9)",
    );
    render(<MessageRow {...row} />);
    fireEvent.click(screen.getByRole("button", { name: "request" }));
    expect(screen.getByText(/more than one corpus/)).toBeTruthy();
    expect(row.onOpenLogCitation).not.toHaveBeenCalled();
    fireEvent.click(card(/older/));
    fireEvent.click(card(/Open in Log Explorer/));
    expect(row.onOpenLogCitation).toHaveBeenCalledWith("log_event:9", "older");
    expect(read).not.toHaveBeenCalled();
  });

  it("blocks fabricated markers and missing or malformed log identities", () => {
    const row = props(
      [
        { ...log, corpusId: undefined },
        { ...log, id: "log_event:09", label: "Malformed" },
      ],
      "[unknown](#cite:private.txt)",
    );
    render(<MessageRow {...row} />);
    fireEvent.click(screen.getByRole("button", { name: "unknown" }));
    expect(screen.getByText(/no matching source/)).toBeTruthy();
    fireEvent.click(card(/gateway.jsonl/));
    expect(screen.getByText(/original corpus was not recorded/)).toBeTruthy();
    fireEvent.click(card(/Malformed/));
    expect(screen.getByText(/no supported location/)).toBeTruthy();
    expect(row.onOpenLogCitation).not.toHaveBeenCalled();
    expect(web).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it("keeps distant references accessible and routes Help, memory and legacy web links without file I/O", () => {
    const help = "help://log-analysis-pipeline#pipeline";
    const title = "https://docs.example.org/wiki?version=7";
    web.mockResolvedValue(undefined);
    const row = props([
      file,
      { id: help, label: "Help guide" },
      { id: "memory:notes", label: "My notes" },
      { id: "confluence:12", title, label: "Wiki" },
    ]);
    render(<MessageRow {...row} />);
    fireEvent.click(card(/Help guide/));
    fireEvent.click(card(/Open Help/));
    expect(row.onOpenHelpCitation).toHaveBeenCalledWith(help);
    fireEvent.click(card(/My notes/));
    fireEvent.click(card(/Open memory/));
    expect(row.openCompositionFromMemoryId).toHaveBeenCalledWith(
      "memory:notes",
    );
    fireEvent.click(card(/Show all 4/));
    fireEvent.click(card(/Wiki/));
    expect(
      screen.getByRole("region", { name: "Citation 4 details" }).textContent,
    ).not.toContain("version=7");
    expect(web).not.toHaveBeenCalled();
    fireEvent.click(card(/Open in browser/));
    expect(web).toHaveBeenCalledWith(title);
    expect(read).not.toHaveBeenCalled();
  });

  it("keeps locator boundaries intact when citation fields contain delimiters", () => {
    const before = props([
      { ...log, title: "Alert:service", corpusId: "blue" },
    ]);
    const after = props([{ ...log, title: "Alert", corpusId: "service:blue" }]);
    expect(messageRowPropsEqual(before, after)).toBe(false);
  });

  it("refreshes settled rows when Studio or a same-length activity trail changes", () => {
    const row = props([file]);
    expect(messageRowPropsEqual(row, { ...row, studio: false })).toBe(false);
    row.msg.trail = ["searched 2 files"];
    const { rerender } = render(<MessageRow {...row} />);
    rerender(
      <MessageRow {...row} msg={{ ...row.msg, trail: ["searched 3 files"] }} />,
    );
    fireEvent.click(screen.getByText("Activity trail · 1 step"));
    expect(screen.getByText("searched 3 files")).toBeTruthy();
    rerender(<MessageRow {...row} studio={false} />);
    expect(screen.getByRole("button", { name: "Sources" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Answer sources" })).toBeNull();
  });
});
