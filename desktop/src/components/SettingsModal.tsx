/** Settings shell (#147); section UI lives under `./settings/*`. */
import type { ReactNode } from "react";
import type { AppSetupState, PreflightReport } from "../lib/preflight";
import type { ModelReadinessUpdate } from "../lib/modelReadiness";
import { helpPageForSettingsSection } from "../lib/help";
import { AppearanceSection, type AppearanceSectionProps } from "./settings/AppearanceSection";
import { AiSection } from "./settings/AiSection";
import { BackupSection } from "./settings/BackupSection";
import { ConnectorsSection } from "./settings/ConnectorsSection";
import { GeneralSection } from "./settings/GeneralSection";
import { ModulesSection } from "./settings/ModulesSection";
import { SkillsSection } from "./settings/SkillsSection";
import { PreflightSection } from "./settings/PreflightSection";
import { WorkspaceSection } from "./settings/WorkspaceSection";
import {
  useSettingsController,
  type SettingsSection,
} from "./settings/useSettingsController";
import {
  IconAi,
  IconAppearance,
  IconClose,
  IconConnectors,
  IconModules,
  IconPreflight,
  IconSkills,
  IconSliders,
  IconWorkspace,
} from "./icons";
export type { SettingsSection };

type Props = Omit<AppearanceSectionProps, "baseId" | "uiScale"> & {
  open: boolean;
  initialSection?: SettingsSection;
  setup: AppSetupState;
  /** Type scale multiplier (#151). */
  uiScale?: AppearanceSectionProps["uiScale"];
  onClose: () => void;
  onSaveSetup: (next: AppSetupState) => void;
  onRecheckHost?: () => void | Promise<void>;
  /** Curated model visibility changed — re-list the pickers (#678). */
  onCurationChanged?: () => void | Promise<void>;
  onModelReadinessChanged?: ModelReadinessUpdate;
  hostReport?: PreflightReport | null;
  /** Leave Settings and open a contextual bundled Help page. */
  onOpenHelp?: (pageId: string) => void;
};

/** Grouped IA (#396): Core / Sources / Extensions / Preferences / System / Health */
const NAV: {
  id: SettingsSection;
  label: string;
  icon: ReactNode;
  group: string;
}[] = [
  { id: "workspace", label: "Workspace", icon: <IconWorkspace />, group: "Core" },
  { id: "backup", label: "Backup", icon: <IconWorkspace />, group: "Core" },
  { id: "ai", label: "AI / Models", icon: <IconAi />, group: "Core" },
  {
    id: "connectors",
    label: "Connectors",
    icon: <IconConnectors />,
    group: "Sources",
  },
  { id: "modules", label: "Modules", icon: <IconModules />, group: "Extensions" },
  { id: "skills", label: "Skills", icon: <IconSkills />, group: "Extensions" },
  {
    id: "appearance",
    label: "Appearance",
    icon: <IconAppearance />,
    group: "Preferences",
  },
  { id: "general", label: "General", icon: <IconSliders />, group: "System" },
  {
    id: "health",
    label: "Health",
    icon: <IconPreflight />,
    group: "Health",
  },
];

export function SettingsModal({
  open,
  initialSection = "workspace",
  setup,
  theme,
  onThemeChange,
  uiScale = "100",
  onUiScaleChange,
  studioHome,
  onClose,
  onSaveSetup,
  onRecheckHost,
  onCurationChanged,
  onModelReadinessChanged,
  hostReport,
  onOpenHelp,
}: Props) {
  const c = useSettingsController({
    open,
    initialSection,
    setup,
    onClose,
    onSaveSetup,
    onRecheckHost,
    hostReport,
  });

  // Hooks run even when closed (controller); no section UI when closed.
  if (!open) return null;

  return (
    <div className={studioHome?.enabled ? "settings-page studio-desk studio-settings" : "settings-page"} role="region" aria-label="Settings">
      <div className="settings-panel settings-panel--page">
        <nav className="settings-nav" aria-label="Settings sections">
          <div className="settings-nav__title">Settings</div>
          {NAV.map((item, idx) => {
            const prev = NAV[idx - 1];
            const showGroup = !prev || prev.group !== item.group;
            return (
              <div key={item.id}>
                {showGroup ? (
                  <div className="settings-nav__group">{item.group}</div>
                ) : null}
                <button
                  type="button"
                  className="settings-nav__item"
                  data-active={
                    c.section === item.id ||
                    (item.id === "health" && c.section === "preflight")
                      ? "true"
                      : "false"
                  }
                  onClick={() => c.setSection(item.id)}
                >
                  <span className="settings-nav__icon" aria-hidden>
                    {item.icon}
                  </span>
                  <span className="settings-nav__label">{item.label}</span>
                </button>
              </div>
            );
          })}
        </nav>
        <div className="settings-body">
          <header className="settings-header">
            <div className="settings-header__title">
              {NAV.find((n) => n.id === c.section)?.label}
            </div>
            <div className="settings-header__actions">
              {onOpenHelp ? (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() =>
                    onOpenHelp(helpPageForSettingsSection(c.section))
                  }
                >
                  Learn more
                </button>
              ) : null}
              <button
                type="button"
                className="icon-btn"
                onClick={c.requestClose}
                title="Close"
              >
                <IconClose />
              </button>
            </div>
          </header>
          <div className="settings-content">
            {c.section === "health" || c.section === "preflight" ? (
              <PreflightSection
                report={c.report}
                onRecheck={c.recheck}
                onFix={c.fix}
                checking={c.checking}
                defaultWorkspace={c.defaultWs}
                defaultWorkspaceBusy={c.defaultWsBusy}
                onUseDefaultWorkspace={() =>
                  void c.applyDefaultWorkspace({ persist: true })
                }
              />
            ) : null}

            {c.section === "workspace" ? (
              <WorkspaceSection
                baseId={c.baseId}
                draft={c.draft}
                setDraft={c.setDraft}
                defaultWs={c.defaultWs}
                defaultWsBusy={c.defaultWsBusy}
                addRoot={c.addRoot}
                applyDefaultWorkspace={c.applyDefaultWorkspace}
              />
            ) : null}

            {c.section === "backup" ? <BackupSection /> : null}

            {c.section === "ai" ? (
              <AiSection
                studio={studioHome?.enabled}
                baseId={c.baseId}
                draft={c.draft}
                setDraft={c.setDraft}
                candidates={c.candidates}
                apiKeyDraft={c.apiKeyDraft}
                setApiKeyDraft={c.setApiKeyDraft}
                probeNote={c.probeNote}
                remoteUrlCheck={c.remoteUrlCheck}
                urlError={c.urlError}
                recheck={c.recheck}
                checking={c.checking}
                onApplyAndSave={c.applyAndSaveAi}
                onCurationChanged={onCurationChanged}
                onModelReadinessChanged={onModelReadinessChanged}
              />
            ) : null}

            {c.section === "connectors" ? (
              <ConnectorsSection
                studio={studioHome?.enabled}
                baseId={c.baseId}
                draft={c.draft}
                setDraft={c.setDraft}
                newsSources={c.newsSources}
                setNewsSources={c.setNewsSources}
                newsByGroup={c.newsByGroup}
                setSourceEnabled={c.setSourceEnabled}
                setGroupEnabled={c.setGroupEnabled}
                connectors={c.connectors}
                setConnectors={c.setConnectors}
                connectorKinds={c.connectorKinds}
                newConnectorKind={c.newConnectorKind}
                setNewConnectorKind={c.setNewConnectorKind}
                connectorsNote={c.connectorsNote}
                pgPasswordDrafts={c.pgPasswordDrafts}
                setPgPasswordDrafts={c.setPgPasswordDrafts}
                httpBearerDrafts={c.httpBearerDrafts}
                setHttpBearerDrafts={c.setHttpBearerDrafts}
                cfTokenDraft={c.cfTokenDraft}
                setCfTokenDraft={c.setCfTokenDraft}
                cfStatus={c.cfStatus}
                setCfStatus={c.setCfStatus}
                confluenceUrlError={c.confluenceUrlError}
                xTokenDraft={c.xTokenDraft}
                setXTokenDraft={c.setXTokenDraft}
                xStatus={c.xStatus}
                setXStatus={c.setXStatus}
              />
            ) : null}

            {c.section === "modules" ? (
              <ModulesSection baseId={c.baseId} />
            ) : null}

            {c.section === "skills" ? (
              <SkillsSection baseId={c.baseId} studio={studioHome?.enabled} />
            ) : null}

            {c.section === "appearance" ? (
              <AppearanceSection
                baseId={c.baseId}
                theme={theme}
                onThemeChange={onThemeChange}
                uiScale={uiScale}
                studioHome={studioHome}
                onUiScaleChange={onUiScaleChange}
              />
            ) : null}

            {c.section === "general" ? (
              <GeneralSection
                baseId={c.baseId}
                draft={c.draft}
                routerBudget={c.routerBudget}
                setRouterBudget={c.setRouterBudget}
              />
            ) : null}
          </div>
          <footer className="settings-footer">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={c.requestClose}
            >
              Cancel{c.dirty ? " (unsaved)" : ""}
            </button>
            <button type="button" className="btn btn--primary" onClick={c.save}>
              Save
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
