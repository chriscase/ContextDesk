import { useState } from "react";
import type { AppSetupState } from "../../lib/preflight";
import type { ConnectorsSectionProps } from "./ConnectorsSection";
import {
  IconAi,
  IconChevronRight,
  IconConnectors,
  IconFile,
  IconLink,
  IconModules,
  IconWeb,
} from "../icons";
import "../../styles/components/settings-preview.css";

function focusControl(id: string) {
  const control = document.getElementById(id);
  control?.focus({ preventScroll: true });
  control?.scrollIntoView?.({ block: "center" });
}

type Connection = ConnectorsSectionProps["connectors"][number];

function scopeFor(connector: Connection, hasNewSecret: boolean) {
  const config = connector.settings ?? {};
  const credentials = hasNewSecret ? "Credential entered" : "Saved credential unknown";
  switch (connector.kind) {
    case "http": {
      const routes = Array.isArray(config.get_routes) ? config.get_routes.length : 0;
      const scope = routes ? `${routes} exact GET ${routes === 1 ? "route" : "routes"}` : "No GET routes selected";
      return [scope, credentials, "http-routes"];
    }
    case "mcp": {
      const count = Array.isArray(config.read_tools) ? config.read_tools.length : 0;
      return [`${count} tools marked for read access`, "First use needs approval", "mcp-cmd"];
    }
    case "postgres":
      return ["Read-only SQL", credentials, "pg-db"];
    case "sqlite":
      return ["Read-only SQL", config.path ? "Database path set" : "Choose database", "sqlite-path"];
    case "files":
      return ["Workspace files", "Review folders in Workspace", "conn"];
    case "memory":
      return ["Project memory", "Review memory settings", "conn"];
    default:
      return ["Registry entry", "Review settings", "conn"];
  }
}

type ScopeProps = Pick<ConnectorsSectionProps, "baseId" | "draft" | "connectors"> & {
  hasWikiDraft: boolean;
  hasXDraft: boolean;
  pendingSecrets: ReadonlySet<string>;
};

export function SourceScope({
  baseId,
  draft,
  connectors,
  hasWikiDraft,
  hasXDraft,
  pendingSecrets,
}: ScopeProps) {
  const [filter, setFilter] = useState("");
  const cf = draft.confluence;
  const spaces = [...new Set(cf.spaces.split(/[,\s]+/).filter(Boolean))];
  const wikiReads = spaces.length ? `Search · ${spaces.join(", ")}` : "No space filter on search or browse";
  const wikiWrites = cf.writeEnabled
    ? spaces.length ? "Writes require approval" : "Writes need space keys"
    : "Writes off";
  const token = (pending: boolean, reported?: boolean) =>
    pending ? "Token entered" : reported ? "Token reported" : "Token unconfirmed";
  const sources = [
    {
      title: "Confluence",
      icon: IconFile,
      control: "cf-enabled",
      scope: wikiReads,
      access: `${wikiWrites} · ${token(hasWikiDraft, cf.hasToken)}`,
      enabled: cf.enabled,
    },
    {
      title: "Web research",
      icon: IconWeb,
      control: "web-research",
      scope: "Public search and page fetch",
      access: "No key required",
      enabled: draft.webResearchEnabled,
    },
    {
      title: "X search",
      icon: IconLink,
      control: "x-enabled",
      scope: "Search posts · Separate API access",
      access: token(hasXDraft, draft.x?.hasToken),
      enabled: draft.x?.enabled,
    },
    ...connectors.map((connector) => {
      const [scope, access, target] = scopeFor(connector, pendingSecrets.has(connector.id));
      return {
        title: `${connector.label || connector.kind} · ${connector.id}`,
        icon: IconModules,
        control: `${target}-${connector.id}`,
        scope: `${connector.kind} · ${scope}`,
        access,
        enabled: connector.enabled,
      };
    }),
  ];
  const query = filter.trim().toLowerCase();
  const visible = sources.filter((item) =>
    `${item.title} ${item.scope}`.toLowerCase().includes(query),
  );

  return (
    <section className="settings-preview" aria-label="Source access">
      <div className="preview-heading">
        <IconConnectors />
        <h2>Source access</h2>
        <span>Draft</span>
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.currentTarget.value)}
          placeholder="Filter sources…"
          aria-label="Filter source overview"
        />
      </div>
      <p>Select a source to edit its settings. Switching it on does not verify access.</p>
      {cf.enabled && !spaces.length ? (
        <p className="preview-warning" role="status">
          Confluence search and browse can include all spaces this account can read.
          Add space keys to narrow the search.
        </p>
      ) : null}
      <div className="preview-sources">
        {visible.map(({ control, title, icon: Icon, scope, enabled, access }) => (
          <button key={control} type="button" onClick={() => focusControl(`${baseId}-${control}`)}>
            <Icon />
            <span><strong>{title}</strong>{scope}</span>
            <span>{access}</span>
            <b data-enabled={Boolean(enabled)}>{enabled ? "On" : "Off"}</b>
            <IconChevronRight />
          </button>
        ))}
        {!visible.length ? <p role="status">No matching sources in this draft.</p> : null}
      </div>
    </section>
  );
}

function modelEndpoint(baseUrl: string): "Loopback" | "Network" | "Unknown" {
  try {
    const { hostname, protocol, username, password } = new URL(baseUrl);
    if (!["http:", "https:"].includes(protocol) || username || password) return "Unknown";
    return hostname === "localhost" || hostname === "[::1]" || /^127\.\d+\.\d+\.\d+$/.test(hostname)
      ? "Loopback" : "Network";
  } catch {
    return "Unknown";
  }
}

const providerNames = {
  none: "No provider selected",
  ollama: "Ollama",
  openai_compatible: "OpenAI-compatible",
  anthropic: "Anthropic",
  xai_grok_build: "Grok Build",
};

type ModelProps = {
  draft: AppSetupState;
  wizard: boolean;
  keyEntered: boolean;
  qualificationId: string;
  catalog?: "loading" | "listed" | "unlisted";
};

export function ModelScope({ draft, wizard, keyEntered, qualificationId, catalog }: ModelProps) {
  const { providerKind: kind, chatModel } = draft;
  const grok = kind === "xai_grok_build";
  const local = kind === "ollama";
  const unset = kind === "none";
  const endpoint = unset ? "Unknown" : grok ? "Network" : modelEndpoint(draft.baseUrl);
  const conflicts = endpoint === "Network" && !grok && (draft.localOnly ?? local);
  const credential = unset ? "Not configured" : local ? "No API key required"
    : grok ? "Session needs opt-in"
    : keyEntered ? "Key entered"
    : draft.apiKeyFilePath?.trim() ? "File selected"
    : draft.hasApiKey ? "Credential reported" : "Unconfirmed";
  const billing = unset ? "Choose a provider"
    : grok ? "Check session eligibility"
    : local && endpoint === "Loopback" ? "Local runtime"
    : "Provider terms apply";

  return (
    <section className="settings-preview" aria-label="Model access">
      <div className="preview-heading">
        <IconAi />
        <h2>{providerNames[kind]}</h2>
        <span>{wizard ? "Before wizard changes" : "Draft"}</span>
        {!unset && chatModel.trim() ? <code>{chatModel}</code> : null}
      </div>
      <dl className="preview-facts">
        <div><dt>Endpoint</dt><dd>{endpoint}</dd></div>
        <div><dt>Credential</dt><dd>{credential}</dd></div>
        <div><dt>Billing</dt><dd>{billing}</dd></div>
      </dl>
      {conflicts ? (
        <p className="preview-warning" role="status">This network endpoint conflicts with the local-only profile. Use a loopback address or review that restriction.</p>
      ) : (
        <p>
          {unset
            ? "Run Ollama locally without a key, or select a provider. Chat subscriptions may not include API usage."
            : grok
              ? "Requests go to xAI with an authorized Grok Build session. Verify eligibility and limits before enabling it."
              : endpoint === "Loopback"
                ? "Requests go to this computer. Check whether the local service forwards prompts or bills for use."
                : endpoint === "Network"
                  ? "Prompts and selected context can leave this computer. API charges may apply separately from chat subscriptions."
                  : "Review the endpoint before sending any context."}
        </p>
      )}
      {!wizard && !unset && chatModel.trim() ? (
        <div className="preview-check">
          <span>
            {draft.toolsEnabled === false
              ? "Native tools disabled. This profile uses chat only."
              : catalog === "loading"
                ? "Looking up this model…"
                : catalog === "unlisted"
                  ? "Model not listed. Review the model ID and endpoint."
                  : "Discovery alone does not verify tool support."}
          </span>
          <button type="button" onClick={() => focusControl(qualificationId)}>
            Review capability checks <IconChevronRight />
          </button>
        </div>
      ) : null}
    </section>
  );
}
