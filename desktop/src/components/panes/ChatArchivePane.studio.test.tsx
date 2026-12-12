import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as host from "../../lib/host";
import { ChatArchivePane } from "./ChatArchivePane";

const saved = (id: string, patch: Partial<host.ChatSessionDto> = {}): host.ChatSessionDto => ({
  id,
  title: "Review " + id,
  updated_at: "2026-07-21T10:30:00Z",
  created_at: "2026-07-21T09:30:00Z",
  messages: [
    { id: "msg-1", role: "assistant", content: "Investigate", citations: [{ id: "ref-1" }] },
  ],
  compact_keep_last: 4,
  show_full_history: false,
  archived: false,
  title_locked: false,
  pinned: false,
  ...patch,
});

function search(...rows: host.ChatSessionDto[]) {
  vi.spyOn(host, "hostSearchChatSessions").mockImplementation(async (term, opts) =>
    rows
      .filter(
        (row) =>
          !!row.trashed === !!opts?.onlyTrashed &&
          (!row.archived || opts?.includeArchived || opts?.onlyTrashed) &&
          row.title.includes(term),
      )
      .map((row) => ({
        meta: { ...row, message_count: row.messages.length, preview: "Body" },
        score: 1,
        snippet: "Body",
      })),
  );
  return vi
    .spyOn(host, "hostLoadChatSession")
    .mockImplementation(async (id) => rows.find((row) => row.id === id) ?? null);
}
const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole("button", { name }));
const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));

afterEach(() => vi.restoreAllMocks());

describe("Studio history", () => {
  it("reviews linked context, preserves citations and the host revision, and never enables a skill", async () => {
    const row = saved("alpha", { pinned_skill_id: "triage", linked_corpus_id: "logs" });
    search(row);
    vi.spyOn(host, "hostListSkills").mockResolvedValue([]);
    vi.spyOn(host, "hostListLogCorpora").mockRejectedValue(new Error("sensitive host path"));
    const enable = vi.spyOn(host, "hostSetSkillEnabled");
    const open = vi.fn();
    const skills = vi.fn();
    render(<ChatArchivePane studio onOpenSession={open} onOpenSkills={skills} />);
    expect(await screen.findByText("Missing")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
    expect(screen.queryByText(/sensitive/)).toBeNull();
    await click("Review skills");
    expect(skills).toHaveBeenCalledOnce();
    await click("Resume chat");
    expect(open).not.toHaveBeenCalled();
    await click("Resume anyway");
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(
        row.id,
        expect.objectContaining({
          pinnedSkillId: "triage",
          linkedCorpusId: "logs",
          hostRevision: row.updated_at,
          messages: [expect.objectContaining({ citations: [{ id: "ref-1" }] })],
        }),
      ),
    );
    expect(enable).not.toHaveBeenCalled();
  });

  it("drops a late lookup after selection, then hides actions during debounced search", async () => {
    const a = saved("alpha"),
      b = saved("beta");
    let resolve!: (row: host.ChatSessionDto) => void;
    const load = search(a, b).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const skills = vi.spyOn(host, "hostListSkills");
    render(<ChatArchivePane studio onOpenSession={vi.fn()} />);
    await click(/Review beta/);
    expect(await screen.findByRole("heading", { name: b.title })).toBeInTheDocument();
    await act(async () => resolve(a));
    expect(screen.queryByRole("heading", { name: a.title })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "alpha" } });
    expect(screen.queryByRole("button", { name: "Resume chat" })).toBeNull();
    expect(await screen.findByRole("heading", { name: a.title })).toBeInTheDocument();
    expect(load).toHaveBeenLastCalledWith(a.id);
    expect(skills).not.toHaveBeenCalled();
  });

  it("blocks a failed selection and a changed revision on resume, with refresh to recover", async () => {
    const item = saved("alpha");
    const load = search(item).mockRejectedValueOnce(new Error("read failure"));
    const open = vi.fn();
    render(<ChatArchivePane studio onOpenSession={open} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not read");
    expect(screen.queryByRole("button", { name: "Resume chat" })).toBeNull();
    await click("Refresh history");
    await screen.findByRole("button", { name: "Resume chat" });
    load.mockResolvedValueOnce({ ...item, updated_at: "2026-07-22T13:00:00Z" });
    await click("Resume chat");
    expect(await screen.findByRole("alert")).toHaveTextContent("changed");
    expect(open).not.toHaveBeenCalled();
  });

  it("cancels resume when a new turn starts during its final host read", async () => {
    const item = saved("alpha");
    const load = search(item);
    const open = vi.fn();
    const { rerender } = render(<ChatArchivePane studio onOpenSession={open} />);
    await screen.findByRole("button", { name: "Resume chat" });
    let resolve!: (row: host.ChatSessionDto) => void;
    load.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    await click("Resume chat");
    rerender(<ChatArchivePane studio busy onOpenSession={open} />);
    await act(async () => resolve(item));
    expect(open).not.toHaveBeenCalled();
    expect(await screen.findByText(/Wait for the current response/)).toBeInTheDocument();
  });

  it("refuses a now-disabled skill without reopening or rewriting the session", async () => {
    const row = saved("alpha", { pinned_skill_id: "triage" });
    const skill = {
      id: "triage",
      name: "Incident triage",
      description: "Compare logs",
      disabled: false,
      path: "SKILL.md",
      allows_write: false,
      has_module: false,
      module_id: null,
    };
    search(row);
    vi.spyOn(host, "hostListSkills")
      .mockResolvedValueOnce([skill])
      .mockResolvedValue([{ ...skill, disabled: true }]);
    const open = vi.fn();
    render(<ChatArchivePane studio onOpenSession={open} />);
    await screen.findByText("Enabled");
    await click("Resume chat");
    expect(await screen.findByRole("alert")).toHaveTextContent("changed");
    expect(open).not.toHaveBeenCalled();
    await click("Refresh history");
    await screen.findByText("Disabled");
  });

  it("paginates and requires explicit consent before moving a chat to Trash", async () => {
    const rows = Array.from({ length: 9 }, (_, i) => saved("row-" + i));
    search(...rows);
    const trash = vi
      .spyOn(host, "hostTrashChatSession")
      .mockImplementation(async () => Object.assign(rows[8]!, { trashed: true }));
    render(<ChatArchivePane studio onOpenSession={vi.fn()} />);
    await click("Next");
    await screen.findByRole("heading", { name: "Review row-8" });
    await click("Move to Trash");
    expect(trash).not.toHaveBeenCalled();
    await click("Confirm move");
    await screen.findByText("Moved to Trash.");
    expect(trash).toHaveBeenCalledWith("row-8");
  });

  it("explains how to reopen an archived result in classic history", async () => {
    search(saved("alpha", { archived: true }));
    const open = vi.fn();
    render(<ChatArchivePane onOpenSession={open} />);
    tab("Archived");
    await click(/Review alpha/);
    expect(screen.getByRole("alert")).toHaveTextContent("Unarchive");
    expect(open).not.toHaveBeenCalled();
  });

  it("restores archived trash to Archived and requires unarchiving before resume", async () => {
    const item = saved("alpha", { trashed: true, archived: true });
    search(item);
    const restore = vi
      .spyOn(host, "hostRestoreChatSession")
      .mockImplementation(async () => Object.assign(item, { trashed: false }));
    const archive = vi
      .spyOn(host, "hostArchiveChatSession")
      .mockImplementation(async () => Object.assign(item, { archived: false }));
    const changed = vi.fn();
    render(<ChatArchivePane studio onOpenSession={vi.fn()} onSessionsChanged={changed} />);
    tab("Trash");
    await click("Restore to Archived");
    await waitFor(() => expect(restore).toHaveBeenCalledWith(item.id));
    await screen.findByText("Moved to Archived.");
    tab("Archived");
    await screen.findByRole("button", { name: "Unarchive" });
    expect(screen.queryByRole("button", { name: "Resume chat" })).toBeNull();
    await click("Unarchive");
    await screen.findByText("Restored to Chats.");
    expect(archive).toHaveBeenCalledWith(item.id, false);
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("requires separate typed confirmation and rechecks trash before permanent deletion", async () => {
    const item = saved("alpha", { trashed: true });
    const load = search(item);
    const remove = vi.spyOn(host, "hostDeleteChatSession").mockResolvedValue();
    render(<ChatArchivePane studio onOpenSession={vi.fn()} />);
    tab("Trash");
    await click("Delete forever");
    expect(screen.getByRole("button", { name: "Permanently delete" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "DELETE" } });
    await click("Cancel");
    await click("Delete forever");
    expect(screen.getByRole("textbox")).toHaveValue("");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "DELETE" } });
    load.mockResolvedValueOnce({ ...item, trashed: false });
    await click("Permanently delete");
    expect(await screen.findByRole("alert")).toHaveTextContent("changed");
    expect(remove).not.toHaveBeenCalled();
    await click("Refresh history");
    await click("Delete forever");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "DELETE" } });
    await click("Permanently delete");
    await waitFor(() => expect(remove).toHaveBeenCalledWith(item.id));
  });
});
