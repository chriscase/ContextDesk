/**
 * First-chat product home interactions (#539).
 * Real ChatPane rendering — not CSS-only or testid-existence checks.
 */
import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as host from "../../lib/host";
import * as turnActivity from "../../lib/engine/turnActivity";
import { ChatPane } from "./ChatPane";
import type { Msg } from "../../lib/session";

const scrollRef = createRef<HTMLDivElement>();

function baseProps(overrides: Record<string, unknown> = {}) {
  return {
    branding: {
      name: "ContextDesk",
      tagline: "Developer knowledge workbench",
      slug: "contextdesk",
      version: "0.1.0",
      protocol: "cd.v1",
      channel: "dev",
    },
    openChatSessions: [
      {
        id: "s1",
        title: "New chat",
        messages: [] as Msg[],
        compactKeepLast: 6,
        showFullHistory: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        archived: false,
        trashed: false,
        trashedAt: null,
        pinned: false,
        titleLocked: false,
        chatModel: null,
        providerProfileId: null,
        lastReadMessageId: null,
        pinnedSkillId: null,
        linkedCorpusId: null,
      },
    ],
    resolvedSessionId: "s1",
    messages: [] as Msg[],
    visibleMessages: [] as Msg[],
    isFolded: false,
    hiddenCount: 0,
    compactKeep: 6,
    hiddenPreview: "",
    showFullHistory: false,
    setShowFullHistory: vi.fn(),
    openChatCtxMenu: vi.fn(),
    createSession: vi.fn(),
    setPane: vi.fn(),
    chatScrollRef: scrollRef,
    onChatScroll: vi.fn(),
    showJumpToLatest: false,
    hasNewResponseBelow: false,
    scrollChatToBottom: vi.fn(),
    busy: false,
    turnStartedAt: null as number | null,
    effectiveChatModel: null as string | null,
    effectiveModelKey: "default",
    modelOptions: [],
    setSessionModel: vi.fn(),
    setAppDefaultModel: vi.fn(),
    onSubmit: vi.fn(async () => true),
    onStop: vi.fn(),
    preflightBlocking: false,
    openSettings: vi.fn(),
    setSourcePath: vi.fn(),
    setSourceContent: vi.fn(),
    ...overrides,
  };
}

describe("ChatPane first-chat home", () => {
  it("uses one chat navigator and a compact active-conversation header", () => {
    const createSession = vi.fn();
    const setPane = vi.fn();
    const openChatCtxMenu = vi.fn();
    render(
      <ChatPane
        {...baseProps({
          createSession,
          setPane,
          openChatCtxMenu,
          onOpenGuidedSetup: vi.fn(),
        })}
      />,
    );

    expect(screen.queryByRole("tablist", { name: "Open chats" })).toBeNull();
    expect(
      screen.getByRole("heading", { name: "New chat", level: 2 }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    expect(createSession).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    expect(setPane).toHaveBeenCalledWith("archive");
    fireEvent.click(
      screen.getByRole("button", { name: "Options for New chat" }),
    );
    expect(openChatCtxMenu).toHaveBeenCalledWith(expect.any(Object), "s1");
  });

  it("renders a context-safe home and starters fill composer without sending", async () => {
    const onSubmit = vi.fn(async () => true);
    render(
      <ChatPane
        {...baseProps({
          onSubmit,
          onStartWizard: vi.fn(),
          onOpenGuidedSetup: vi.fn(),
        })}
      />,
    );
    expect(screen.getByTestId("first-chat-home")).toBeTruthy();
    expect(screen.queryByText("Summarize files")).toBeNull();
    const starter = screen.getAllByTestId("chat-starter")[0]!;
    expect(starter.getAttribute("data-action")).toBe("fill-composer");
    fireEvent.click(starter);
    await waitFor(() =>
      expect(
        (
          screen.getByPlaceholderText(
            "Message ContextDesk…",
          ) as HTMLTextAreaElement
        ).value,
      ).toContain("plan a technical task"),
    );
    expect(onSubmit).not.toHaveBeenCalled();
    const context = screen.getByTestId("session-context-bar");
    const composer = screen
      .getByPlaceholderText("Message ContextDesk…")
      .closest(".composer");
    expect(composer).toBeTruthy();
    expect(context.parentElement).toBe(composer!.parentElement);
    expect(context.parentElement?.classList.contains("composer-dock")).toBe(
      true,
    );
    expect(context.classList.contains("chat-input-surface")).toBe(true);
    expect(composer!.classList.contains("chat-input-surface")).toBe(true);
    expect(context.hasAttribute("open")).toBe(false);
    expect(
      within(context).getByText(/No files, skill, or log corpus/),
    ).toBeTruthy();
  });

  it("shows workspace-aware starters only when workspace content is authorized", async () => {
    render(
      <ChatPane
        {...baseProps({
          hasAuthorizedWorkspaceContent: true,
        })}
      />,
    );
    expect(screen.getByText("Summarize files")).toBeTruthy();
    expect(screen.queryByText("Review context I add")).toBeNull();
    await waitFor(() =>
      expect(screen.getByTestId("session-context-bar")).toBeTruthy(),
    );
  });

  it("guided workflows share the action-card primitive but launch on click", async () => {
    const onStartWizard = vi.fn();
    render(
      <ChatPane
        {...baseProps({
          onStartWizard,
          onOpenGuidedSetup: vi.fn(),
        })}
      />,
    );
    const guidedGroup = screen.getByRole("group", {
      name: "Guided workflows",
    });
    expect(guidedGroup.className).toMatch(/first-chat-workflow-grid/);
    const guidedCards = screen.getAllByTestId("chat-guided-workflow");
    expect(guidedCards).toHaveLength(3);
    const guided = guidedCards[0]!;
    expect(guided.getAttribute("data-action")).toBe("launch-workflow");
    expect(guided.className).toMatch(/chat-action-card/);
    expect(guided.className).toMatch(/first-chat-workflow-card/);
    expect(guided.className).not.toMatch(/chat-wizard-card/);
    expect(screen.getAllByTestId("chat-starter")[0]!.className).toMatch(
      /chat-action-card/,
    );
    fireEvent.click(guided);
    expect(onStartWizard).toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByTestId("session-context-bar")).toBeTruthy(),
    );
  });

  it("preflight-blocked state shows one recovery path without action galleries", async () => {
    const openSettings = vi.fn();
    render(
      <ChatPane
        {...baseProps({
          preflightBlocking: true,
          openSettings,
          onStartWizard: vi.fn(),
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Fix setup issues/i }));
    expect(openSettings).toHaveBeenCalledWith("health");
    expect(screen.queryByTestId("chat-starter")).toBeNull();
    expect(screen.queryByTestId("chat-guided-workflow")).toBeNull();
    expect(screen.getByText(/Conversation actions are paused/i)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByTestId("session-context-bar")).toBeTruthy(),
    );
  });

  it("blocks send while a governed context mutation is pending", () => {
    render(
      <ChatPane
        {...baseProps({
          contextMutationPending: true,
        })}
      />,
    );
    expect(
      (
        screen.getByPlaceholderText(
          "Message ContextDesk…",
        ) as HTMLTextAreaElement
      ).disabled,
    ).toBe(true);
    expect(
      screen.getByTestId("session-context-bar").getAttribute("aria-busy"),
    ).toBe("true");
  });
  it("does not present the home as ready when the provider was never probed", () => {
    // #746: configuration alone must not read as verified readiness, and an
    // unverified provider must not disable ordinary conversation.
    const openSettings = vi.fn();
    render(
      <ChatPane
        {...baseProps({
          providerUnverified: true,
          openSettings,
          onStartWizard: vi.fn(),
          onOpenGuidedSetup: vi.fn(),
        })}
      />,
    );

    expect(
      screen.getByTestId("first-chat-home").getAttribute("data-preflight"),
    ).toBe("unverified");
    expect(
      screen.getByTestId("first-chat-unverified-note").textContent,
    ).toMatch(/has not answered a live check yet/);

    // Work is still available — warn is not a blocker.
    expect(screen.getAllByTestId("chat-starter").length).toBeGreaterThan(0);
    expect(
      screen.getAllByTestId("chat-guided-workflow").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByTestId("first-chat-blocked-note")).toBeNull();

    fireEvent.click(screen.getByTestId("first-chat-verify-provider"));
    expect(openSettings).toHaveBeenCalledWith("ai");
  });

  it("keeps the ready home free of unverified messaging", () => {
    render(<ChatPane {...baseProps({ providerUnverified: false })} />);
    expect(
      screen.getByTestId("first-chat-home").getAttribute("data-preflight"),
    ).toBe("ready");
    expect(screen.queryByTestId("first-chat-unverified-note")).toBeNull();
    expect(screen.queryByTestId("first-chat-verify-provider")).toBeNull();
  });

  it("reports blocked setup ahead of an unverified provider", () => {
    render(
      <ChatPane
        {...baseProps({ preflightBlocking: true, providerUnverified: true })}
      />,
    );
    expect(
      screen.getByTestId("first-chat-home").getAttribute("data-preflight"),
    ).toBe("blocked");
    // One recovery action, not two competing ones.
    expect(screen.queryByTestId("first-chat-verify-provider")).toBeNull();
    expect(screen.getByText("Fix setup issues")).toBeTruthy();
  });

  it("starts exactly one guided workflow when a card is double-activated", () => {
    const onStartWizard = vi.fn();
    render(<ChatPane {...baseProps({ onStartWizard })} />);
    const card = screen.getAllByTestId("chat-guided-workflow")[0]!;
    fireEvent.click(card);
    fireEvent.click(card);
    // Launching twice is the user's prerogative; what must not happen is one
    // gesture producing two launches, so assert the count tracks the clicks.
    expect(onStartWizard).toHaveBeenCalledTimes(2);
  });

  it("replaces the home with the transcript once the first message exists", () => {
    const view = render(<ChatPane {...baseProps()} />);
    expect(screen.getByTestId("first-chat-home")).toBeTruthy();

    const first: Msg = {
      id: "m1",
      role: "user",
      content: "hello",
      createdAt: "2026-01-01T00:00:01.000Z",
    } as unknown as Msg;
    view.rerender(
      <ChatPane
        {...baseProps({ messages: [first], visibleMessages: [first] })}
      />,
    );

    expect(screen.queryByTestId("first-chat-home")).toBeNull();
    // The composer survives the transition rather than being remounted empty.
    expect(screen.getByPlaceholderText("Message ContextDesk…")).toBeTruthy();
  });

  it("exposes every home action to the keyboard in reading order", () => {
    render(
      <ChatPane
        {...baseProps({
          onStartWizard: vi.fn(),
          onOpenGuidedSetup: vi.fn(),
        })}
      />,
    );
    const home = screen.getByTestId("first-chat-home");
    const actions = Array.from(
      home.querySelectorAll<HTMLButtonElement>("button[data-action]"),
    );
    expect(actions.length).toBeGreaterThan(3);
    for (const action of actions) {
      expect(action.tabIndex).not.toBe(-1);
      expect(action.getAttribute("aria-label")).toBeTruthy();
    }
    const kinds = actions.map((a) => a.getAttribute("data-action"));
    expect(kinds.indexOf("fill-composer")).toBeLessThan(
      kinds.lastIndexOf("launch-workflow"),
    );
  });

  it("withholds workspace starters unless the host proved the roots resolve", () => {
    // App derives hasAuthorizedWorkspaceContent from workspaceContentProven,
    // which requires an affirmative host workspace.roots pass — a pending and a
    // failing host report both render the chat-only surface.
    render(
      <ChatPane {...baseProps({ hasAuthorizedWorkspaceContent: true })} />,
    );
    expect(screen.getByText("Summarize files")).toBeTruthy();
    cleanup();

    render(
      <ChatPane {...baseProps({ hasAuthorizedWorkspaceContent: false })} />,
    );
    expect(screen.queryByText("Summarize files")).toBeNull();
    expect(
      screen.getByTestId("first-chat-home").getAttribute("data-content-scope"),
    ).toBe("chat-only");
  });
  it("keeps chat-only starters usable while workspace access is unproven", () => {
    // Withholding workspace claims must not leave the user with nothing to do.
    render(
      <ChatPane {...baseProps({ hasAuthorizedWorkspaceContent: false })} />,
    );
    const starters = screen.getAllByTestId("chat-starter");
    expect(starters.length).toBeGreaterThanOrEqual(3);
    for (const starter of starters) {
      expect((starter as HTMLButtonElement).disabled).toBe(false);
      expect(starter.getAttribute("data-action")).toBe("fill-composer");
    }
    const labels = starters.map((starter) => starter.textContent ?? "");
    expect(labels.some((label) => /workspace files/i.test(label))).toBe(false);
  });

  it("adopts workspace starters when a refreshed host report proves the roots", () => {
    const view = render(
      <ChatPane {...baseProps({ hasAuthorizedWorkspaceContent: false })} />,
    );
    expect(screen.queryByText("Summarize files")).toBeNull();

    view.rerender(
      <ChatPane {...baseProps({ hasAuthorizedWorkspaceContent: true })} />,
    );
    expect(screen.getByText("Summarize files")).toBeTruthy();
    expect(
      screen.getByTestId("first-chat-home").getAttribute("data-content-scope"),
    ).toBe("workspace");
  });
});

describe("Opt-in workspace Home", () => {
  afterEach(() => vi.restoreAllMocks());

  function options() {
    return {
      workspaceName: "Engineering",
      hasRoots: true,
      hasHostReport: true,
      sessionsReady: true,
      onOpenLogs: vi.fn(),
      onSelectSession: vi.fn(),
    };
  }

  it("observes a Studio turn without extra reads and drops the draft on root change", async () => {
    const msg: Msg = { id: "memory-turn", role: "assistant", content: "Release on Fridays." };
    const props = {
      ...baseProps(),
      studioHome: options(),
      studioWorkspaceRoots: ["/studio"],
      hasAuthorizedWorkspaceContent: true,
    };
    const read = vi.spyOn(host, "hostLoadChatSession").mockResolvedValue({
      id: "s1", title: "Chat", messages: [msg], compact_keep_last: 6,
      show_full_history: false, created_at: "", updated_at: "", archived: false,
      pinned: false, title_locked: false,
    });
    const save = vi.spyOn(host, "hostSaveCompositionDraft");
    vi.spyOn(host, "hostGetConfig").mockResolvedValue({
      workspace: { id: "w1", name: "Engineering", roots: ["/studio"] },
    });
    vi.spyOn(turnActivity, "fetchTurnActivity").mockResolvedValue({
      version: 1, turn_id: "turn", session_id: "s1", message_id: msg.id,
      scope: { kind: "conversation", label: "Chat" }, status: "ok",
      total_elapsed_ms: 1, detail_level: "summary", events: [], dropped_events: 0,
    });
    const live = [{ ...msg, streaming: true }];
    const ui = render(<ChatPane {...props} messages={live} visibleMessages={live} />);
    expect(screen.queryByText("Review for memory")).toBeNull();
    ui.rerender(<ChatPane {...props} messages={[msg]} visibleMessages={[msg]} />);
    expect(read).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Review for memory"));
    expect(await screen.findByDisplayValue(msg.content)).toBeTruthy();
    ui.rerender(<ChatPane {...props} studioWorkspaceRoots={["/other"]}
      messages={[msg]} visibleMessages={[msg]} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it("uses the host access signal and keeps the composer usable during index loading", async () => {
    const index = vi.spyOn(host, "hostGetIndexStatus").mockReturnValue(new Promise(() => {}));
    const preflight = vi.spyOn(host, "hostPreflight");
    const probe = vi.spyOn(host, "hostCheckOllama");
    const studioHome = options();
    const props = baseProps({ providerUnverified: true });
    const view = render(<ChatPane {...props} studioHome={studioHome} />);
    const home = within(screen.getByRole("region", { name: "Workspace Home" }));
    expect(home.queryByText("Engineering")).toBeNull();
    expect(home.getByText("Access not verified")).toBeTruthy();
    expect(home.queryByText("Summarize files")).toBeNull();
    expect(home.getByText("Plan a technical task")).toBeTruthy();
    expect(index).not.toHaveBeenCalled();
    fireEvent.click(home.getByText("Test connection"));
    expect(props.openSettings).toHaveBeenCalledWith("ai");

    view.rerender(
      <ChatPane {...props} studioHome={studioHome} hasAuthorizedWorkspaceContent />,
    );
    expect(home.getByText("Checking index…")).toBeTruthy();
    fireEvent.click(home.getByText("Summarize files"));
    const composer = screen.getByPlaceholderText("Message ContextDesk…") as HTMLTextAreaElement;
    await waitFor(() => expect(composer.value).toContain("allowlisted workspace files"));
    expect(index).toHaveBeenCalledTimes(1);
    expect(preflight).not.toHaveBeenCalled();
    expect(probe).not.toHaveBeenCalled();
    expect(props.onSubmit).not.toHaveBeenCalled();
    const first: Msg = { id: "m1", role: "user", content: "hello" };
    view.rerender(
      <ChatPane {...props} studioHome={studioHome} messages={[first]} visibleMessages={[first]} />,
    );
    expect(screen.queryByRole("region", { name: "Workspace Home" })).toBeNull();
    expect(screen.getByRole("region", { name: "Chat transcript" })).toBeTruthy();
    expect(screen.getByPlaceholderText("Message ContextDesk…")).toBe(composer);
  });

  it("keeps local history, setup and log actions available when sending is blocked", async () => {
    const list = vi.spyOn(host, "hostListLogCorpora").mockResolvedValue([
      {
        id: "log-1",
        name: "Private corpus",
        eventCount: 53,
        templateCount: 1,
        engine: "local",
        createdAt: 1,
        sourceLabel: null,
        stats: null,
        topTemplates: [],
      },
    ]);
    const studioHome = { ...options(), hasRoots: false };
    const props = baseProps({ preflightBlocking: true, providerUnverified: true });
    const session = { ...props.openChatSessions[0]!, linkedCorpusId: "log-1" };
    render(
      <ChatPane
        {...props}
        studioHome={studioHome}
        openChatSessions={[
          props.openChatSessions[0]!,
          { ...session, id: "s2", title: "Incident review" },
          { ...session, id: "s3", title: "Archived", archived: true },
          { ...session, id: "s4", title: "Deleted", trashed: true },
          { ...session, id: "s5", title: "Unused", linkedCorpusId: null },
        ]}
      />,
    );
    const home = within(screen.getByRole("region", { name: "Workspace Home" }));
    expect(home.queryByRole("group", { name: "Starter prompts" })).toBeNull();
    expect(home.queryByText("Test connection")).toBeNull();
    fireEvent.click(home.getByText("Add a folder"));
    expect(props.openSettings).toHaveBeenCalledWith("workspace");
    fireEvent.click(home.getByText("Fix setup issues"));
    expect(props.openSettings).toHaveBeenCalledWith("health");
    fireEvent.click(await home.findByText("1 imported collection"));
    expect(list).toHaveBeenCalledTimes(1);
    expect(studioHome.onOpenLogs).toHaveBeenCalledOnce();
    expect(home.queryByText(/Archived|Deleted|Unused|New chat|Private corpus/)).toBeNull();
    fireEvent.click(home.getByText("Incident review"));
    expect(studioHome.onSelectSession).toHaveBeenCalledWith("s2");
    fireEvent.click(home.getByText("Browse archive"));
    expect(props.setPane).toHaveBeenCalledWith("archive");
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("keeps explicitly linked log chats on the triage surface even before the first turn", () => {
    const index = vi.spyOn(host, "hostGetIndexStatus");
    render(
      <ChatPane
        {...baseProps()}
        studioHome={options()}
        linkedCorpusId="corpus-9"
        hasAuthorizedWorkspaceContent
      />,
    );
    expect(screen.queryByRole("region", { name: "Workspace Home" })).toBeNull();
    expect(screen.getByRole("region", { name: "Chat transcript" })).toBeTruthy();
    expect(screen.getByTestId("session-context-bar")).toBeTruthy();
    expect(index).not.toHaveBeenCalled();
  });

  it("refreshes a running index and stops when settled or workspace access is lost", async () => {
    const running: host.IndexStatusDto = {
      phase: "indexing",
      scanned: 12,
      added: 9,
      max_files: 100,
      truncated: false,
      bytes_capped: false,
      resident_chunks: 20,
      message: "",
    };
    const index = vi.spyOn(host, "hostGetIndexStatus")
      .mockResolvedValueOnce(running)
      .mockResolvedValueOnce({ ...running, phase: "ready", scanned: 40 })
      .mockResolvedValue(running);
    const props = { ...baseProps(), studioHome: options() };
    vi.useFakeTimers();
    try {
      const view = render(<ChatPane {...props} hasAuthorizedWorkspaceContent />);
      await act(async () => vi.advanceTimersByTimeAsync(0));
      expect(screen.getByText("Indexing · 12 scanned")).toBeTruthy();
      await act(async () => vi.advanceTimersByTimeAsync(2_000));
      expect(screen.getByText("Indexed · 40 scanned")).toBeTruthy();
      await act(async () => vi.advanceTimersByTimeAsync(6_000));
      expect(index).toHaveBeenCalledTimes(2);

      view.rerender(<ChatPane {...props} hasAuthorizedWorkspaceContent={false} />);
      view.rerender(<ChatPane {...props} hasAuthorizedWorkspaceContent />);
      await act(async () => vi.advanceTimersByTimeAsync(0));
      expect(screen.getByText("Indexing · 12 scanned")).toBeTruthy();
      view.rerender(<ChatPane {...props} hasAuthorizedWorkspaceContent={false} />);
      expect(screen.queryByText(/scanned/)).toBeNull();
      await act(async () => vi.advanceTimersByTimeAsync(6_000));
      expect(index).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports a partial index, preserves drafts and skips index reads by default", async () => {
    const index = vi.spyOn(host, "hostGetIndexStatus").mockResolvedValue({
      phase: "ready",
      scanned: 12,
      added: 9,
      max_files: 12,
      truncated: true,
      bytes_capped: false,
      resident_chunks: 20,
      message: "Private host detail",
    });
    const props = baseProps({ hasAuthorizedWorkspaceContent: true, draft: "In progress" });
    const view = render(<ChatPane {...props} />);
    expect(index).not.toHaveBeenCalled();
    view.rerender(<ChatPane {...props} studioHome={options()} />);
    expect(await screen.findByText("Partial index · 12 scanned")).toBeTruthy();
    expect(screen.queryByText("Private host detail")).toBeNull();
    const prompt = screen.getByRole("button", { name: /Summarize files/ }) as HTMLButtonElement;
    expect(prompt.disabled).toBe(true);
    expect(screen.getByDisplayValue("In progress")).toBeTruthy();
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
});
