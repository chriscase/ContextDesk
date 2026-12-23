/**
 * Wizard specialty/unknown inventory must remain Apply-confirmable (#723).
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { AppSetupState } from "../../lib/preflight";
import { AiSetupWizard } from "./AiSetupWizard";

const probe = vi.fn();

vi.mock("../../lib/host", async () => {
  const actual = await vi.importActual<typeof import("../../lib/host")>(
    "../../lib/host",
  );
  return {
    ...actual,
    hostProbeAiGateway: (...args: unknown[]) => probe(...args),
    hostListModelsForDraft: vi.fn(),
  };
});

function draft(over: Partial<AppSetupState> = {}): AppSetupState {
  return {
    dataDirWritable: true,
    workspaceName: "Workspace",
    workspaceRoots: ["/tmp/ws"],
    providerLabel: "Ollama",
    providerKind: "ollama",
    chatModel: "",
    baseUrl: "http://127.0.0.1:11434",
    hasApiKey: false,
    ollamaReachable: true,
    remoteReachable: null,
    confluence: { enabled: false, baseUrl: "", spaces: "", hasToken: false },
    ...over,
  };
}

describe("AiSetupWizard specialty inventory (#723)", () => {
  beforeEach(() => {
    probe.mockReset();
  });

  it("requires an explicit choice even for a single specialist", async () => {
    probe.mockResolvedValue({
      ok: true,
      flavor: "ollama",
      base_url: "http://127.0.0.1:11434",
      effective_base_url: "http://127.0.0.1:11434",
      models: [{ id: "acme-embed-small", kind: "embedding", source: "ollama" }],
      chat_candidates: [],
      embed_candidates: [
        { id: "acme-embed-small", kind: "embedding", source: "ollama" },
      ],
      notes: [],
      errors: [],
      local_ollama_reachable: true,
      local_ollama_models: [],
    });

    const onApplyAndSave = vi.fn();
    render(
      <AiSetupWizard
        baseId="wiz"
        draft={draft()}
        setDraft={vi.fn()}
        apiKeyDraft=""
        setApiKeyDraft={vi.fn()}
        candidates={[]}
        onApplyAndSave={onApplyAndSave}
      />,
    );

    // Start path is ollama; open configure if needed, then Discover options.
    const ollamaPath = screen.queryByRole("button", { name: /Ollama/i });
    if (ollamaPath) {
      fireEvent.click(ollamaPath);
    }
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Discover options/i }),
      );
    });

    await waitFor(() => expect(probe).toHaveBeenCalled());

    const select = await screen.findByRole<HTMLSelectElement>("combobox", {
      name: "Chat model",
    });
    expect(select.value).toBe("");
    expect(select.options[select.selectedIndex]?.textContent).toBe(
      "Choose a model",
    );
    const guidance = screen.getByText(
      /No listed model looks like a general chat model/,
    );
    expect(guidance.getAttribute("role")).toBe("status");
    expect(select.getAttribute("aria-describedby")?.split(" ")).toContain(
      guidance.id,
    );
    expect(screen.queryByTestId("model-role-hint")).toBeNull();

    const apply = screen.getByRole("button", {
      name: /Apply & Save/i,
    }) as HTMLButtonElement;
    const applyDraft = screen.getByRole("button", {
      name: /Apply to draft only/i,
    }) as HTMLButtonElement;
    expect(apply.disabled).toBe(true);
    expect(applyDraft.disabled).toBe(true);
    fireEvent.click(apply);
    expect(onApplyAndSave).not.toHaveBeenCalled();

    fireEvent.change(select, { target: { value: "acme-embed-small" } });
    expect(select.value).toBe("acme-embed-small");
    expect(guidance.isConnected).toBe(false);
    const hint = screen.getByTestId("model-role-hint");
    expect(hint.getAttribute("data-role")).toBe("embedding");
    expect(select.getAttribute("aria-describedby")?.split(" ")).toContain(
      hint.id,
    );
    expect(applyDraft.disabled).toBe(false);
    expect(apply.disabled).toBe(false);
    fireEvent.click(apply);
    await waitFor(() => expect(onApplyAndSave).toHaveBeenCalled());
    const payload = onApplyAndSave.mock.calls[0]?.[0] as {
      setup: { chatModel: string };
    };
    expect(payload.setup.chatModel).toBe("acme-embed-small");
  });

  it("keeps deceptive private tts/whisper aliases selectable by keyboard and applies the chosen id", async () => {
    probe.mockResolvedValue({
      ok: true,
      flavor: "ollama",
      base_url: "http://127.0.0.1:11434",
      effective_base_url: "http://127.0.0.1:11434",
      models: [
        { id: "grok-3", kind: "chat", source: "ollama" },
        { id: "corp-whisper-router", kind: "unknown", source: "ollama" },
        { id: "voice-tts-prod", kind: "unknown", source: "ollama" },
      ],
      chat_candidates: [{ id: "grok-3", kind: "chat", source: "ollama" }],
      embed_candidates: [],
      notes: [],
      errors: [],
      local_ollama_reachable: true,
      local_ollama_models: [],
    });

    const onApplyAndSave = vi.fn();
    render(
      <AiSetupWizard
        baseId="wiz-private"
        draft={draft()}
        setDraft={vi.fn()}
        apiKeyDraft=""
        setApiKeyDraft={vi.fn()}
        candidates={[]}
        onApplyAndSave={onApplyAndSave}
      />,
    );

    const ollamaPath = screen.queryByRole("button", { name: /Ollama/i });
    if (ollamaPath) fireEvent.click(ollamaPath);
    fireEvent.click(
      screen.getByRole("button", { name: /Discover options/i }),
    );
    await waitFor(() => expect(probe).toHaveBeenCalled());

    const select = await screen.findByRole("combobox", {
      name: /Chat model/i,
    });
    expect(
      screen.getByRole("option", { name: /corp-whisper-router/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("option", { name: /voice-tts-prod/ }),
    ).toBeTruthy();

    select.focus();
    expect(document.activeElement).toBe(select);
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.change(select, { target: { value: "corp-whisper-router" } });
    expect((select as HTMLSelectElement).value).toBe("corp-whisper-router");
    expect(screen.getByTestId("model-role-hint").textContent).toContain(
      "Unqualified",
    );

    const apply = screen.getByRole("button", { name: /Apply & Save/i });
    apply.focus();
    expect(document.activeElement).toBe(apply);
    fireEvent.click(apply);
    await waitFor(() => expect(onApplyAndSave).toHaveBeenCalledOnce());
    expect(onApplyAndSave.mock.calls[0]?.[0].setup.chatModel).toBe(
      "corp-whisper-router",
    );
  });
});
