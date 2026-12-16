import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryPane } from "./MemoryPane";

const api = vi.hoisted(() => ({
  hostApproveMemoryCandidate: vi.fn(),
  hostEditMemoryCandidate: vi.fn(),
  hostListMemoryCandidates: vi.fn(),
}));
vi.mock("../../lib/host", () => api);
const candidate = {
  id: "pending",
  content: "Original note",
  scope: "workspace",
  kind: "fact",
  title: "Deployment",
  status: "pending",
  salience: 0.8,
  confidence: 0.9,
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function inbox() {
  api.hostListMemoryCandidates.mockResolvedValue([candidate]);
  const refresh = vi.fn();
  render(
    <MemoryPane
      activePath="memory:review-inbox"
      docs={[]}
      onSelect={vi.fn()}
      onCreateHint={refresh}
      onSave={vi.fn()}
    />,
  );
  const text = (await screen.findByRole("textbox", {
    name: "Candidate content",
  })) as HTMLTextAreaElement;
  return { refresh, text };
}
const approve = () =>
  screen.getByRole("button", { name: /Approve → store/ }) as HTMLButtonElement;
it("requires saving a pending edit before approval and synchronizes the next candidate", async () => {
  const { text, refresh } = await inbox();
  expect(screen.getByText("Destination · workspace")).toBeTruthy();
  fireEvent.change(text, { target: { value: "Reviewed note" } });
  expect(approve().disabled).toBe(true);
  const edited = { ...candidate, content: "Reviewed note" };
  api.hostEditMemoryCandidate.mockResolvedValue(edited);
  fireEvent.click(screen.getByRole("button", { name: "Save edit" }));
  await waitFor(() => expect(approve().disabled).toBe(false));
  expect(api.hostApproveMemoryCandidate).not.toHaveBeenCalled();
  api.hostListMemoryCandidates
    .mockResolvedValueOnce([edited])
    .mockResolvedValue([{ ...candidate, id: "next", content: "Another proposal" }]);
  fireEvent.click(approve());
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(api.hostApproveMemoryCandidate).toHaveBeenCalledExactlyOnceWith(candidate.id);
  expect(text.value).toBe("Another proposal");
});
it("refreshes instead of approving a stale proposal", async () => {
  const { text } = await inbox();
  api.hostListMemoryCandidates.mockResolvedValue([
    { ...candidate, scope: "personal", content: "Other scope" },
  ]);
  fireEvent.click(approve());
  await screen.findByRole("alert");
  expect(api.hostApproveMemoryCandidate).not.toHaveBeenCalled();
  expect(text.value).toBe("Other scope");
});

it("never substitutes a different note for a missing saved target", () => {
  render(
    <MemoryPane
      activePath="memory:missing"
      docs={[{ path: "memory:other", title: "Other note", body: "Unrelated text" }]}
      onSelect={vi.fn()}
      onSave={vi.fn()}
    />,
  );
  expect(screen.getByText(/unavailable in the current list/)).toBeTruthy();
  expect(screen.queryByDisplayValue("Unrelated text")).toBeNull();
});
