import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as host from "../../lib/host";
import type { AppSetupState } from "../../lib/preflight";
import { ConnectorsSection, type ConnectorsSectionProps } from "./ConnectorsSection";
import { ModelScope } from "./SettingsPreview";

function profile(): AppSetupState {
  return {
    dataDirWritable: true,
    workspaceName: "Workspace",
    workspaceRoots: [],
    providerKind: "ollama",
    providerLabel: "Ollama",
    chatModel: "local-model",
    baseUrl: "http://127.0.0.1:11434",
    hasApiKey: false,
    ollamaReachable: null,
    remoteReachable: null,
    confluence: {
      enabled: true,
      baseUrl: "https://wiki.example.org",
      spaces: "",
      hasToken: false,
    },
  };
}

function sourceProps(): ConnectorsSectionProps {
  return {
    baseId: "test", studio: true, draft: profile(), setDraft: vi.fn(),
    newsSources: [], setNewsSources: vi.fn(), newsByGroup: [],
    setSourceEnabled: vi.fn(), setGroupEnabled: vi.fn(),
    connectors: [{
      id: "metrics", kind: "http", enabled: true, label: "Metrics",
      settings: { get_routes: ["/health", "/status"] },
    }],
    setConnectors: vi.fn(), connectorKinds: [], newConnectorKind: "sqlite",
    setNewConnectorKind: vi.fn(), connectorsNote: null,
    pgPasswordDrafts: {}, setPgPasswordDrafts: vi.fn(),
    httpBearerDrafts: { metrics: "example-draft-only" }, setHttpBearerDrafts: vi.fn(),
    cfTokenDraft: "example-wiki-entry", setCfTokenDraft: vi.fn(),
    cfStatus: null, setCfStatus: vi.fn(), confluenceUrlError: null,
    xTokenDraft: "", setXTokenDraft: vi.fn(), xStatus: null, setXStatus: vi.fn(),
  };
}

afterEach(() => vi.restoreAllMocks());

describe("Opt-in source access", () => {
  it("labels unfiltered wiki access and focuses the filtered source without saving", () => {
    const save = vi.spyOn(host, "hostSaveConfluence");
    const props = sourceProps();
    const view = render(<ConnectorsSection {...props} studio={false} />);
    expect(screen.queryByRole("region", { name: "Source access" })).toBeNull();
    view.rerender(<ConnectorsSection {...props} />);
    const panel = screen.getByRole("region", { name: "Source access" });
    expect(panel.textContent).toContain("all spaces this account can read");
    expect(panel.textContent).not.toContain("example-draft-only");
    expect(panel.textContent).not.toContain("example-wiki-entry");
    const fields = within(panel);
    fireEvent.change(fields.getByRole("searchbox"), { target: { value: "metrics" } });
    expect(fields.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(fields.getByRole("button", { name: /2 exact GET routes/ }));
    expect(document.activeElement?.id).toBe("test-http-routes-metrics");
    expect(save).not.toHaveBeenCalled();
  });

  it.each([
    ["Test connection", "Save Confluence and test"],
    ["Discover spaces", "Save Confluence and discover"],
  ])("requires separate confirmation for %s, including after a cancelled check", async (label, approve) => {
    const save = vi.spyOn(host, "hostSaveConfluence").mockResolvedValue({
      enabled: true, spaces: ["OPS"], base_url: "https://wiki.example.org", pat_ref: null,
    });
    const test = vi.spyOn(host, "hostTestConfluence").mockResolvedValue("Reachable");
    const discover = vi.spyOn(host, "hostListConfluenceSpaces").mockResolvedValue([]);
    const props = sourceProps();
    props.draft.confluence.spaces = "OPS";
    render(<ConnectorsSection {...props} />);
    const original = screen.getByRole("button", { name: label });
    fireEvent.click(original);
    const prompt = screen.getByRole("group", { name: "Confirm Confluence save" });
    expect(prompt.textContent).toContain("stores the new token");
    expect(prompt.textContent).not.toContain(props.cfTokenDraft);
    const cancel = within(prompt).getByRole("button", { name: "Cancel check" });
    expect(cancel).toBe(document.activeElement);
    fireEvent.click(cancel);
    expect(document.activeElement).toBe(original);
    expect(save).not.toHaveBeenCalled();
    expect(test).not.toHaveBeenCalled();
    expect(discover).not.toHaveBeenCalled();
    fireEvent.click(original);
    fireEvent.click(screen.getByRole("button", { name: approve }));
    await waitFor(() => expect(props.setCfStatus).toHaveBeenCalledWith(
      expect.stringContaining("Confluence settings saved"),
    ));
    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ spaces: "OPS" }));
    expect(test).toHaveBeenCalledTimes(label === "Test connection" ? 1 : 0);
    expect(discover).toHaveBeenCalledTimes(label === "Discover spaces" ? 1 : 0);
  });

  it("does not run a remote check if saving failed", async () => {
    vi.spyOn(host, "hostSaveConfluence").mockRejectedValue(new Error("Keychain unavailable"));
    const test = vi.spyOn(host, "hostTestConfluence");
    const props = sourceProps();
    render(<ConnectorsSection {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Test connection" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Confluence and test" }));
    await waitFor(() => expect(props.setCfStatus).toHaveBeenCalledWith("Keychain unavailable"));
    expect(test).not.toHaveBeenCalled();
  });
});

describe("Model scope before sending", () => {
  it("distinguishes local from network targets and never displays key files or endpoint credentials", () => {
    const props = { wizard: false, keyEntered: false, qualificationId: "checks" };
    const view = render(<ModelScope {...props} draft={profile()} />);
    const panel = screen.getByRole("region", { name: "Model access" });
    expect(panel.textContent).toContain("Loopback");
    expect(panel.textContent).toContain("Discovery alone does not verify tool support");
    const draft: AppSetupState = {
      ...profile(), providerKind: "openai_compatible",
      baseUrl: "https://127.0.0.1.example.org", localOnly: true,
      apiKeyFilePath: "/test/credential-file",
    };
    view.rerender(<ModelScope {...props} draft={draft} />);
    expect(panel.textContent).toContain("Network");
    expect(panel.textContent).toContain("conflicts with the local-only profile");
    expect(panel.textContent).toContain("File selected");
    expect(panel.textContent).not.toContain("credential-file");
    view.rerender(<ModelScope {...props} draft={{ ...draft, localOnly: false }} />);
    expect(panel.textContent).toContain("API charges may apply separately");
    view.rerender(<ModelScope {...props} draft={{ ...draft, baseUrl: "https://sample-user@example.org" }} />);
    expect(panel.textContent).toContain("Unknown");
    expect(panel.textContent).not.toContain("sample-user");
  });
});
