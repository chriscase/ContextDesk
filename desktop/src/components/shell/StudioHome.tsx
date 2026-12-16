import { useEffect, useState } from "react";
import {
  IconConnectors,
  IconModules,
  IconSkills,
  IconChat,
  IconChevronRight,
  IconLogExplorer,
  IconPreflight,
  IconWorkspace,
} from "../icons";
import type { ChatPaneProps, Starter } from "./ChatPane";
import "../../styles/studio-tokens.css";
import "../../styles/components/studio-home.css";

export type StudioHomeOptions = {
  workspaceName: string | null;
  hasRoots: boolean;
  hasHostReport: boolean;
  sessionsReady: boolean;
  onSelectSession: (id: string) => void;
  onOpenLogs: () => void;
};

type IndexSummary = {
  phase: "idle" | "indexing" | "ready" | "error";
  scanned: number;
  truncated: boolean;
  bytes_capped: boolean;
};

type Props = {
  readIndex: () => Promise<IndexSummary | null>;
  options: StudioHomeOptions;
  chat: Pick<
    ChatPaneProps,
    | "openChatSessions"
    | "resolvedSessionId"
    | "hasAuthorizedWorkspaceContent"
    | "preflightBlocking"
    | "providerUnverified"
    | "contextMutationPending"
    | "busy"
    | "draft"
    | "openSettings"
    | "setPane"
    | "onOpenGuidedSetup"
  >;
  logCount: number | null | undefined;
  starters: Starter[];
  fillStarter: (prompt: string) => void;
};

/** Refresh only while the host reports active indexing, one local read at a time. */
function IndexSnapshot({ readIndex }: Pick<Props, "readIndex">) {
  const [status, setStatus] = useState<IndexSummary | null>();
  useEffect(() => {
    let current = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      const snapshot = await readIndex().catch(() => null);
      if (!current) return;
      setStatus(snapshot);
      if (snapshot?.phase === "indexing") {
        retry = setTimeout(refresh, 2_000);
      }
    }
    void refresh();
    return () => {
      current = false;
      clearTimeout(retry);
    };
  }, [readIndex]);
  if (status === undefined) return "Checking index…";
  if (!status || status.phase === "error") return "Index status unavailable";
  if (status.phase === "idle") return "Index idle";
  const label =
    status.phase === "indexing"
      ? "Indexing"
      : status.truncated || status.bytes_capped
        ? "Partial index"
        : "Indexed";
  return `${label} · ${status.scanned.toLocaleString()} scanned`;
}

export function StudioWelcome({ options, chat }: Pick<Props, "options" | "chat">) {
  const authorized = chat.hasAuthorizedWorkspaceContent;
  return (
    <div className="studio-home__hero">
      {authorized && options.workspaceName && (
        <span className="studio-home__eyebrow">{options.workspaceName}</span>
      )}
      <h2>{chat.preflightBlocking ? "Explore your local workspace" : "What would you like to explore?"}</h2>
      {chat.preflightBlocking ? (
        <p role="status">Browse chats or import logs. Complete setup to send a message.</p>
      ) : chat.providerUnverified ? (
        <p role="status">Provider not verified. Test it now or try sending a message.</p>
      ) : (
        <p>{authorized ? "Ask about your workspace or add context to this chat." : "Ask a question or add files and notes to this chat."}</p>
      )}
    </div>
  );
}

export function StudioHome({
  options,
  chat,
  readIndex,
  logCount,
  starters,
  fillStarter,
}: Props) {
  const {
    hasAuthorizedWorkspaceContent: authorized,
    preflightBlocking: blocked,
    providerUnverified: unverified,
    openSettings,
    onOpenGuidedSetup,
  } = chat;
  const recent = options.sessionsReady
    ? chat.openChatSessions
        .filter(
          (s) =>
            s.id !== chat.resolvedSessionId &&
            !s.archived &&
            !s.trashed &&
            (s.messages.length > 0 || s.linkedCorpusId),
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 3)
    : [];
  const pause = chat.busy || chat.contextMutationPending || !chat.resolvedSessionId;

  return (
      <div className="studio-home__content">
        {!blocked ? (
          <div role="group" aria-label="Starter prompts" className="studio-home__prompts">
            {starters.map((starter) => (
              <button
                type="button"
                key={starter.label}
                title={chat.draft ? "Clear your draft to use a starter" : starter.prompt}
                aria-label={`${starter.label}, fill the composer for review`}
                disabled={pause || Boolean(chat.draft)}
                onClick={() => fillStarter(starter.prompt)}
              >
                {starter.label}
              </button>
            ))}
            {onOpenGuidedSetup ? (
              <button
                type="button"
                className="studio-home__link"
                disabled={pause || Boolean(chat.draft)}
                onClick={onOpenGuidedSetup}
              >
                Guided workflows <IconChevronRight />
              </button>
            ) : null}
          </div>
        ) : null}

        <section className="studio-home__recent" aria-labelledby="home-recent-heading">
          <div>
            <h3 id="home-recent-heading">Recent work</h3>
            <button type="button" className="studio-home__link" onClick={() => chat.setPane("archive")}>
              Browse archive <IconChevronRight />
            </button>
          </div>
          <div className="studio-home__cards">
          {recent.length ? (
            recent.map((session) => {
              const date = new Date(session.updatedAt);
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => options.onSelectSession(session.id)}
                >
                  <span className="studio-home__kind">
                    {session.linkedCorpusId ? <><IconLogExplorer />Log chat</> : <><IconChat />Chat</>}
                  </span>
                  <strong>{session.title}</strong>
                  {Number.isFinite(date.getTime()) ? (
                    <time dateTime={session.updatedAt}>{date.toLocaleDateString()}</time>
                  ) : null}

                </button>
              );
            })
          ) : (
            <p>{options.sessionsReady ? "Your recent conversations will appear here." : "Loading conversations…"}</p>
          )}
          </div>
        </section>
        <div className="studio-home__overview">
        <section aria-label="Workspace tools" className="studio-home__tools">
          <h3>Workspace</h3>
          <button type="button" onClick={() => openSettings("workspace")}>
            <IconWorkspace />
            <span>
              <strong>{options.hasRoots ? "Workspace folders" : "Add a folder"}</strong>
              <span>
                {authorized ? (
                  <IndexSnapshot key={options.workspaceName} readIndex={readIndex} />
                ) : options.hasRoots ? (
                  "Access not verified"
                ) : (
                  "Choose local files"
                )}
              </span>
            </span>
            <IconChevronRight />
          </button>
          <button type="button" className="studio-home__logs" onClick={options.onOpenLogs}>
            <IconLogExplorer />
            <span>
              <strong>Log Explorer</strong>
              <span>
                {logCount
                  ? `${logCount.toLocaleString()} imported ${logCount === 1 ? "collection" : "collections"}`
                  : "Import or browse logs"}
              </span>
            </span>
            <IconChevronRight />
          </button>
          <button
            type="button"
            className={blocked || unverified ? "studio-home__warning" : undefined}
            onClick={() => openSettings(!blocked && unverified ? "ai" : "health")}
          >
            <IconPreflight />
            <span>
              <strong>{blocked ? "Fix setup issues" : unverified ? "Test connection" : "Setup checks"}</strong>
              <span>
                {blocked
                  ? "Setup incomplete"
                  : unverified
                    ? "Provider not verified"
                    : options.hasHostReport
                      ? "Review last report"
                      : "Awaiting host report"}
              </span>
            </span>
            <IconChevronRight />
          </button>
        </section>

        <section aria-label="Knowledge library" className="studio-home__tools">
          <h3>Library</h3>
          <button type="button" onClick={() => openSettings("connectors")}>
            <IconConnectors />
            <span><strong>Sources</strong><span>Manage connections and access</span></span>
            <IconChevronRight />
          </button>
          <button type="button" onClick={() => chat.setPane("memory")}>
            <IconModules />
            <span><strong>Memory</strong><span>Review saved knowledge</span></span>
            <IconChevronRight />
          </button>
          <button type="button" onClick={() => openSettings("skills")}>
            <IconSkills />
            <span><strong>Skills</strong><span>Manage reusable instructions</span></span>
            <IconChevronRight />
          </button>
        </section>
        </div>
      </div>
  );
}
