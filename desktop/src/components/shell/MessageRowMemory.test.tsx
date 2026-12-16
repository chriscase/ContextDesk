import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MessageRow, type MessageRowProps } from "./MessageRow";
import { observeAnswer } from "../../lib/engine/answerMemory";
import type { Msg } from "../../lib/session";

const api = vi.hoisted(() => ({
  hostLoadChatSession: vi.fn(),
  hostGetConfig: vi.fn(),
  hostSaveCompositionDraft: vi.fn(),
  hostReadFile: vi.fn(),
  fetchTurnActivity: vi.fn(),
}));
vi.mock("../../lib/host", () => api);
vi.mock("../../lib/engine/turnActivity", () => api);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
const config = {
  workspace: { id: "workspace-one", name: "Studio", roots: ["/studio"] },
};
let sequence = 0;

function scenario(observed = true) {
  const scope = {
    session: "chat-" + ++sequence,
    workspace: "Studio",
    roots: JSON.stringify(["/studio"]),
  };
  const msg: Msg = {
    role: "assistant",
    id: "1234abcd-turn",
    content: "Request access via [the guide](#cite:private/wiki.md).",
    citations: [{ id: "private/wiki.md", label: "Guide" }],
  };
  const session = { id: scope.session, messages: [msg] };
  const record = {
    session_id: scope.session,
    message_id: msg.id,
    turn_id: "turn-one",
    scope: { kind: "conversation" },
    status: "ok",
  };
  const props: MessageRowProps = {
    studio: true,
    msg,
    answerScope: scope,
    onMemorySaved: vi.fn(),
    turnStartedAt: null,
    effectiveChatModel: null,
    setSourceContent: vi.fn(),
    setSourcePath: vi.fn(),
    setMemoryPath: vi.fn(),
    setPane: vi.fn(),
  };
  api.hostLoadChatSession.mockResolvedValue(session);
  api.hostGetConfig.mockResolvedValue(config);
  api.fetchTurnActivity.mockResolvedValue(record);
  api.hostSaveCompositionDraft.mockResolvedValue({
    id: "result",
    source_id: "memory:result",
    status: "active",
    scope: "workspace",
    content: "Redacted text",
  });
  if (observed) observeAnswer(scope, scope.session, msg.id);
  return { scope, props, msg, session, record };
}
const review = () =>
  fireEvent.click(screen.getByRole("button", { name: "Review for memory" }));
const confirm = () =>
  fireEvent.click(screen.getByRole("checkbox", { name: /I approve/ }));
const save = () =>
  screen.getByRole("button", { name: "Accept and save" }) as HTMLButtonElement;
const note = () =>
  screen.findByRole("textbox", { name: /Note text/ }) as Promise<HTMLTextAreaElement>;

it("binds explicit approval to the edited note and uses only the workspace composition API once", async () => {
  const { props } = scenario();
  const ui = render(<MessageRow {...props} />);
  review();
  const body = await note();
  expect(body.value).toBe("Request access via the guide.");
  expect(screen.getByText("Studio")).toBeTruthy();
  expect(save().disabled).toBe(true);
  confirm();
  fireEvent.change(body, { target: { value: "Use the software catalog." } });
  expect(save().disabled).toBe(true);
  expect(api.hostSaveCompositionDraft).not.toHaveBeenCalled();
  confirm();
  const button = save();
  fireEvent.click(button);
  fireEvent.click(button);
  await screen.findByText("Project note saved");
  expect(api.hostReadFile).not.toHaveBeenCalled();
  expect(api.hostSaveCompositionDraft).toHaveBeenCalledExactlyOnceWith({
    title: "Reviewed answer · 1234abcd",
    content: "Use the software catalog.",
    scope: "workspace",
    kind: "project_note",
    supersedeId: null,
    expectedWorkspace: config.workspace,
  });
  expect(api.hostGetConfig).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/stored text differs/)).toBeTruthy();
  expect(props.onMemorySaved).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Open Memory" }));
  expect(props.setMemoryPath).toHaveBeenCalledWith("memory:result");
  expect(props.setPane).toHaveBeenCalledWith("memory");
  ui.unmount();
  render(<MessageRow {...props} />);
  expect(screen.getByRole("button", { name: "View saved memory" })).toBeTruthy();
});

it("does not copy an older answer without workspace provenance and opens the existing inbox", async () => {
  const { props } = scenario(false);
  render(<MessageRow {...props} />);
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Review memory inbox" }));
  expect(api.hostLoadChatSession).not.toHaveBeenCalled();
  expect(props.setMemoryPath).toHaveBeenCalledWith("memory:review-inbox");
  expect(api.hostSaveCompositionDraft).not.toHaveBeenCalled();
});

it("never offers a handoff for classic, streaming, linked evidence or user messages", () => {
  const { props, msg } = scenario();
  const ui = render(<MessageRow {...props} studio={false} />);
  const check = () =>
    expect(screen.queryByRole("button", { name: "Review for memory" })).toBeNull();
  check();
  for (const patch of [
    { streaming: true },
    { role: "user" as const },
    { citations: [{ id: "log_event:1", label: "Event", corpusId: "corpus" }] },
  ]) {
    ui.rerender(<MessageRow {...props} msg={{ ...msg, ...patch }} />);
    check();
  }
});

it.each(["failed", "cancelled", "withheld", "pending"])(
  "rejects a %s turn despite a settled-looking transcript",
  async (status) => {
    const { props, record } = scenario();
    api.fetchTurnActivity.mockResolvedValue({ ...record, status });
    render(<MessageRow {...props} />);
    review();
    await screen.findByRole("alert");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(api.hostSaveCompositionDraft).not.toHaveBeenCalled();
  },
);

it.each(["roots", "workspace", "linked", "changed", "turn"])(
  "refuses a changed %s binding before writing",
  async (change) => {
    const { props, session, msg, record } = scenario();
    render(<MessageRow {...props} />);
    review();
    await note();
    confirm();
    if (change === "roots")
      api.hostGetConfig.mockResolvedValue({
        workspace: { ...config.workspace, roots: ["/other"] },
      });
    if (change === "workspace")
      api.hostGetConfig.mockResolvedValue({
        workspace: { ...config.workspace, id: "other" },
      });
    if (change === "linked")
      api.hostLoadChatSession.mockResolvedValue({
        ...session,
        linked_corpus_id: "other",
      });
    if (change === "changed")
      api.hostLoadChatSession.mockResolvedValue({
        ...session,
        messages: [{ ...msg, content: "changed" }],
      });
    if (change === "turn")
      api.fetchTurnActivity.mockResolvedValue({ ...record, turn_id: "other" });
    fireEvent.click(save());
    await screen.findByRole("alert");
    expect(api.hostSaveCompositionDraft).not.toHaveBeenCalled();
  },
);

it("drops an abandoned review before a delayed host check can write", async () => {
  const { props } = scenario();
  const ui = render(<MessageRow {...props} />);
  review();
  await note();
  confirm();
  let resolve!: (data: typeof config) => void;
  api.hostGetConfig.mockReturnValueOnce(
    new Promise((accept) => {
      resolve = accept;
    }),
  );
  fireEvent.click(save());
  await waitFor(() => expect(api.hostGetConfig).toHaveBeenCalledTimes(2));
  ui.unmount();
  resolve(config);
  await Promise.resolve();
  await Promise.resolve();
  expect(api.hostSaveCompositionDraft).not.toHaveBeenCalled();
});

it("holds off repeat submissions after an uncertain host result", async () => {
  const { props } = scenario();
  api.hostSaveCompositionDraft.mockRejectedValue(new Error("private transport detail"));
  render(<MessageRow {...props} />);
  review();
  await note();
  confirm();
  fireEvent.click(save());
  await screen.findByRole("alert");
  expect(screen.queryByText(/private transport detail/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  review();
  await screen.findByRole("alert");
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(api.hostSaveCompositionDraft).toHaveBeenCalledOnce();
});
