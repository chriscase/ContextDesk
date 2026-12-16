import {
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { classifyCompletedCitation } from "../../lib/citations";
import {
  chatCitationKey,
  shortSourceLabel,
  type ChatCitation,
} from "../../lib/turn";
import {
  IconFile,
  IconChevronRight,
  IconClose,
  IconHelp,
  IconWeb,
  IconArchive,
  IconLogExplorer,
} from "../icons";
import "../../styles/components/message-row-studio.css";

export type CitationReader = {
  inspect: (id: string, trigger: HTMLElement) => void;
};

type Source = ChatCitation & {
  key: string;
  kind: string;
  action: string;
  unavailable?: string;
  destination?: string;
  locator: string;
  heading: string;
  icon: typeof IconFile;
};

// Only authored metadata belongs here. Neither an inline marker nor a card
// requests a preview from the filesystem, a corpus or an external service.
function describe(c: ChatCitation): Source {
  const route = classifyCompletedCitation(c.id);
  const label = shortSourceLabel(c.label, c.id);
  const title = c.title?.trim();
  const base = {
    ...c,
    key: chatCitationKey(c),
    locator: c.id,
    heading: title && !/^https?:/i.test(title) ? title : label,
  };
  const unsupported = {
    ...base,
    kind: "Unavailable",
    icon: IconFile,
    action: "",
    locator: "",
    unavailable: "This source has no supported location.",
  };
  if (route === "log")
    return {
      ...base,
      kind: "Logs",
      icon: IconLogExplorer,
      action: "Open in Log Explorer",
      locator: c.corpusId ? c.id + " · Corpus " + c.corpusId : c.id,
      unavailable: c.corpusId
        ? undefined
        : "The original corpus was not recorded.",
    };
  if (route === "help")
    return { ...base, kind: "Help", icon: IconHelp, action: "Open Help" };
  if (route === "file")
    return { ...base, kind: "Workspace", icon: IconFile, action: "Open file" };
  if (route === "deferred" && c.id.startsWith("memory:"))
    return {
      ...base,
      kind: "Memory",
      icon: IconArchive,
      action: "Open memory",
    };
  // Match the legacy Confluence title fallback in SourceCitations.
  const candidate = c.id.startsWith("confluence:")
    ? title
    : route === "deferred"
      ? c.id.trim()
      : undefined;
  if (candidate && /^https?:\/\//i.test(candidate)) {
    try {
      const url = new URL(candidate);
      if (url.username || url.password) return unsupported;
      return {
        ...base,
        kind: "Web",
        icon: IconWeb,
        action: "Open in browser",
        destination: candidate,
        locator: url.origin + url.pathname,
      };
    } catch {
      return unsupported;
    }
  }
  return unsupported;
}

export function MessageRowSources({
  ref,
  citations,
  open,
}: {
  ref: Ref<CitationReader>;
  citations?: ChatCitation[];
  open: (id: string, corpusId?: string) => void;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [review, setReview] = useState<
    { key: string } | { notice: string } | null
  >(null);
  const sources = useMemo(() => {
    const unique = new Map<string, Source>();
    for (const citation of citations ?? []) {
      if (!citation.id || unique.has(chatCitationKey(citation))) continue;
      const source = describe(citation);
      unique.set(source.key, source);
    }
    return [...unique.values()];
  }, [citations]);
  const index =
    review && "key" in review
      ? sources.findIndex((s) => s.key === review.key)
      : -1;
  const active = sources[index];
  function show(next: NonNullable<typeof review>, button: HTMLElement) {
    trigger.current = button;
    setReview(next);
    // A marker may be far above the citations on a long response.
    requestAnimationFrame(() => panel.current?.focus());
  }
  function close() {
    setReview(null);
    trigger.current?.focus();
  }
  useImperativeHandle(ref, () => ({
    inspect(marker, button) {
      const matches = sources.filter((s) => s.id === marker);
      const source = matches[0];
      if (source && matches.length === 1) {
        if (sources.indexOf(source) >= 3) setExpanded(true);
        show({ key: source.key }, button);
      } else {
        show(
          {
            notice: matches.length
              ? "This marker occurs in more than one corpus. Choose the original source below."
              : "This marker has no matching source on this answer.",
          },
          button,
        );
      }
    },
  }));
  if (!sources.length && !review) return null;
  const shown = expanded ? sources : sources.slice(0, 3);
  return (
    <section aria-label="Answer sources" className="studio-sources">
      {sources.length > 0 && (
        <div className="studio-sources__heading">
          <strong>
            {sources.length} {sources.length === 1 ? "source" : "sources"} cited
          </strong>
          {sources.length > 3 && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={id + "-list"}
              onClick={() => {
                if (expanded && index >= 3) setReview(null);
                setExpanded(!expanded);
              }}
            >
              {expanded ? "Show fewer" : "Show all " + sources.length}
            </button>
          )}
        </div>
      )}
      {review && (
        <div
          className="studio-sources__detail"
          id={id}
          ref={panel}
          role="region"
          tabIndex={-1}
          aria-label={
            active
              ? "Citation " + (index + 1) + " details"
              : "Citation unavailable"
          }
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className="studio-sources__info">
            {active ? (
              <>
                <span>
                  {active.kind} · Source {index + 1}
                </span>
                <strong>{active.heading}</strong>
                {active.locator && <code dir="auto">{active.locator}</code>}
                {active.unavailable && (
                  <span role="status">{active.unavailable}</span>
                )}
              </>
            ) : (
              <span role="status">
                {"notice" in review
                  ? review.notice
                  : "The selected citation is no longer available."}
              </span>
            )}
          </div>
          {active && !active.unavailable && (
            <button
              type="button"
              className="studio-sources__open"
              onClick={() =>
                open(active.destination ?? active.id, active.corpusId)
              }
            >
              {active.action}
              <IconChevronRight />
            </button>
          )}
          <button
            type="button"
            aria-label="Close citation details"
            onClick={close}
          >
            <IconClose />
          </button>
        </div>
      )}
      {shown.length > 0 && (
        <ol className="studio-sources__list" id={id + "-list"}>
          {shown.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.key}>
                <button
                  type="button"
                  data-kind={s.kind}
                  aria-expanded={index === i}
                  aria-controls={index === i ? id : undefined}
                  onClick={(e) =>
                    index === i
                      ? close()
                      : show({ key: s.key }, e.currentTarget)
                  }
                >
                  <span className="studio-sources__number">{i + 1}</span>
                  <span className="studio-sources__label" dir="auto">
                    {s.heading}
                  </span>
                  <span className="studio-sources__kind">
                    <Icon />
                    {s.kind}
                    {s.kind === "Logs" && s.corpusId ? " · " + s.corpusId : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
