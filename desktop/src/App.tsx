/**
 * Composition root for the desktop shell (#146).
 * Thin wiring of session store, turn controller, shell state, and chrome.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { isPane, paneCommands } from "./lib/workspacePanes";
import "./styles/components/studio-shell.css";
import { CommandPalette } from "./components/CommandPalette";
import { PermissionModal } from "./components/PermissionModal";
import { RenameChatModal } from "./components/RenameChatModal";
import { SettingsModal } from "./components/SettingsModal";
import { Banners } from "./components/shell/Banners";
import { UpdateBanner } from "./components/shell/UpdateBanner";
import { ChatContextMenu } from "./components/shell/ChatContextMenu";
import { SessionSidebar } from "./components/shell/SessionSidebar";
import { StatusBar } from "./components/shell/StatusBar";
import { Titlebar } from "./components/shell/Titlebar";
import { Workspace } from "./components/shell/Workspace";
import { useChatScroll } from "./hooks/useChatScroll";
import { useChatSessions } from "./hooks/useChatSessions";
import { useComposerDrafts } from "./hooks/useComposerDrafts";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useLinkedCorpusAttachment } from "./hooks/useLinkedCorpusAttachment";
import { useResponsiveSidebar } from "./hooks/useResponsiveSidebar";
import { useStudioHome } from "./hooks/useStudioHome";
import { useShellState } from "./hooks/useShellState";
import { useTurnController } from "./hooks/useTurnController";
import {
  hostGetDurableMemory,
  hostOpenExternalUrl,
  hostSaveCompositionDraft,
  hostSetDefaultChatModel,
  hostSetModelToolsEnabled,
  hostWriteMemory,
  modelSelectionKey,
  parseModelSelectionKey,
} from "./lib/host";
import {
  buildFeedbackReport,
  feedbackDraftChatSeed,
  type FeedbackKind,
} from "./lib/errorReport";
import type { CompositionTarget } from "./components/panes/CompositionPane";
import type { PaletteItem } from "./lib/commandPalette";
import { foldPreview, nowIso } from "./lib/session";
import {
  helpOpenRequest,
  parseHelpLocator,
  subscribeHelpAcrossWindows,
  type HelpLocation,
} from "./lib/help";
import { SplashScreen } from "./components/launch/SplashScreen";
import { ContextDeskMark } from "./components/launch/ContextDeskMark";
import { IdentityPhase } from "./components/launch/IdentityPhase";
import { PreLaunchScreen } from "./components/launch/PreLaunchScreen";
import { hostSaveActiveProvider } from "./lib/host";
import { saveLastGatewayUrl } from "./lib/aiGatewayPrefs";
import {
  preflightReadiness,
  workspaceContentProven,
} from "./lib/preflightCategories";
import type { WizardApplyPayload } from "./components/settings/AiSetupWizard";
import { shouldSkipSplash } from "./components/launch/splashDuration";
import { GuidedImportWizard } from "./components/importFlow/GuidedImportWizard";
import { createTauriEngineClient } from "./lib/engine/tauriEngineClient";
import {
  WizardCatalog,
  LogTroubleshootingWizard,
  MemoryPrimerWizard,
  type WizardOutcome,
} from "./components/wizards";

const tauriEngine = createTauriEngineClient();

export function App() {
  const studioHome = useStudioHome();
  const shell = useShellState(studioHome.enabled);
  const responsiveSidebar = useResponsiveSidebar(
    studioHome.enabled ? studioHome.collapsed : shell.sidebarCollapsed,
    studioHome.enabled ? studioHome.setCollapsed : shell.setSidebarCollapsed,
    studioHome.enabled,
  );
  const setShellPane = shell.setPane;

  // Dev/screenshot: skip splash without setState during render
  useEffect(() => {
    if (
      shell.launchPhase === "splash" &&
      shouldSkipSplash(window.location.search)
    ) {
      shell.completeSplash();
    }
  }, [shell.launchPhase, shell.completeSplash]);
  // Drafts are owned above the pane switch that unmounts ChatPane, so a draft
  // belongs to its conversation and survives a trip to Help, Memory, or
  // Archive. Declared before the session store because "New chat" must know
  // whether a blank chat is holding unsent text before it reuses it.
  const drafts = useComposerDrafts();
  const sessionsApi = useChatSessions({ hasDraft: drafts.hasDraft });
  const {
    sessions,
    setSessions,
    sessionsReady,
    setActiveSessionId,
    resolvedSessionId,
    activeSession,
    messages,
    sessionId,
    openChatSessions,
    persistSession,
    upgradeTitleWithLlm,
    createSession,
    ensureActiveSession,
    applyRename,
    togglePinById,
    trashSessionById,
    openSessionById,
    setShowFullHistory,
    syncSessionsFromHost,
  } = sessionsApi;
  const { pendingSessionIds, setSessionLinkedCorpus } =
    useLinkedCorpusAttachment({
      ensureActiveSession,
      setSessions,
    });
  const linkedCorpusPending = pendingSessionIds.has(resolvedSessionId);
  const { retainSessions } = drafts;
  useEffect(() => {
    // Trashing a chat must not leave its draft behind for a recycled id.
    retainSessions(sessions.map((s) => s.id));
  }, [sessions, retainSessions]);

  const [archiveRefreshKey, setArchiveRefreshKey] = useState(0);
  const [renameTarget, setRenameTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [chatCtxMenu, setChatCtxMenu] = useState<{
    x: number;
    y: number;
    sessionId: string;
  } | null>(null);
  const chatCtxMenuTriggerRef = useRef<HTMLElement | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  /** Optional session wizards (#442) — never blocks blank new chat. */
  const [wizardCatalogOpen, setWizardCatalogOpen] = useState(false);
  const [activeWizardId, setActiveWizardId] = useState<string | null>(null);
  const [wizardSessionId, setWizardSessionId] = useState<string | null>(null);
  const [wizardSeedRequest, setWizardSeedRequest] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const helpRequestSequence = useRef(0);
  const [helpRequest, setHelpRequest] = useState<ReturnType<
    typeof helpOpenRequest
  > | null>(null);
  const openHelp = useCallback(
    (
      location: Partial<HelpLocation> & {
        query?: string;
        focusSearch?: boolean;
      } = {},
    ) => {
      helpRequestSequence.current += 1;
      setHelpRequest(
        helpOpenRequest(helpRequestSequence.current, {
          pageId: location.pageId,
          anchor: location.anchor,
          query: location.query,
          focusSearch: location.focusSearch,
        }),
      );
      setShellPane("help");
    },
    [setShellPane],
  );
  const openHelpCitation = useCallback(
    (locator: string) => {
      const location = parseHelpLocator(locator);
      if (location) openHelp(location);
    },
    [openHelp],
  );
  useEffect(
    () => subscribeHelpAcrossWindows((location) => openHelp(location)),
    [openHelp],
  );

  const compactKeep = activeSession?.compactKeepLast ?? 6;
  const showFullHistory = activeSession?.showFullHistory ?? false;
  const isFolded = !showFullHistory && messages.length > compactKeep;
  const hiddenCount = isFolded ? messages.length - compactKeep : 0;
  const visibleMessages = isFolded ? messages.slice(-compactKeep) : messages;
  const hiddenPreview = isFolded ? foldPreview(messages, compactKeep) : "";

  /**
   * Readiness for status surfaces (#746). `hasBlocking` alone is fail-only, so
   * it cannot distinguish "a provider answered" from "a provider is configured
   * and was never asked". Turn state does not change readiness.
   */
  const readiness = preflightReadiness(
    shell.preflight.items,
    shell.preflight.hasBlocking,
  );

  /**
   * Workspace-claiming starters require roots the *host* has proven resolve
   * (#539). `shell.preflight` falls back to the client mirror until the first
   * host report arrives, and that mirror reports `workspace.roots` as passing
   * from a non-empty list alone — so checking for the absence of a failure was
   * satisfied vacuously during the pending window. Require the affirmative
   * host pass instead; chat-only starters remain available throughout.
   */
  const hasAuthorizedWorkspaceContent = workspaceContentProven(
    shell.hostPreflightReport,
    shell.setup.workspaceRoots.length,
  );

  const scroll = useChatScroll(messages, sessionId, setSessions);
  const {
    chatScrollRef,
    stickToBottomRef,
    showJumpToLatest,
    hasNewResponseBelow,
    pinScrollToEnd,
    scrollChatToBottom,
    onChatScroll,
  } = scroll;

  const turn = useTurnController({
    sessionId,
    resolvedSessionId,
    sessions,
    setSessions,
    ensureActiveSession,
    setup: shell.setup,
    modelOptions: shell.modelOptions,
    defaultModelKey: shell.defaultModelKey,
    preflightBlocking: shell.preflight.hasBlocking,
    onNeedPreflight: () => shell.openSettings("health", chatScrollRef.current),
    persistSession,
    upgradeTitleWithLlm,
    pinScrollToEnd,
    refreshMemory: shell.refreshMemory,
    refreshChatModels: shell.refreshChatModels,
    setSourcePath: shell.setSourcePath,
    setSourceContent: shell.setSourceContent,
    setPaneChat: () => shell.setPane("chat"),
    triageService: tauriEngine.triage,
  });

  const effectiveModelKey = (() => {
    if (activeSession?.chatModel && activeSession.providerProfileId) {
      return modelSelectionKey(
        activeSession.providerProfileId,
        activeSession.chatModel,
      );
    }
    if (activeSession?.chatModel) {
      const hit = shell.modelOptions.find(
        (m) => m.id === activeSession.chatModel,
      );
      if (hit) return hit.selection_key;
    }
    return (
      shell.defaultModelKey ||
      shell.modelOptions.find((m) => m.is_default)?.selection_key ||
      shell.modelOptions[0]?.selection_key ||
      ""
    );
  })();
  const effectiveChatModel =
    activeSession?.chatModel ||
    parseModelSelectionKey(effectiveModelKey).modelId ||
    shell.setup.chatModel;

  const setSessionModel = (key: string) => {
    const { providerId, modelId } = parseModelSelectionKey(key);
    // Ensure a chat exists so model selection sticks before first message.
    const target = ensureActiveSession();
    const sid = target.id;
    setSessions((all) => {
      const exists = all.some((s) => s.id === sid);
      if (!exists) {
        return [
          {
            ...target,
            chatModel: modelId,
            providerProfileId: providerId,
          },
          ...all,
        ];
      }
      return all.map((s) =>
        s.id === sid
          ? { ...s, chatModel: modelId, providerProfileId: providerId }
          : s,
      );
    });
  };

  const openChatCtxMenu = (e: ReactMouseEvent, id: string) => {
    e.preventDefault();
    chatCtxMenuTriggerRef.current =
      e.currentTarget instanceof HTMLElement ? e.currentTarget : null;
    setChatCtxMenu({ x: e.clientX, y: e.clientY, sessionId: id });
  };
  const closeChatCtxMenu = useCallback(() => setChatCtxMenu(null), []);

  const ctxTarget = chatCtxMenu
    ? sessions.find((s) => s.id === chatCtxMenu.sessionId)
    : null;

  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  const switchSessionByDelta = useCallback(
    (delta: number) => {
      if (openChatSessions.length === 0) return;
      const idx = Math.max(
        0,
        openChatSessions.findIndex((s) => s.id === resolvedSessionId),
      );
      const next =
        (idx + delta + openChatSessions.length) % openChatSessions.length;
      setActiveSessionId(openChatSessions[next]!.id);
      shell.setPane("chat");
    },
    [openChatSessions, resolvedSessionId, setActiveSessionId, shell],
  );

  const startWizard = useCallback(
    (wizardId: string) => {
      const session = ensureActiveSession();
      setWizardCatalogOpen(false);
      setWizardSessionId(session.id);
      setActiveWizardId(wizardId);
      shell.setPane("chat");
    },
    [ensureActiveSession, shell],
  );

  const onWizardComplete = useCallback(
    (outcome: WizardOutcome) => {
      setActiveWizardId(null);
      setWizardSessionId(null);
      if (outcome.skillPinId && outcome.sessionId) {
        setSessions((all) => {
          const next = all.map((s) =>
            s.id === outcome.sessionId
              ? {
                  ...s,
                  pinnedSkillId: outcome.skillPinId,
                  updatedAt: nowIso(),
                }
              : s,
          );
          const cur = next.find((s) => s.id === outcome.sessionId);
          if (cur) void persistSession(cur);
          return next;
        });
      }
      if (outcome.composerSeed) {
        setWizardSeedRequest({ id: Date.now(), text: outcome.composerSeed });
      }
      if (outcome.openPane === "memory") {
        shell.setPane("memory");
      } else if (outcome.openPane === "logs") {
        shell.setPane("logs");
      } else if (outcome.openPane === "help") {
        openHelp({ pageId: outcome.helpPageId ?? "product-overview" });
      } else {
        shell.setPane("chat");
      }
    },
    [openHelp, persistSession, setSessions, shell],
  );

  const paletteItems: PaletteItem[] = useMemo(() => {
    const actions: PaletteItem[] = [
      {
        id: "action:new-chat",
        label: "New chat",
        keywords: ["create", "n", "blank"],
        group: "action",
      },
      {
        id: "action:guided-setup",
        label: "Guided setup…",
        keywords: ["wizard", "log", "troubleshoot", "guided"],
        group: "action",
      },
      {
        id: "action:wizard-log",
        label: "Log troubleshooting wizard",
        keywords: ["logs", "ingest", "triage", "incident"],
        group: "action",
      },
      {
        id: "action:settings",
        label: "Open Settings",
        keywords: [",", "health"],
        group: "action",
      },
      {
        id: "action:open-help",
        label: "Open Help",
        keywords: ["documentation", "guide", "support", "shortcut"],
        group: "action",
      },
      {
        id: "action:search-help",
        label: "Search Help…",
        keywords: ["documentation", "find", "guide", "support"],
        group: "action",
      },
      {
        id: "action:rename",
        label: "Rename current chat",
        keywords: ["f2"],
        group: "action",
      },
      {
        id: "action:archive",
        label: "Open archive",
        group: "action",
      },
      {
        id: "action:report-bug",
        label: "Report a bug…",
        keywords: ["github", "issue", "feedback", "error"],
        group: "action",
      },
      {
        id: "action:request-feature",
        label: "Request a feature…",
        keywords: ["github", "issue", "enhancement", "feedback", "wish"],
        group: "action",
      },
      {
        id: "action:send-feedback",
        label: "Send feedback…",
        keywords: ["github", "issue", "comment"],
        group: "action",
      },
      {
        id: "action:draft-feature-chat",
        label: "Draft feature request with AI…",
        keywords: ["github", "issue", "llm", "draft"],
        group: "action",
      },
    ];
    const sessionItems: PaletteItem[] = openChatSessions.map((s) => ({
      id: `session:${s.id}`,
      label: s.title,
      detail: s.pinned ? "pinned" : undefined,
      group: "session" as const,
    }));
    return [...actions, ...paneCommands, ...sessionItems];
  }, [openChatSessions]);

  const onPaletteSelect = useCallback(
    (id: string) => {
      setPaletteOpen(false);
      if (id.startsWith("pane:")) {
        const pane = id.slice(5);
        if (isPane(pane)) shell.setPane(pane);
        return;
      }
      if (id === "action:new-chat") {
        createSession();
        shell.setPane("chat");
        return;
      }
      if (id === "action:guided-setup") {
        ensureActiveSession();
        setWizardCatalogOpen(true);
        shell.setPane("chat");
        return;
      }
      if (id === "action:wizard-log") {
        startWizard("log-troubleshooting");
        return;
      }
      if (id === "action:settings") {
        shell.openSettings("health", chatScrollRef.current);
        return;
      }
      if (id === "action:open-help") {
        openHelp({ pageId: "product-overview" });
        return;
      }
      if (id === "action:search-help") {
        openHelp({ focusSearch: true });
        return;
      }
      if (id === "action:rename" && activeSession) {
        setRenameTarget({ id: activeSession.id, title: activeSession.title });
        return;
      }
      if (id === "action:archive") {
        shell.setPane("archive");
        return;
      }
      const openFeedback = async (kind: FeedbackKind) => {
        const summary =
          kind === "feature"
            ? "Feature idea"
            : kind === "feedback"
              ? "Product feedback"
              : "Something went wrong";
        const report = buildFeedbackReport({
          kind,
          summary,
          detail:
            "Describe what you wanted, what happened, and any redacted diagnostics you can paste.",
          appVersion: shell.branding.version,
          channel: shell.branding.channel,
          gitSha: shell.branding.git_sha ?? undefined,
          identityLine: shell.branding.identity_line,
        });
        try {
          await navigator.clipboard.writeText(report.reportMarkdown);
        } catch {
          /* clipboard may be denied */
        }
        try {
          await hostOpenExternalUrl(report.githubNewIssueUrl);
        } catch {
          try {
            await hostOpenExternalUrl(
              "https://github.com/chriscase/ContextDesk/issues/new",
            );
          } catch {
            /* user can paste from clipboard */
          }
        }
      };
      if (id === "action:report-bug") {
        void openFeedback("bug");
        return;
      }
      if (id === "action:request-feature") {
        void openFeedback("feature");
        return;
      }
      if (id === "action:send-feedback") {
        void openFeedback("feedback");
        return;
      }
      if (id === "action:draft-feature-chat") {
        ensureActiveSession();
        shell.setPane("chat");
        setWizardSeedRequest({
          id: Date.now(),
          text: feedbackDraftChatSeed("feature"),
        });
        return;
      }
      if (id.startsWith("session:")) {
        const sid = id.slice("session:".length);
        setActiveSessionId(sid);
        shell.setPane("chat");
      }
    },
    [
      createSession,
      shell,
      chatScrollRef,
      activeSession,
      setActiveSessionId,
      ensureActiveSession,
      startWizard,
      openHelp,
    ],
  );

  useKeyboardShortcuts({
    onNewChat: () => {
      createSession();
      shell.setPane("chat");
    },
    onOpenPalette: openPalette,
    onOpenHelp: () => openHelp({ pageId: "product-overview" }),
    onOpenSettings: () => shell.openSettings("health", chatScrollRef.current),
    onPrevSession: () => switchSessionByDelta(-1),
    onNextSession: () => switchSessionByDelta(1),
    onSessionByIndex: (i) => {
      const s = openChatSessions[i];
      if (s) {
        setActiveSessionId(s.id);
        shell.setPane("chat");
      }
    },
    onRenameActive: () => {
      if (activeSession) {
        setRenameTarget({ id: activeSession.id, title: activeSession.title });
      }
    },
    onEscape: closePalette,
    paletteOpen,
    settingsOpen: shell.settingsOpen,
    permissionOpen: Boolean(turn.permission),
    modalOpen:
      paletteOpen ||
      shell.settingsOpen ||
      Boolean(turn.permission) ||
      wizardCatalogOpen ||
      Boolean(activeWizardId) ||
      Boolean(renameTarget),
  });

  const applyAiFromLaunch = async (payload: WizardApplyPayload) => {
    const key = payload.apiKey ?? "";
    let next = { ...shell.setup, ...payload.setup };
    if (
      next.providerKind === "openai_compatible" ||
      next.providerKind === "anthropic"
    ) {
      saveLastGatewayUrl(next.baseUrl);
    }
    if (next.providerKind !== "none") {
      try {
        const saved = await hostSaveActiveProvider({
          kind: next.providerKind,
          baseUrl: next.baseUrl,
          chatModel: next.chatModel,
          label: next.providerLabel ?? undefined,
          apiKey:
            next.providerKind === "xai_grok_build"
              ? undefined
              : key.trim() || undefined,
          apiKeyFile:
            next.providerKind === "xai_grok_build"
              ? undefined
              : next.apiKeyFilePath?.trim() || undefined,
          localOnly:
            next.providerKind === "xai_grok_build"
              ? false
              : (next.localOnly ?? next.providerKind === "ollama"),
          toolsEnabled: next.toolsEnabled,
        });
        if (saved) {
          next = {
            ...next,
            hasApiKey: saved.has_key,
            apiKeyFilePath: saved.api_key_file_path ?? undefined,
            baseUrl: saved.base_url,
            chatModel: saved.chat_model,
            providerLabel: saved.label,
            toolsEnabled: saved.tools_enabled ?? next.toolsEnabled ?? true,
          };
        }
      } catch {
        /* host may be browser stub */
      }
    }
    shell.onSaveSetup(next);
    await shell.refreshHostPreflight();
  };

  if (shell.launchPhase === "splash") {
    if (shouldSkipSplash(window.location.search)) {
      return (
        <div className="launch-root" aria-busy>
          <IdentityPhase onSelected={() => shell.completeIdentity()} auto />
        </div>
      );
    }
    return (
      <SplashScreen
        icon={<ContextDeskMark size={120} />}
        title={shell.branding.name}
        tagline={shell.branding.tagline || "Your workspace, remembered."}
        company="Open source"
        accentColor="#4a9eff"
        onComplete={shell.completeSplash}
      />
    );
  }

  if (shell.launchPhase === "identity") {
    return (
      <div className="launch-root">
        <IdentityPhase onSelected={() => shell.completeIdentity()} auto />
      </div>
    );
  }

  if (shell.launchPhase === "prelaunch") {
    if (shell.settingsOpen) {
      return (
        <div className="app-shell">
          <SettingsModal
            open
            initialSection={shell.settingsSection}
            setup={shell.setup}
            theme={shell.theme}
            onThemeChange={shell.setTheme}
            uiScale={shell.uiScale}
            onUiScaleChange={shell.setUiScale}
            studioHome={studioHome}
            onClose={() => shell.closeSettings(() => {})}
            onSaveSetup={shell.onSaveSetup}
            onRecheckHost={shell.refreshHostPreflight}
            onCurationChanged={() =>
              // Keep the conversation's own model listed even if it was just
              // curated away, so the picker never silently shows a different one.
              shell.refreshChatModels(
                effectiveModelKey ? [effectiveModelKey] : undefined,
              )
            }
            onModelReadinessChanged={shell.updateModelReadiness}
            hostReport={shell.hostPreflightReport}
          />
        </div>
      );
    }
    return (
      <PreLaunchScreen
        studioHome={studioHome}
        productName={shell.branding.name}
        tagline={
          shell.branding.tagline ||
          "Find, synthesize, remember — without config files."
        }
        setup={shell.setup}
        preflight={shell.preflight}
        onSaveSetup={shell.onSaveSetup}
        onApplyAi={applyAiFromLaunch}
        onRecheck={shell.refreshHostPreflight}
        onEnterApp={(options) => {
          if (options?.openLogs) shell.setPane("logs");
          shell.enterAppFromPrelaunch();
        }}
        onOpenSettings={(sec) =>
          shell.openSettings(
            (sec as "workspace" | "ai" | "connectors" | "health") || "health",
          )
        }
      />
    );
  }

  return (
    <div className="app-shell">
      {shell.settingsOpen ? (
        <SettingsModal
          open={shell.settingsOpen}
          initialSection={shell.settingsSection}
          setup={shell.setup}
          theme={shell.theme}
          onThemeChange={shell.setTheme}
          uiScale={shell.uiScale}
          onUiScaleChange={shell.setUiScale}
          studioHome={studioHome}
          onClose={() =>
            shell.closeSettings((top) => {
              const el = chatScrollRef.current;
              if (!el) return;
              el.scrollTop = top;
              stickToBottomRef.current =
                el.scrollHeight - el.scrollTop - el.clientHeight <= 80;
            })
          }
          onSaveSetup={shell.onSaveSetup}
          onRecheckHost={shell.refreshHostPreflight}
          onModelReadinessChanged={shell.updateModelReadiness}
          hostReport={shell.hostPreflightReport}
          onOpenHelp={(pageId) => {
            shell.closeSettings(() => {});
            openHelp({ pageId });
          }}
        />
      ) : (
        <div className={studioHome.enabled ? "app-chrome studio-desk studio-shell" : "app-chrome"}>
          <Titlebar
            onOpenPalette={studioHome.enabled ? openPalette : undefined}
            workspaceName={studioHome.enabled && hasAuthorizedWorkspaceContent ? shell.setup.workspaceName ?? undefined : undefined}
            productName={shell.branding.name}
            scopeLabel={shell.scopeLabel}
            egressLabel={shell.egressLabel}
            localOnly={shell.localOnly}
            hasWorkspace={shell.setup.workspaceRoots.length > 0}
            theme={shell.theme}
            onOpenWorkspace={() =>
              shell.openSettings("workspace", chatScrollRef.current)
            }
            onOpenAi={() => shell.openSettings("ai", chatScrollRef.current)}
            onOpenSettings={() =>
              shell.openSettings("health", chatScrollRef.current)
            }
            onThemeChange={shell.setTheme}
          />
          <UpdateBanner branding={shell.branding} />
          <Banners
            setupIncomplete={shell.preflight.hasBlocking}
            dismissedBanner={shell.dismissedBanner}
            agentError={turn.agentError}
            appVersion={shell.branding.version}
            channel={shell.branding.channel}
            gitSha={shell.branding.git_sha}
            identityLine={shell.branding.identity_line}
            onOpenPreflight={() =>
              shell.openSettings("health", chatScrollRef.current)
            }
            onDismissSetup={shell.dismissSetupPrompt}
            onDismissError={() => turn.setAgentError(null)}
          />
          <div className="app-body">
            <div
              className="main"
              data-sidebar-collapsed={
                responsiveSidebar.collapsed ? "true" : undefined
              }
            >
              <SessionSidebar
                studio={studioHome.enabled ? {
                  pane: shell.pane,
                  home: !activeSession?.linkedCorpusId && messages.length === 0,
                  narrow: responsiveSidebar.narrow,
                  onDismiss: responsiveSidebar.dismissNarrow,
                  onPaneChange: shell.setPane,
                  onSettings: (section) => shell.openSettings(section, chatScrollRef.current),
                } : undefined}
                sessionsReady={sessionsReady}
                openChatSessions={openChatSessions}
                activeSessionId={resolvedSessionId}
                sidebarW={shell.sidebarW}
                collapsed={responsiveSidebar.collapsed}
                onCreate={() => {
                  createSession();
                  shell.setPane("chat");
                  responsiveSidebar.dismissNarrow();
                }}
                onSelect={(id) => {
                  setActiveSessionId(id);
                  shell.setPane("chat");
                  responsiveSidebar.dismissNarrow();
                }}
                onContextMenu={openChatCtxMenu}
                onResizeStart={(e) => {
                  e.preventDefault();
                  shell.sidebarDragging.current = true;
                  document.body.style.cursor = "col-resize";
                  document.body.style.userSelect = "none";
                }}
                onResizeKey={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    shell.setSidebarW((w) => Math.max(shell.sidebarMin, w - 16));
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    shell.setSidebarW((w) => Math.min(420, w + 16));
                  }
                }}
                onOpenArchive={() => {
                  shell.setPane("archive");
                  responsiveSidebar.dismissNarrow();
                }}
                onToggleCollapsed={responsiveSidebar.toggle}
                archiveActive={shell.pane === "archive"}
              />
              <Workspace
                tabsInSidebar={studioHome.enabled}
                pane={shell.pane}
                onPaneChange={shell.setPane}
                archive={{
                  studio: studioHome.enabled,
                  busy: turn.busy,
                  onOpenSkills: () => shell.openSettings("skills", chatScrollRef.current),
                  refreshKey: archiveRefreshKey,
                  activeSessionId: resolvedSessionId,
                  onOpenSession: (id, checkedSession) => {
                    void openSessionById(id, checkedSession);
                    shell.setPane("chat");
                  },
                  onSessionsChanged: () => {
                    setArchiveRefreshKey((n) => n + 1);
                    void syncSessionsFromHost();
                  },
                }}
                chat={{
                  branding: shell.branding,
                  onStudioMemorySaved: shell.refreshMemory,
                  studioWorkspaceRoots: shell.setup.workspaceRoots,
                  studioHome: studioHome.enabled
                    ? {
                        workspaceName: hasAuthorizedWorkspaceContent
                          ? shell.setup.workspaceName
                          : null,
                        hasRoots: shell.setup.workspaceRoots.length > 0,
                        hasHostReport: shell.hostPreflightReport != null,
                        sessionsReady,
                        onSelectSession: setActiveSessionId,
                        onOpenLogs: () => shell.setPane("logs"),
                      }
                    : undefined,
                  openChatSessions,
                  resolvedSessionId,
                  messages,
                  visibleMessages,
                  isFolded,
                  hiddenCount,
                  compactKeep,
                  hiddenPreview,
                  showFullHistory,
                  setShowFullHistory,
                  openChatCtxMenu,
                  createSession: () => {
                    createSession();
                  },
                  onOpenGuidedSetup: () => {
                    ensureActiveSession();
                    setWizardCatalogOpen(true);
                  },
                  onStartWizard: (wizardId: string) => {
                    startWizard(wizardId);
                  },
                  hasAuthorizedWorkspaceContent,
                  externalSeedRequest: wizardSeedRequest,
                  // Before a session id exists there is nowhere to key a draft,
                  // and a controlled empty string would swallow every
                  // keystroke — fall back to the composer's own state.
                  draft: resolvedSessionId
                    ? drafts.draftFor(resolvedSessionId)
                    : undefined,
                  onDraftChange: resolvedSessionId
                    ? (text: string) => drafts.setDraft(resolvedSessionId, text)
                    : undefined,
                  onSeedConsumed: (seedId: number) => {
                    // Retire the wizard seed so a later ChatPane remount cannot
                    // replay it over the user's draft, or into another chat.
                    setWizardSeedRequest((cur) =>
                      cur?.id === seedId ? null : cur,
                    );
                  },
                  onRetryModelTools: async (model) => {
                    // Clear the learned rejection for this exact pair, then
                    // re-list so the picker reflects measured truth again.
                    try {
                      await hostSetModelToolsEnabled({
                        providerId: model.provider_id,
                        modelId: model.id,
                        toolsEnabled: true,
                      });
                      await shell.refreshChatModels();
                    } catch (error) {
                      turn.setAgentError(
                        `Could not re-enable tools for ${model.provider_label} · ${model.label}: ${
                          error instanceof Error ? error.message : String(error)
                        }`,
                      );
                    }
                  },
                  setPane: (p) => shell.setPane(p),
                  chatScrollRef,
                  onChatScroll,
                  showJumpToLatest,
                  hasNewResponseBelow,
                  scrollChatToBottom,
                  busy: turn.busy,
                  turnStartedAt: turn.turnStartedAt,
                  effectiveChatModel,
                  effectiveModelKey,
                  modelOptions: shell.modelOptions,
                  setSessionModel,
                  setAppDefaultModel: (k) => {
                    void hostSetDefaultChatModel(k).then(() =>
                      shell.setDefaultModelKey(k),
                    );
                  },
                  onSubmit: turn.startTurn,
                  onStop: turn.stopTurn,
                  preflightBlocking: shell.preflight.hasBlocking,
                  providerUnverified: readiness === "unverified",
                  openSettings: (s) =>
                    shell.openSettings(s ?? "health", chatScrollRef.current),
                  setSourcePath: shell.setSourcePath,
                  setSourceContent: shell.setSourceContent,
                  pinnedSkillId: activeSession?.pinnedSkillId ?? null,
                  linkedCorpusId: activeSession?.linkedCorpusId ?? null,
                  contextMutationPending: linkedCorpusPending,
                  onLinkedCorpusChange: setSessionLinkedCorpus,
                  onPinnedSkillChange: (skillId) => {
                    if (!resolvedSessionId) return;
                    setSessions((all) => {
                      const next = all.map((s) =>
                        s.id === resolvedSessionId
                          ? {
                              ...s,
                              pinnedSkillId: skillId,
                              updatedAt: nowIso(),
                            }
                          : s,
                      );
                      const cur = next.find((s) => s.id === resolvedSessionId);
                      if (cur) void persistSession(cur);
                      return next;
                    });
                  },
                  setMemoryPath: shell.setMemoryPath,
                  openCompositionFromMemoryId: (sourceId) => {
                    const id = sourceId.replace(/^memory:/, "");
                    void hostGetDurableMemory(id).then((m) => {
                      if (!m) {
                        shell.setMemoryPath(sourceId);
                        shell.setPane("memory");
                        return;
                      }
                      shell.openComposition({
                        kind: "memory",
                        id: m.id,
                        sourceId: m.source_id,
                        title: m.title,
                        body: m.content,
                        memKind: m.kind,
                        scope: m.scope,
                        status: m.status,
                      });
                    });
                  },
                  onOpenHelpCitation: openHelpCitation,
                }}
                memory={{
                  docs: shell.memoryDocs,
                  activePath: shell.memoryPath,
                  onSelect: shell.setMemoryPath,
                  onCreateHint: () => void shell.refreshMemory(),
                  onFilterChange: (opts) =>
                    void shell.refreshMemory({
                      kind: opts.kind,
                      includeSuperseded: opts.includeSuperseded,
                    }),
                  onCompose: (doc) => shell.openCompositionFromMemoryDoc(doc),
                  onSave: (path, body) => {
                    if (path.startsWith("memory:")) {
                      return;
                    }
                    const title =
                      shell.memoryDocs.find((d) => d.path === path)?.title ??
                      "Note";
                    const base =
                      path.split(/[/\\]/).pop()?.replace(/\.md$/i, "") ??
                      "note";
                    void hostWriteMemory(base, title, body)
                      .then(() => shell.refreshMemory())
                      .catch((err) =>
                        turn.setAgentError(
                          err instanceof Error ? err.message : String(err),
                        ),
                      );
                  },
                }}
                compose={{
                  target: shell.composition,
                  onChangeTarget: shell.setComposition,
                  busy: shell.composeBusy,
                  note: shell.composeNote,
                  onOpenMemory: (sourceId) => {
                    shell.setMemoryPath(sourceId);
                    shell.setPane("memory");
                  },
                  onBrowseMemory: () => {
                    shell.setPane("memory");
                  },
                  onSave: async (t: CompositionTarget) => {
                    shell.setComposeBusy(true);
                    shell.setComposeNote(null);
                    try {
                      if (t.kind === "file") {
                        const base =
                          t.path.split(/[/\\]/).pop()?.replace(/\.md$/i, "") ??
                          "note";
                        await hostWriteMemory(base, t.title, t.body);
                        shell.setComposeNote("Saved workspace file.");
                        void shell.refreshMemory();
                        return;
                      }
                      const saved = await hostSaveCompositionDraft({
                        content: t.body,
                        title: t.title,
                        kind:
                          t.kind === "memory"
                            ? t.memKind
                            : (t.memKind ?? "project_note"),
                        scope: t.kind === "memory" ? t.scope : "workspace",
                        supersedeId: t.kind === "memory" ? t.id : null,
                      });
                      shell.setComposition({
                        kind: "memory",
                        id: saved.id,
                        sourceId: saved.source_id,
                        title: saved.title,
                        body: saved.content,
                        memKind: saved.kind,
                        scope: saved.scope,
                        status: saved.status,
                      });
                      shell.setComposeNote(
                        t.kind === "scratch"
                          ? "Saved as durable memory."
                          : "Saved (superseded prior revision).",
                      );
                      void shell.refreshMemory();
                    } catch (err) {
                      shell.setComposeNote(
                        err instanceof Error ? err.message : String(err),
                      );
                      throw err;
                    } finally {
                      shell.setComposeBusy(false);
                    }
                  },
                }}
                source={{
                  path: shell.sourcePath,
                  content: shell.sourceContent,
                }}
                todosKey={sessionId ? `cd-todos-${sessionId}` : null}
                helpRequest={helpRequest}
                onOpenHelp={(pageId) => openHelp({ pageId })}
              />
            </div>
          </div>
          <StatusBar
            busy={turn.busy}
            readiness={readiness}
            scopeLabel={shell.scopeLabel}
            egressLabel={shell.egressLabel}
            onOpenPreflight={() =>
              shell.openSettings("health", chatScrollRef.current)
            }
            onOpenWorkspace={() =>
              shell.openSettings("workspace", chatScrollRef.current)
            }
            onOpenAi={() => shell.openSettings("ai", chatScrollRef.current)}
          />
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        items={paletteItems}
        onClose={closePalette}
        onSelect={onPaletteSelect}
      />
      <WizardCatalog
        open={wizardCatalogOpen}
        onClose={() => setWizardCatalogOpen(false)}
        onSelect={(id) => startWizard(id)}
      />
      {activeWizardId === "log-troubleshooting" &&
      (wizardSessionId || resolvedSessionId) ? (
        <LogTroubleshootingWizard
          sessionId={wizardSessionId ?? resolvedSessionId}
          onCancel={() => {
            setActiveWizardId(null);
            setWizardSessionId(null);
          }}
          onComplete={onWizardComplete}
          helpAvailable
          onLearnMore={(pageId) => {
            setActiveWizardId(null);
            setWizardSessionId(null);
            openHelp({ pageId });
          }}
        />
      ) : null}
      {activeWizardId === "log-import" ? (
        <GuidedImportWizard
          engine={tauriEngine}
          onCancel={() => {
            setActiveWizardId(null);
            setWizardSessionId(null);
          }}
          onComplete={() => {
            setActiveWizardId(null);
            setWizardSessionId(null);
          }}
          helpAvailable
          onLearnMore={(pageId) => {
            setActiveWizardId(null);
            setWizardSessionId(null);
            openHelp({ pageId });
          }}
        />
      ) : null}
      {activeWizardId === "memory-primer" &&
      (wizardSessionId || resolvedSessionId) ? (
        <MemoryPrimerWizard
          sessionId={wizardSessionId ?? resolvedSessionId}
          onCancel={() => {
            setActiveWizardId(null);
            setWizardSessionId(null);
          }}
          onComplete={onWizardComplete}
          helpAvailable
          onLearnMore={(pageId) => {
            setActiveWizardId(null);
            setWizardSessionId(null);
            openHelp({ pageId });
          }}
        />
      ) : null}
      <PermissionModal
        prompt={turn.permission}
        onRespond={turn.respondPermission}
      />
      <RenameChatModal
        open={Boolean(renameTarget)}
        initialTitle={renameTarget?.title ?? ""}
        onCancel={() => setRenameTarget(null)}
        onConfirm={(t) => {
          if (renameTarget) void applyRename(renameTarget.id, t);
          setRenameTarget(null);
        }}
      />
      {chatCtxMenu && ctxTarget ? (
        <ChatContextMenu
          x={chatCtxMenu.x}
          y={chatCtxMenu.y}
          target={ctxTarget}
          origin={chatCtxMenuTriggerRef.current}
          onDismiss={closeChatCtxMenu}
          onOpen={() => {
            setChatCtxMenu(null);
            setActiveSessionId(ctxTarget.id);
            shell.setPane("chat");
          }}
          onRename={() => {
            setChatCtxMenu(null);
            setRenameTarget({ id: ctxTarget.id, title: ctxTarget.title });
          }}
          onTogglePin={() => {
            setChatCtxMenu(null);
            void togglePinById(ctxTarget.id);
          }}
          onArchive={() => {
            setChatCtxMenu(null);
            shell.setPane("archive");
          }}
          onTrash={() => {
            setChatCtxMenu(null);
            void trashSessionById(ctxTarget.id);
          }}
        />
      ) : null}
    </div>
  );
}
