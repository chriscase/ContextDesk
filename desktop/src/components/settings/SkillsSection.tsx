/**
 * Settings → Skills (#137 / #38 follow-through).
 * Enable/disable is UI-originated and persisted in SKILL.md frontmatter.
 * Skills that ship module.toml may request module capability approval on enable.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  hostApproveModuleEnable,
  hostListSkills,
  hostListModules,
  type ModuleDto,
  hostSetSkillEnabled,
  type SkillDto,
} from "../../lib/host";

import { IconRefresh, IconSkills } from "../icons";
import "../../styles/components/studio-skills.css";

export type SkillsSectionProps = {
  studio?: boolean;
  baseId: string;
};

async function currentModule(id: string) {
  return (await hostListModules()).find((m) => m.id === id) ?? null;
}

export function SkillsSection({ baseId, studio = false }: SkillsSectionProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [review, setReview] = useState<SkillDto | null>(null);
  const [listing, setListing] = useState(true);
  const [listError, setListError] = useState(false);
  const latest = useRef(0);
  const mounted = useRef(false);
  const prompt = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [skills, setSkills] = useState<SkillDto[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{
    skillId: string;
    moduleId: string;
    skill: SkillDto;
    module: ModuleDto | null;
    preview: string;
    reason: string;
    typeConfirm: string | null;
  } | null>(null);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (studio && (pending || review)) prompt.current?.focus();
  }, [studio, pending, review]);

  const refresh = useCallback(async () => {
    const ticket = ++latest.current;
    setListError(false);
    setListing(true);
    try {
      const list = await hostListSkills();
      if (ticket === latest.current) setSkills(list);
    } catch (e) {
      if (ticket !== latest.current) return;
      if (studio) {
        setListError(true);
        setSkills([]);
      } else setNote(e instanceof Error ? e.message : "Could not list skills");
    } finally {
      if (ticket === latest.current) setListing(false);
    }
  }, [studio]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onToggle = async (s: SkillDto, enable: boolean) => {
    if (busy || pending) return;
    setBusy(true);
    setNote(null);
    setReview(null);
    try {
      if (studio) {
        const current = (await hostListSkills()).find((item) => item.id === s.id);
        if (!mounted.current) return;
        if (JSON.stringify(current) !== JSON.stringify(s)) {
          setNote("The saved skill changed. Review its current settings before continuing.");
          await refresh();
          return;
        }
      }
      const r = await hostSetSkillEnabled(s.id, enable);
      if (
        studio &&
        (r.id !== s.id ||
          r.enabled !== enable ||
          (r.needs_module_approval && (!r.module_id || r.module_id !== s.module_id)))
      ) {
        setNote("Could not confirm the skill change. Check its current settings.");
        await refresh();
        return;
      }
      if (r.needs_module_approval && r.module_id) {
        const installed = studio ? await currentModule(r.module_id).catch(() => null) : null;
        setPending({
          skill: { ...s, disabled: false },
          module: installed,
          skillId: s.id,
          moduleId: r.module_id,
          preview: r.preview ?? "",
          reason: r.reason ?? "Module capability grant required",
          typeConfirm: r.type_confirm_phrase,
        });
        setTyped("");
        setNote(`Skill ${s.id} enabled. Review module capabilities to attach tools.`);
        await refresh();
        return;
      }
      setNote(
        r.enabled
          ? r.module_id
            ? `Enabled ${s.id} (module ${r.module_id} ready).`
            : `Enabled ${s.id} — visible in agent catalog on next turn.`
          : `Disabled ${s.id}`,
      );
      await refresh();
    } catch (e) {
      if (studio) {
        setNote(
          "Could not confirm the change. Check the skill and any installed module before retrying.",
        );
        await refresh();
      } else setNote(e instanceof Error ? e.message : "Skill toggle failed");
    } finally {
      setBusy(false);
    }
  };

  const onApprove = async (allow: boolean) => {
    if (!pending || busy) return;
    setBusy(true);
    try {
      if (studio && allow) {
        const [current, installed] = await Promise.all([
          hostListSkills(),
          currentModule(pending.moduleId),
        ]);
        if (!mounted.current) return;
        if (
          !pending.module ||
          JSON.stringify(installed) !== JSON.stringify(pending.module) ||
          JSON.stringify(current.find((s) => s.id === pending.skillId)) !==
            JSON.stringify(pending.skill)
        ) {
          setPending(null);
          setNote("The skill or module changed. No approval was sent. Review it in Modules.");
          await refresh();
          return;
        }
      }
      const ok = await hostApproveModuleEnable(
        pending.moduleId,
        allow ? "allow_once" : "deny",
        pending.typeConfirm ? typed : undefined,
      );
      setPending(null);
      setNote(
        ok
          ? `Module ${pending.moduleId} granted for skill ${pending.skillId}.`
          : `Capability grant denied for ${pending.moduleId}. Skill stays enabled as text-only.`,
      );
      await refresh();
    } catch (e) {
      if (studio) {
        setPending(null);
        setNote("Could not confirm the module decision. Check Modules before trying again.");
        await refresh();
      } else setNote(e instanceof Error ? e.message : "Approval failed");
    } finally {
      setBusy(false);
    }
  };

  const term = query.trim().toLowerCase();
  const filtered = skills.filter(
    (s) =>
      [s.id, s.name, s.description, s.module_id].some((text) =>
        text?.toLowerCase().includes(term),
      ) &&
      (filter === "enabled"
        ? !s.disabled
        : filter === "disabled"
          ? s.disabled
          : filter === "write"
            ? s.allows_write
            : filter === "module"
              ? s.has_module
              : true),
  );
  const locked = busy || !!review || !!pending;

  return (
    <div className={studio ? "studio-skills" : undefined}>
      {studio ? (
        <div className="skill-heading">
          <IconSkills />
          <div>
            <h3>Skill library</h3>
            <p>
              Skills are playbooks for the agent. Pinning a skill to a chat selects it without
              granting permissions. Host rules still apply.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            disabled={locked || listing}
            onClick={() => {
              setNote(null);
              void refresh();
            }}
          >
            <IconRefresh /> Refresh
          </button>
        </div>
      ) : (
        <p className="section-lead">
          Skills are markdown playbooks injected into the agent. Write-claiming skills start{" "}
          <strong>disabled</strong> until you enable them here (closes the #38 dead-end). Enabling
          is persisted in frontmatter so re-discovery does not silently re-disable. Skills never
          grant HardWrite or expand allowlists — host policy still applies.
        </p>
      )}

      {note ? (
        <p className="field__hint" role="status">
          {note}
        </p>
      ) : null}

      {pending ? (
        <div
          className="settings-connector-block"
          ref={prompt}
          tabIndex={-1}
          role="dialog"
          aria-labelledby={`${baseId}-skill-mod-title`}
        >
          <h3 className="settings-connector-block__title" id={`${baseId}-skill-mod-title`}>
            Module capability approval
          </h3>
          {studio && (
            <p>
              Allowing tools saves a grant for <code>{pending.moduleId}</code> and enables the
              module. Denying keeps the playbook enabled without this grant.
            </p>
          )}
          <p className="field__hint">{pending.reason}</p>
          {studio && !pending.module && (
            <p role="alert">
              The installed module could not be verified. Deny this request and review Modules.
            </p>
          )}
          <pre className="tool-row__detail">{pending.preview}</pre>
          {pending.typeConfirm ? (
            <label className="field">
              <span className="field__label">
                Type <code>{pending.typeConfirm}</code> to confirm
              </span>
              <input
                className="field__control"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                disabled={busy}
                autoComplete="off"
              />
            </label>
          ) : null}
          <div className="workspace-root-actions">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={busy}
              onClick={() => void onApprove(false)}
            >
              Deny
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={
                busy ||
                (studio && !pending.module) ||
                Boolean(pending.typeConfirm && typed.trim() !== pending.typeConfirm)
              }
              onClick={() => void onApprove(true)}
            >
              Allow
            </button>
          </div>
        </div>
      ) : null}

      {studio ? (
        <>
          <div className="skill-search">
            <input
              className="field__control"
              type="search"
              aria-label="Search skills"
              value={query}
              disabled={locked}
              placeholder="Search skills or modules…"
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="field__control"
              aria-label="Filter skills"
              value={filter}
              disabled={locked}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All skills</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
              <option value="write">Requests writes</option>
              <option value="module">Includes a module</option>
            </select>
          </div>
          {listing ? (
            <p role="status">Reading installed skills…</p>
          ) : listError ? (
            <p role="alert">Could not read installed skills. Refresh to try again.</p>
          ) : !skills.length ? (
            <p>No skills found. Add a SKILL.md file to the workspace skills directory.</p>
          ) : !filtered.length ? (
            <p role="status">No matching skills. Try a different search or filter.</p>
          ) : (
            <>
              <p role="status">
                {filtered.length} of {skills.length} installed ·{" "}
                {skills.filter((s) => !s.disabled).length} enabled
              </p>
              <ul className="skill-list" aria-label="Skills">
                {filtered.map((s) => (
                  <li key={s.id}>
                    <div className="skill-card">
                      <div>
                        <h4>{s.name}</h4>
                        <span>{s.id}</span>
                      </div>
                      <b data-enabled={!s.disabled}>{s.disabled ? "Disabled" : "Enabled"}</b>
                    </div>
                    <p>{s.description || "No description provided."}</p>
                    <div className="skill-tags">
                      {s.allows_write && <span>Requests writes</span>}
                      <span>
                        {s.has_module ? "Module · " + (s.module_id || "Unknown") : "Playbook only"}
                      </span>
                    </div>
                    <div className="skill-card">
                      <details>
                        <summary>Skill file</summary>
                        <code>{s.path}</code>
                      </details>
                      {review?.id !== s.id && (
                        <button
                          className="btn"
                          type="button"
                          disabled={locked}
                          aria-label={`Review & ${s.disabled ? "enable" : "disable"} ${s.id}`}
                          onClick={() => {
                            setNote(null);
                            setReview(s);
                          }}
                        >
                          {s.disabled ? "Review & enable" : "Review & disable"}
                        </button>
                      )}
                    </div>
                    {review?.id === s.id && (
                      <div
                        ref={prompt}
                        role="group"
                        tabIndex={-1}
                        aria-label="Review skill change"
                        className="skill-confirm"
                      >
                        <strong>
                          {s.disabled ? "Enable" : "Disable"} {s.name}?
                        </strong>
                        <p>
                          This immediately updates <code>{s.path}</code> for future turns. Canceling
                          Settings later will keep the change. Chat pins stay the same.
                        </p>
                        {s.allows_write && s.disabled && (
                          <p>
                            This playbook requests writes. Host permissions and allowed paths still
                            apply.
                          </p>
                        )}
                        {s.has_module && (
                          <p>
                            {s.disabled
                              ? "Enabling installs the module. Tools with existing grants or no required capabilities may become available immediately. New grants require a separate review."
                              : "Disabling the playbook leaves the module and any existing grants in place. Manage them in Modules."}
                          </p>
                        )}
                        <div className="workspace-root-actions">
                          <button type="button" className="btn" onClick={() => setReview(null)}>
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn--primary"
                            onClick={() => void onToggle(s, s.disabled)}
                          >
                            {s.disabled ? "Enable skill" : "Disable skill"}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <>
          <h3 className="settings-connector-block__title">Installed skills</h3>
          {skills.length === 0 ? (
            <p className="field__hint">
              No skills found. Save one via the agent <code>save_skill</code> tool (SoftWrite) or
              add <code>SKILL.md</code> under the workspace skills directory.
            </p>
          ) : (
            <ul className="settings-list" aria-label="Skills">
              {skills.map((s) => (
                <li key={s.id} className="settings-list-row">
                  <div>
                    <div className="settings-list-row__title">
                      {s.name}{" "}
                      <span className="field__hint">
                        ({s.id}
                        {s.allows_write ? " · write-claiming" : ""}
                        {s.has_module
                          ? ` · ships tools${s.module_id ? ` ${s.module_id}` : ""}`
                          : ""}
                        )
                      </span>
                    </div>
                    <div className="settings-list-row__detail">
                      {s.description || "—"}
                      <br />
                      {s.disabled ? "disabled" : "enabled"} · <code>{s.path}</code>
                    </div>
                    <div className="workspace-root-actions">
                      <label className="toggle-row">
                        <input
                          type="checkbox"
                          checked={!s.disabled}
                          disabled={busy}
                          onChange={(e) => void onToggle(s, e.target.checked)}
                          aria-label={`${s.disabled ? "Enable" : "Disable"} skill ${s.id}`}
                        />
                        <span>Enabled</span>
                      </label>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
