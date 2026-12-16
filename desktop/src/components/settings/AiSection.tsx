import { useEffect, useState } from "react";
import {
  resolveGatewayUrlPrefill,
  saveLastGatewayUrl,
} from "../../lib/aiGatewayPrefs";
import type { LocalCandidateDto } from "../../lib/host";
import type { ModelReadinessUpdate } from "../../lib/modelReadiness";
import {
  hostListModelsForDraft,
  hostSetProviderToolsEnabled,
  normalizeProviderKind,
} from "../../lib/host";
import {
  classifyModelRole,
  preferredChatDefaultId,
  sortIdsForChatPicker,
} from "../../lib/modelRoleHints";
import type { AppSetupState } from "../../lib/preflight";
import {
  SecretField,
  SelectField,
  TextField,
  ToggleField,
} from "../forms";
import {
  AiSetupWizard,
  type WizardApplyPayload,
} from "./AiSetupWizard";
import { CapabilityQualificationPanel } from "./CapabilityQualificationPanel";
import { InvestigationTeamReadinessPanel } from "./InvestigationTeamReadinessPanel";
import { ModelScope } from "./SettingsPreview";
import { ModelRoleHintLine } from "./ModelRoleHintLine";
import { ModelVisibilityPanel } from "./ModelVisibilityPanel";
import { MultiModelReviewToggle } from "./MultiModelReviewToggle";

/** Default chat model filled in when an Anthropic profile has no model yet. */
const ANTHROPIC_DEFAULT_CHAT_MODEL = "claude-sonnet-5-5";

export type AiSectionProps = {
  baseId: string;
  studio?: boolean;
  draft: AppSetupState;
  setDraft: React.Dispatch<React.SetStateAction<AppSetupState>>;
  candidates: LocalCandidateDto[];
  apiKeyDraft: string;
  setApiKeyDraft: (v: string) => void;
  probeNote: string | null;
  remoteUrlCheck: {
    error?: string | null;
    ok?: string | null;
    pending?: string | null;
  };
  urlError: string | null;
  recheck: () => void | Promise<void>;
  /** Curated visibility changed — parent re-lists the pickers (#678). */
  onCurationChanged?: () => void | Promise<void>;
  /** Apply a qualification result to existing picker rows without re-listing. */
  onModelReadinessChanged?: ModelReadinessUpdate;
  checking: boolean;
  onApplyAndSave?: (payload: WizardApplyPayload) => void | Promise<void>;
};

export function AiSection({
  baseId,
  studio,
  draft,
  setDraft,
  candidates,
  apiKeyDraft,
  setApiKeyDraft,
  probeNote,
  remoteUrlCheck,
  urlError,
  recheck,
  onCurationChanged,
  onModelReadinessChanged,
  checking,
  onApplyAndSave,
}: AiSectionProps) {
  /** Wizard when unset; prefer wizard for gateways so Discover is one click. */
  const [mode, setMode] = useState<"wizard" | "advanced">(() =>
    draft.providerKind === "none" ||
    draft.providerKind === "openai_compatible" ||
    draft.providerKind === "anthropic"
      ? "wizard"
      : "advanced",
  );
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsNote, setModelsNote] = useState<string | null>(null);
  /** Force re-fetch (Refresh models / Test connection). */
  const [modelsTick, setModelsTick] = useState(0);

  // TriageTool-style: when provider + URL (and key when needed) settle, list models.
  // Do not depend on chatModel — typing a custom id must not re-probe.
  useEffect(() => {
    const kind = draft.providerKind;
    if (kind === "none") {
      setDiscoveredModels([]);
      setModelsNote(null);
      setModelsLoading(false);
      return;
    }
    let cancelled = false;
    setModelsLoading(true);
    setModelsNote(null);
    const t = window.setTimeout(() => {
      void hostListModelsForDraft({
        kind,
        baseUrl: draft.baseUrl,
        apiKey: apiKeyDraft.trim() || null,
        apiKeyFile: draft.apiKeyFilePath?.trim() || null,
        localOnly: draft.localOnly ?? kind === "ollama",
        chatModel: null,
      }).then((list) => {
        if (cancelled) return;
        const ordered = sortIdsForChatPicker(list);
        setDiscoveredModels(ordered);
        setModelsLoading(false);
        if (ordered.length === 0) {
          setModelsNote(
            kind === "ollama"
              ? "No models listed — is Ollama running? Try `ollama pull mistral`."
              : kind === "xai_grok_build"
                ? "Using built-in Grok ids (session catalog unavailable or offline)."
                : "No models listed yet — check URL/key, then Refresh models.",
          );
        } else {
          setModelsNote(`Found ${ordered.length} model${ordered.length === 1 ? "" : "s"}.`);
          // Only fill an *empty* field; never silently replace an existing choice (#723).
          // Never auto-write embedding/reranker as the chat default.
          setDraft((d) => {
            if (d.chatModel.trim()) return d;
            const preferred = preferredChatDefaultId(ordered);
            if (!preferred) return d; // specialty-only inventory: leave empty for user choice
            return { ...d, chatModel: preferred };
          });
        }
      });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [
    draft.providerKind,
    draft.baseUrl,
    draft.localOnly,
    draft.apiKeyFilePath,
    apiKeyDraft,
    draft.hasApiKey,
    modelsTick,
    setDraft,
  ]);

  const modelInList =
    draft.chatModel.trim() !== "" &&
    discoveredModels.some((m) => m === draft.chatModel.trim());
  const selectValue = modelInList
    ? draft.chatModel.trim()
    : discoveredModels.length > 0
      ? "__other__"
      : "";
  const modelSelectId = `${baseId}-model-select`;
  const modelRoleHintId = `${baseId}-model-role-hint`;
  const customModelId = `${baseId}-model`;
  const customModelRoleHintId = `${baseId}-model-role-hint-custom`;
  const customModelError = !draft.chatModel.trim()
    ? "Model id is required."
    : null;
  const customModelOk = studio ? null : modelsLoading
    ? "Looking up models…"
    : discoveredModels.length === 0
      ? modelsNote
      : null;
  const customModelPending =
    modelsLoading && discoveredModels.length === 0
      ? "Listing models…"
      : null;
  const customModelDescribedBy = [
    customModelPending ? `${customModelId}-pending` : null,
    customModelError ? `${customModelId}-error` : null,
    customModelOk && !customModelError ? `${customModelId}-ok` : null,
    draft.chatModel.trim() ? customModelRoleHintId : null,
  ]
    .filter(Boolean)
    .join(" ");

  const qualificationId = `${baseId}-qualification`;
  const preview = studio ? (
    <ModelScope
      draft={draft}
      wizard={mode === "wizard"}
      keyEntered={Boolean(apiKeyDraft.trim())}
      qualificationId={qualificationId}
      catalog={modelsLoading ? "loading" : modelInList ? "listed" : "unlisted"}
    />
  ) : null;

  if (mode === "wizard") {
    return (
      <div className={studio ? "preview-form" : undefined}>
        {preview}
        <AiSetupWizard
          baseId={baseId}
          draft={draft}
          setDraft={setDraft}
          apiKeyDraft={apiKeyDraft}
          setApiKeyDraft={setApiKeyDraft}
          candidates={candidates}
          onOpenAdvanced={() => setMode("advanced")}
          onApplied={() => setMode("advanced")}
          onApplyAndSave={onApplyAndSave}
        />
      </div>
    );
  }

  return (
<div className={studio ? "preview-form" : undefined}>
  {preview}
  <MultiModelReviewToggle />
  <InvestigationTeamReadinessPanel />
  <div className="ai-wizard__mode-row">
    <p className="section-lead" style={{ margin: 0, flex: 1 }}>
      Advanced AI settings. Paste a base URL (or pick Ollama / Grok Build)
      and we list models when reachable. Choose Keychain or a protected file.
    </p>
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      onClick={() => setMode("wizard")}
    >
      Setup wizard
    </button>
  </div>
  {candidates.length > 0 ? (
    <div className="field">
      <span className="field__label">Local candidates</span>
      <ul className="session-list">
        {candidates.map((c) => {
          const candKind = normalizeProviderKind(c.kind);
          const inUse =
            candKind !== "none" &&
            draft.providerKind === candKind &&
            (candKind !== "openai_compatible" ||
              !c.base_url ||
              draft.baseUrl === c.base_url);
          return (
            <li key={c.id}>
              <div className="session-list__item row--between">
                <span>
                  {c.label}
                  {c.credentials_present ? " · credentials present" : ""}
                  {c.notes[0] ? ` · ${c.notes[0]}` : ""}
                  {inUse ? " · selected" : ""}
                </span>
                <button
                  type="button"
                  className={
                    inUse ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm"
                  }
                  disabled={inUse}
                  onClick={() => {
                    const kind = normalizeProviderKind(c.kind);
                    if (kind === "none") {
                      void import("../../lib/dialogs").then(
                        ({ dialogMessage }) =>
                          dialogMessage(
                            `This candidate (${c.kind}) is not supported yet.`,
                            { title: "Provider", kind: "info" },
                          ),
                      );
                      return;
                    }
                    if (kind === "xai_grok_build") {
                      void import("../../lib/dialogs").then(
                        async ({ dialogConfirm }) => {
                          const ok = await dialogConfirm(
                            [
                              "Use Grok Build session credentials?",
                              "",
                              "ContextDesk will call api.x.ai using your local",
                              "~/.grok/auth.json session (not auto-enabled until you Save).",
                              "Tokens stay on this machine and are never written to settings JSON.",
                            ].join("\n"),
                            {
                              title: "Grok Build session",
                              kind: "warning",
                            },
                          );
                          if (!ok) return;
                          setDraft((d) => ({
                            ...d,
                            providerKind: "xai_grok_build",
                            providerLabel: c.label,
                            baseUrl:
                              c.base_url ?? "https://api.x.ai/v1",
                            chatModel:
                              d.providerKind === "xai_grok_build" &&
                              d.chatModel.trim()
                                ? d.chatModel
                                : d.chatModel.trim() || "grok-3",
                            localOnly: false,
                            hasApiKey:
                              c.credentials_present || d.hasApiKey,
                            ollamaReachable: null,
                            remoteReachable: null,
                          }));
                        },
                      );
                      return;
                    }
                    setDraft((d) => ({
                      ...d,
                      providerKind: kind,
                      providerLabel: c.label,
                      baseUrl:
                        c.base_url ??
                        (kind === "ollama"
                          ? "http://127.0.0.1:11434"
                          : kind === "anthropic"
                            ? "https://api.anthropic.com"
                            : d.baseUrl),
                      localOnly: kind === "ollama",
                      hasApiKey: c.credentials_present || d.hasApiKey,
                      chatModel:
                        kind === "ollama" && !d.chatModel.trim()
                          ? "mistral"
                          : kind === "anthropic" && !d.chatModel.trim()
                            ? ANTHROPIC_DEFAULT_CHAT_MODEL
                            : d.chatModel,
                      ollamaReachable: null,
                      remoteReachable: null,
                    }));
                  }}
                >
                  {inUse ? "Selected" : "Use"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <span className="field__hint">
        Candidates are discovered on this machine. Grok requires an
        explicit Use + Save opt-in before session credentials are sent
        to api.x.ai.
      </span>
    </div>
  ) : null}
  <SelectField
    id={`${baseId}-kind`}
    label="Provider"
    value={draft.providerKind}
    onChange={(e) => {
      const kind = e.target.value as AppSetupState["providerKind"];
      setDraft((d) => {
        // Remember gateway URL when leaving remote so switch-back is painless.
        if (
          (d.providerKind === "openai_compatible" ||
            d.providerKind === "anthropic") &&
          d.baseUrl?.trim()
        ) {
          saveLastGatewayUrl(d.baseUrl);
        }
        const lastGw = resolveGatewayUrlPrefill(d.baseUrl, d.providerKind);
        return {
          ...d,
          providerKind: kind,
          providerLabel:
            kind === "ollama"
              ? "Ollama (local)"
              : kind === "openai_compatible"
                ? "OpenAI-compatible gateway"
                : kind === "anthropic"
                  ? "Anthropic"
                  : kind === "xai_grok_build"
                    ? "Grok Build session"
                    : null,
          ollamaReachable: null,
          remoteReachable: null,
          localOnly: kind === "ollama",
          baseUrl:
            kind === "ollama"
              ? "http://127.0.0.1:11434"
              : kind === "xai_grok_build"
                ? "https://api.x.ai/v1"
                : kind === "anthropic"
                  ? lastGw || "https://api.anthropic.com"
                  : kind === "openai_compatible"
                    ? lastGw || d.baseUrl
                    : d.baseUrl,
          chatModel:
            kind === "xai_grok_build" && !d.chatModel.trim()
              ? "grok-3"
              : kind === "anthropic" && !d.chatModel.trim()
                ? ANTHROPIC_DEFAULT_CHAT_MODEL
                : d.chatModel,
        };
      });
    }}
  >
    <option value="none">Select…</option>
    <option value="ollama">Ollama (local)</option>
    <option value="openai_compatible">OpenAI-compatible gateway</option>
    <option value="anthropic">Anthropic</option>
    <option value="xai_grok_build">Grok Build session</option>
  </SelectField>

  {draft.providerKind === "openai_compatible" ||
  draft.providerKind === "anthropic" ? (
    <>
      <TextField
        id={`${baseId}-url`}
        label="Base URL"
        hint={
          draft.providerKind === "anthropic"
            ? "Default https://api.anthropic.com — custom base only if using a proxy."
            : "Paste origin or …/v1/models — we normalize and probe."
        }
        value={draft.baseUrl}
        error={remoteUrlCheck.error ?? urlError}
        ok={remoteUrlCheck.ok}
        pending={remoteUrlCheck.pending}
        onChange={(e) => {
          const v = e.target.value;
          setDraft((d) => ({
            ...d,
            baseUrl: v,
            remoteReachable: null,
          }));
          if (v.trim() && !/127\.0\.0\.1|localhost/i.test(v)) {
            saveLastGatewayUrl(v);
          }
        }}
        placeholder={
          resolveGatewayUrlPrefill(draft.baseUrl, draft.providerKind) ||
          (draft.providerKind === "anthropic"
            ? "https://api.anthropic.com"
            : "https://gateway.example.com/v1")
        }
      />
      <SecretField
        id={`${baseId}-key`}
        label="API key"
        help={{
          label: "API key storage",
          title: "API key",
          body: (
            <>
              <p>
                {draft.providerKind === "anthropic"
                  ? "Required for Anthropic Messages API. Paste it for OS Keychain storage, or name a protected file below."
                  : "Required for most OpenAI-compatible gateways. Paste it for OS Keychain storage, or name a protected file below."}
              </p>
              <ol>
                <li>
                  {draft.providerKind === "anthropic"
                    ? "Paste the key from the Anthropic Console."
                    : "Paste the key from your provider dashboard."}
                </li>
                <li>
                  Click <strong>Save</strong> so it is written to
                  the keychain.
                </li>
                <li>
                  Leave blank later to keep the existing key;
                  paste a new value only to replace.
                </li>
              </ol>
            </>
          ),
        }}
        value={apiKeyDraft}
        error={
          !draft.hasApiKey &&
          !apiKeyDraft.trim() &&
          !draft.apiKeyFilePath?.trim()
            ? draft.providerKind === "anthropic"
              ? "Required for Anthropic."
              : "Required for remote gateways."
            : null
        }
        ok={
          draft.hasApiKey && !apiKeyDraft && !draft.apiKeyFilePath?.trim()
            ? "Saved credential will be kept (enter a new value to replace)"
            : apiKeyDraft.trim()
              ? "Will store in OS keychain on Save"
              : null
        }
        onChange={(e) => {
          setApiKeyDraft(e.target.value);
          setDraft((d) => ({
            ...d,
            apiKeyFilePath: e.target.value.trim()
              ? undefined
              : d.apiKeyFilePath,
            remoteReachable: null,
          }));
        }}
        placeholder={
          draft.hasApiKey
            ? "•••••••• (stored securely)"
            : "Paste key — stored in keychain on Save"
        }
        autoComplete="off"
      />
      <TextField
        id={`${baseId}-key-file`}
        label="Protected key file (optional)"
        hint="Alternative to Keychain: absolute path to a regular file owned by you with mode 600. ContextDesk stores only the path and reads the key when needed."
        value={draft.apiKeyFilePath ?? ""}
        error={
          apiKeyDraft.trim() && draft.apiKeyFilePath?.trim()
            ? "Choose either a pasted key or a protected file."
            : null
        }
        ok={
          draft.apiKeyFilePath?.trim() && !apiKeyDraft.trim()
            ? "Will read this protected file directly; Keychain will not be used"
            : null
        }
        onChange={(e) => {
          const value = e.target.value;
          if (value.trim()) setApiKeyDraft("");
          setDraft((d) => ({
            ...d,
            apiKeyFilePath: value,
            remoteReachable: null,
          }));
        }}
        placeholder="/absolute/path/to/provider.key"
        autoComplete="off"
      />
    </>
  ) : null}

  {draft.providerKind !== "none" ? (
    <div className="field">
      <span className="field__label">Native tool calling</span>
      <p className="field__hint" role="status">
        {draft.toolsEnabled === false
          ? "Chat-only — this provider rejected tool_choice=auto. KB/web/Confluence tools are skipped until you re-enable."
          : "Tools enabled when the model/gateway supports them. Auto-disables after a tools-unsupported error."}
      </p>
      {draft.toolsEnabled === false ? (
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => {
            void hostSetProviderToolsEnabled(true).then((p) => {
              setDraft((d) => ({
                ...d,
                toolsEnabled: p?.tools_enabled ?? true,
              }));
            });
          }}
        >
          Re-enable tools attempt
        </button>
      ) : (
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            void hostSetProviderToolsEnabled(false).then((p) => {
              setDraft((d) => ({
                ...d,
                toolsEnabled: p?.tools_enabled ?? false,
              }));
            });
          }}
        >
          Force chat-only (no tools)
        </button>
      )}
    </div>
  ) : null}

  {draft.providerKind === "xai_grok_build" ? (
    <>
      <TextField
        id={`${baseId}-grok-url`}
        label="API base (api.x.ai only)"
        hint="Session credentials only against api.x.ai after opt-in Save."
        help={{
          label: "Grok Build session",
          title: "Grok Build setup",
          body: (
            <>
              <p>
                Uses your local Grok Build session (
                <code>~/.grok/auth.json</code>) after you opt in
                with Save — not a pasted API key.
              </p>
              <ol>
                <li>Sign in with Grok Build / CLI on this machine.</li>
                <li>
                  Choose <strong>Grok Build session</strong> and
                  leave the base as <code>https://api.x.ai/v1</code>.
                </li>
                <li>
                  Click <strong>Save</strong> so ContextDesk may
                  use the session for chat.
                </li>
              </ol>
            </>
          ),
        }}
        value={draft.baseUrl}
        onChange={(e) =>
          setDraft((d) => ({
            ...d,
            baseUrl: e.target.value,
            remoteReachable: null,
          }))
        }
        placeholder="https://api.x.ai/v1"
      />
      <p className="field__hint" role="status">
        {draft.hasApiKey
          ? "Grok session file detected — Save to activate this profile."
          : "No session file — run `grok login` in a terminal, then re-open Settings."}
      </p>
    </>
  ) : null}

  {draft.providerKind === "ollama" ? (
    <TextField
      id={`${baseId}-ollama-url`}
      label="Ollama URL"
      value={draft.baseUrl}
      onChange={(e) =>
        setDraft((d) => ({
          ...d,
          baseUrl: e.target.value,
          ollamaReachable: null,
        }))
      }
      placeholder="http://127.0.0.1:11434"
    />
  ) : null}

  {draft.providerKind !== "none" ? (
    <>
      <SelectField
        id={`${baseId}-deadline-preference`}
        label="Response timing"
        hint="Auto uses saved profile details only—no DNS probe. Patient suits cold or private-network models; Standard suits managed endpoints."
        value={draft.deadlinePreference ?? "auto"}
        onChange={(event) =>
          setDraft((current) => ({
            ...current,
            deadlinePreference: event.target.value as
              | "auto"
              | "patient"
              | "standard",
          }))
        }
      >
        <option value="auto">Auto</option>
        <option value="patient">Patient local/private model</option>
        <option value="standard">Standard managed model</option>
      </SelectField>

      {discoveredModels.length > 0 ? (
        <>
          <SelectField
            id={modelSelectId}
            label="Chat model"
            hint={
              modelsLoading
                ? "Refreshing model list…"
                : modelsNote ??
                  "Listed from the provider when reachable. Role lines are name hints only."
            }
            aria-describedby={modelInList ? modelRoleHintId : undefined}
            value={selectValue || discoveredModels[0]}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "__other__") {
                // Keep current free-text if already custom; otherwise clear for typing.
                if (modelInList) {
                  setDraft((d) => ({ ...d, chatModel: "" }));
                }
                return;
              }
              setDraft((d) => ({ ...d, chatModel: v }));
            }}
          >
            {discoveredModels.map((m) => {
              const role = classifyModelRole(m).role;
              const suffix =
                role === "embedding"
                  ? " · embedding"
                  : role === "reranker"
                    ? " · reranker"
                    : role === "unknown"
                      ? " · unqualified"
                      : "";
              return (
                <option key={m} value={m}>
                  {m}
                  {suffix}
                </option>
              );
            })}
            <option value="__other__">Other… (type below)</option>
          </SelectField>
          {modelInList ? (
            <ModelRoleHintLine
              id={modelRoleHintId}
              modelId={draft.chatModel}
            />
          ) : null}
        </>
      ) : null}
      {discoveredModels.length === 0 || selectValue === "__other__" || !modelInList ? (
        <>
          <TextField
            id={customModelId}
            label={discoveredModels.length > 0 ? "Custom model id" : "Chat model"}
            value={draft.chatModel}
            error={customModelError}
            ok={customModelOk}
            pending={customModelPending}
            aria-describedby={customModelDescribedBy || undefined}
            onChange={(e) =>
              setDraft((d) => ({ ...d, chatModel: e.target.value }))
            }
            placeholder={
              draft.providerKind === "ollama"
                ? "mistral"
                : draft.providerKind === "xai_grok_build"
                  ? "grok-3"
                  : draft.providerKind === "anthropic"
                    ? ANTHROPIC_DEFAULT_CHAT_MODEL
                    : "provider/model"
            }
            list={
              discoveredModels.length > 0
                ? `${baseId}-model-suggestions`
                : undefined
            }
          />
          {draft.chatModel.trim() ? (
            <ModelRoleHintLine
              id={customModelRoleHintId}
              modelId={draft.chatModel}
            />
          ) : null}
        </>
      ) : null}
      {discoveredModels.length > 0 ? (
        <datalist id={`${baseId}-model-suggestions`}>
          {discoveredModels.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      ) : null}
    </>
  ) : null}

  {draft.providerKind !== "none" &&
  draft.providerKind !== "xai_grok_build" ? (
    <ToggleField
      id={`${baseId}-local-only`}
      label="Local-only profile"
      hint="Refuse non-loopback base URLs (recommended for Ollama). Remote gateways need this off."
      checked={
        draft.localOnly ?? draft.providerKind === "ollama"
      }
      onChange={(localOnly) =>
        setDraft((d) => ({ ...d, localOnly }))
      }
    />
  ) : null}

  <div className="field-row">
    <button
      type="button"
      className="btn btn--ghost"
      onClick={() => void recheck()}
      disabled={checking || draft.providerKind === "none"}
    >
      {checking ? "Testing…" : "Test connection"}
    </button>
    <button
      type="button"
      className="btn btn--ghost"
      onClick={() => setModelsTick((n) => n + 1)}
      disabled={
        modelsLoading || checking || draft.providerKind === "none"
      }
    >
      {modelsLoading ? "Listing…" : "Refresh models"}
    </button>
  </div>
  {probeNote ? (
    <p className="field__hint" role="status">
      {probeNote}
    </p>
  ) : null}
  {modelsNote && (studio || discoveredModels.length > 0) ? (
    <p className="field__hint" role="status">
      {modelsNote}
    </p>
  ) : null}
  {draft.providerKind !== "none" ? <ModelVisibilityPanel onCurationChanged={onCurationChanged} /> : null}
  {draft.providerKind !== "none" && draft.chatModel.trim() ? (
    <>
      {studio ? <h3 id={qualificationId} tabIndex={-1}>Capability checks</h3> : null}
      <CapabilityQualificationPanel
        baseId={`${baseId}-cap-qual`}
        modelId={draft.chatModel}
        baseUrl={draft.baseUrl}
        apiKeyDraft={apiKeyDraft}
        enabled
        onReadinessChanged={onModelReadinessChanged}
      />
    </>
  ) : null}
</div>

  );
}
