import { memo, useEffect, useId, useState } from "react";
import {
  IconAi,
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

// A static, theme-aware contour drawing. No canvas, motion or remote assets.
const Landscape = memo(function Landscape() {
  const gradient = useId();
  return (
    <svg
      className="studio-home__landscape"
      viewBox="0 0 560 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient}>
          <stop stopColor="var(--studio-accent)" stopOpacity="0" />
          <stop offset=".38" stopColor="var(--studio-accent)" />
          <stop offset=".81" stopColor="var(--studio-blue)" />
          <stop offset="1" stopColor="var(--studio-green)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${gradient})`}>
        {Array.from({ length: 32 }, (_, i) => (
          <path
            key={i}
            opacity={(1 - i / 32) * 0.9}
            strokeWidth={i % 5 ? 0.65 : 1.3}
            strokeDasharray={i % 5 ? "1 2" : undefined}
            d={`M0 125 C135 150 236 ${145 - i} 308 ${73 + i * 2}
              S${395 + 2 * i} ${15 + i * 2} 453 ${55 + i * 2.6}
              S514 ${99 + i} 568 ${44 - i}
              M0 92 C70 82 159 ${43 + i} 251 ${94 + i}
              S${348 + 3 * i} ${88 + i * 2} 415 ${77 + i * 2}
              S534 ${70 - i} 568 ${116 - i}`}
          />
        ))}
      </g>
    </svg>
  );
});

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
    <div
      id="session-panel-chat"
      className="studio-desk studio-home"
      role="region"
      aria-label="Workspace Home"
      tabIndex={0}
    >
      <div className="studio-home__content">
        <div className="studio-home__hero">
          <Landscape />
          <div className="studio-home__eyebrow">
            <IconAi />
            {authorized && options.workspaceName ? options.workspaceName : "Workspace Home"}
          </div>
          <h3>{blocked ? "Explore your local workspace" : "What would you like to explore?"}</h3>
          {blocked ? (
            <p role="status">
              Browse chats or import logs. Complete setup to send a message.
            </p>
          ) : unverified ? (
            <p role="status">
              Provider not verified. Test it now or try sending a message.
            </p>
          ) : (
            <p>
              {authorized
                ? "Ask about your workspace or add context to this chat."
                : "Ask a question or add files and notes to this chat."}
            </p>
          )}
        </div>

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

        <section aria-label="Workspace tools" className="studio-home__tools">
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

        <section className="studio-home__recent" aria-labelledby="home-recent-heading">
          <div>
            <h4 id="home-recent-heading">Recent work</h4>
            <button type="button" className="studio-home__link" onClick={() => chat.setPane("archive")}>
              Browse archive <IconChevronRight />
            </button>
          </div>
          {recent.length ? (
            recent.map((session) => {
              const date = new Date(session.updatedAt);
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => options.onSelectSession(session.id)}
                >
                  {session.linkedCorpusId ? <IconLogExplorer /> : <IconChat />}
                  <span>{session.title}</span>
                  {Number.isFinite(date.getTime()) ? (
                    <time dateTime={session.updatedAt}>{date.toLocaleDateString()}</time>
                  ) : null}
                  <IconChevronRight />
                </button>
              );
            })
          ) : (
            <p>{options.sessionsReady ? "Your recent conversations will appear here." : "Loading conversations…"}</p>
          )}
        </section>
      </div>
    </div>
  );
}
