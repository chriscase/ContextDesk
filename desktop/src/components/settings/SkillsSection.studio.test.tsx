import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as host from "../../lib/host";
import { SkillsSection } from "./SkillsSection";

const read: host.SkillDto = {
  id: "read",
  name: "Read runbook",
  description: "Check incidents",
  disabled: false,
  path: "/skills/read/SKILL.md",
  allows_write: false,
  has_module: false,
  module_id: null,
};
const write: host.SkillDto = {
  ...read,
  id: "write",
  name: "Write report",
  disabled: true,
  path: "/skills/write/SKILL.md",
  allows_write: true,
  has_module: true,
  module_id: "reporting",
};
const install: host.ModuleDto = {
  id: "reporting",
  name: "Reporting",
  version: "1",
  enabled: false,
  granted: false,
  path: "/modules/reporting",
  entrypoint: "reporting",
  requested_filesystem_roots: ["reports"],
  requested_network_hosts: [],
  requested_secret_refs: [],
  hard_write_tools: [],
  provided_tools: ["write"],
};
const request: host.SetSkillEnabledResult = {
  id: "write",
  enabled: true,
  needs_module_approval: true,
  module_id: "reporting",
  preview: "Files under reports",
  reason: "Request access",
  type_confirm_phrase: "ALLOW",
};
const click = async (name: string) => fireEvent.click(await screen.findByRole("button", { name }));

function fixtures() {
  const list = vi.spyOn(host, "hostListSkills").mockResolvedValue([read, write]);
  const modules = vi.spyOn(host, "hostListModules").mockResolvedValue([install]);
  const apply = vi.spyOn(host, "hostSetSkillEnabled").mockImplementation(async () => {
    list.mockResolvedValue([read, { ...write, disabled: false }]);
    return request;
  });
  const grant = vi.spyOn(host, "hostApproveModuleEnable").mockResolvedValue(true);
  return { list, modules, apply, grant };
}
afterEach(() => vi.restoreAllMocks());

describe("Studio skill settings", () => {
  it("distinguishes unreadable and empty, filters skills and cancels without writes", async () => {
    const { list, apply } = fixtures();
    list.mockRejectedValueOnce(new Error("private")).mockResolvedValueOnce([]);
    render(<SkillsSection studio baseId="desk" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not read");
    expect(screen.queryByText(/private/)).toBeNull();
    await click("Refresh");
    await screen.findByText(/No skills found/);
    await click("Refresh");
    await screen.findByText(read.name);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "reporting" } });
    expect(screen.queryByText(read.name)).toBeNull();
    await click("Review & enable write");
    expect(screen.getByText(/Enabling installs/)).toBeInTheDocument();
    await click("Cancel");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "enabled" } });
    expect(screen.getByText(/No matching skills/)).toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();
  });

  it("blocks a stale skill choice before changing its file", async () => {
    const { list, apply } = fixtures();
    render(<SkillsSection studio baseId="desk" />);
    await click("Review & enable write");
    list.mockResolvedValue([read, { ...write, path: "/different/SKILL.md" }]);
    await click("Enable skill");
    expect(await screen.findByText(/saved skill changed/)).toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "holds a separate grant review and rechecks the module (changed=%s)",
    async (changed) => {
      const { modules, apply, grant } = fixtures();
      render(<SkillsSection studio baseId="desk" />);
      await click("Review & enable write");
      await click("Enable skill");
      await screen.findByRole("dialog");
      expect(apply).toHaveBeenCalledWith("write", true);
      expect(screen.getByRole("button", { name: "Review & disable read" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Allow" })).toBeDisabled();
      expect(grant).not.toHaveBeenCalled();
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "ALLOW" } });
      if (changed)
        modules.mockResolvedValue([{ ...install, requested_network_hosts: ["new.example"] }]);
      await click("Allow");
      if (changed) {
        expect(await screen.findByText(/No approval was sent/)).toBeInTheDocument();
        expect(grant).not.toHaveBeenCalled();
      } else {
        await waitFor(() => expect(grant).toHaveBeenCalledWith("reporting", "allow_once", "ALLOW"));
      }
    },
  );

  it("keeps the classic enable checkbox and host module denial path", async () => {
    const { apply, grant } = fixtures();
    grant.mockResolvedValue(false);
    render(<SkillsSection baseId="desk" />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Enable skill write" }));
    await click("Deny");
    expect(apply).toHaveBeenCalledWith("write", true);
    expect(grant).toHaveBeenCalledWith("reporting", "deny", "");
  });
});
