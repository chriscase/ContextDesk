import { useEffect, useId, useRef, useState } from "react";
import {
  IconChevronRight,
  IconLogExplorer,
  IconPreflight,
  IconSettings,
  IconWorkspace,
} from "../icons";
import { ContextDeskMark } from "./ContextDeskMark";
import { OfflineSample } from "./OfflineSample";
import "../../styles/studio-tokens.css";
import "./start.css";

type StartProps = {
  productName: string;
  studioHome?: { enabled: boolean; onChange: (enabled: boolean) => void };
  onSetup: () => void;
  onOpenSettings?: (section?: string) => void;
};

/** The three illuminated layers mirror the workspace, model and check steps. */
export function DeskLayers() {
  const id = useId();
  return (
    <svg viewBox="0 0 360 330" className="start-layers" aria-hidden="true">
      <defs>
        <linearGradient id={id + "-glass"} x2="1" y2=".7">
          <stop stopColor="var(--studio-blue)" />
          <stop offset=".5" stopColor="var(--studio-primary)" />
          <stop offset="1" stopColor="var(--studio-accent)" />
        </linearGradient>
        <linearGradient id={id + "-edge"}>
          <stop stopColor="var(--studio-green)" />
          <stop offset=".5" stopColor="var(--studio-text)" />
          <stop offset="1" stopColor="var(--studio-blue)" />
        </linearGradient>
        <pattern id={id + "-grid"} width="40" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 11 20 0 40 11 20 22Z" stroke="var(--studio-on-primary)" strokeWidth=".7" opacity=".42" fill="none" />
        </pattern>
        <path id={id + "-tile"} d="M-12 -68q12 -7 24 0l103 57q20 11 0 22L12 68q-12 7 -24 0l-103 -57q-20 -11 0 -22Z" />
      </defs>
      <path
        stroke="var(--studio-accent)"
        opacity=".45"
        fill="none"
        strokeDasharray="3 6"
        d="M0 78 180 177 360 78M0 276 180 177 360 276M180 0v330M52 35v208M308 35v208"
      />
      {[2, 1, 0].map((i) => (
        <g key={i} transform={`translate(180 ${115 + i * 53})`}>
          <use href={"#" + id + "-tile"} y="7" stroke="var(--studio-blue)" fill="var(--studio-raised)" />
          <use href={"#" + id + "-tile"} fill={`url(#${id}-glass)`} fillOpacity={1 - i * .28} />
          <use href={"#" + id + "-tile"} stroke={`url(#${id}-edge)`} fill={`url(#${id}-grid)`} strokeWidth="1.5" />
        </g>
      ))}
      <path
        d="M146 132h68m-60 0v15m52-15v15m-54-51h35m-35 12h48m-48 12h29"
        stroke="var(--studio-on-primary)"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[[52, 106], [180, 22], [308, 167], [81, 231], [287, 236], [180, 308], [204, 96]].map(([x, y]) => (
        <g key={x + "-" + y} fill="var(--studio-green)">
          <circle cx={x} cy={y} r="8" opacity=".21" />
          <circle cx={x} cy={y} r="3" />
        </g>
      ))}
    </svg>
  );
}

export function StartScreen({ productName, onSetup, onOpenSettings, studioHome }: StartProps) {
  const [sample, setSample] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => {
    main.current?.querySelector("h1")?.focus();
  }, [sample]);

  return (
    <div className="studio-desk desk-start" ref={main}>
      <header className="start-brand">
        <ContextDeskMark size={36} /> {productName}
        {sample ? (
          <span className="start-badge">Offline sample</span>
        ) : onOpenSettings ? (
          <button type="button" onClick={() => onOpenSettings("health")}>
            <IconPreflight /> Setup checks
          </button>
        ) : null}
      </header>
      {sample ? (
        <OfflineSample onBack={() => setSample(false)} onSetup={onSetup} />
      ) : (
        <main className="start-options">
          <div className="start-art">
            <DeskLayers />
            <h1 tabIndex={-1}>Where will you work?</h1>
            <p>Bring files, notes and logs together on this computer.</p>
          </div>
          <section aria-label="Get started">
            <h2>Get started</h2>
            <button type="button" className="start-path" onClick={onSetup}>
              <IconWorkspace />
              <span>
                <strong>Start on this computer</strong>
                Pick a folder and a model. Use Ollama to stay local.
              </span>
              <IconChevronRight />
            </button>
            <button type="button" className="start-path start-path--sample" onClick={() => setSample(true)}>
              <IconLogExplorer />
              <span>
                <strong>Try sample data</strong>
                Trace a checkout slowdown across three files. No account, key or download needed.
              </span>
              <IconChevronRight />
            </button>
            {onOpenSettings ? (
              <button type="button" className="start-path" onClick={() => onOpenSettings("workspace")}>
                <IconSettings />
                <span>
                  <strong>Open workspace settings</strong>
                  Choose specific folders and review permissions.
                </span>
                <IconChevronRight />
              </button>
            ) : null}
            {studioHome ? (
              <label className="start-preference">
                <input
                  type="checkbox"
                  checked={studioHome.enabled}
                  onChange={(event) => studioHome.onChange(event.currentTarget.checked)}
                />
                <span>
                  <strong>Show workspace Home in new chats</strong>
                  Try the new sidebar, chat layout and Home. Change this anytime in Appearance.
                </span>
              </label>
            ) : null}
          </section>
        </main>
      )}
    </div>
  );
}
