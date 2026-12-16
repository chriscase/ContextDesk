import { useRef, useState } from "react";
import { ContextDeskMark } from "../components/launch/ContextDeskMark";
import { OfflineSample } from "../components/launch/OfflineSample";
import {
  peakLatency,
  sampleFiles,
  type SampleMatch,
} from "../components/launch/sampleSearch";
import "../assets/fonts/fonts.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/themes/dark.css";
import "../styles/themes/light.css";
import "../styles/studio-tokens.css";
import "../components/launch/start.css";
import "../styles/components/studio-home.css";
import "../styles/components/sample-home.css";

const [notes, releases, metrics] = sampleFiles;
const milestones = [
  { file: releases, time: "14:04", label: "Deployment" },
  { file: metrics, time: peakLatency[0], label: "Peak latency" },
  { file: releases, time: "14:10", label: "Rollback" },
  { file: notes, time: "14:12", label: "Recovery" },
];

function Milestones({ open }: { open: (hit: SampleMatch) => void }) {
  return (
    <nav className="sample-milestones" aria-label="Jump to evidence by time">
      {milestones.map(({ file, time, label }) => {
        const line = file.lines.findIndex((text) => text.includes(time + " UTC"));
        return line < 0 ? null : (
          <button
            type="button"
            key={time}
            aria-controls="sample-source"
            title={file.name + " · Line " + (line + 1)}
            onClick={() => open({ file, line })}
          >
            <time dateTime={time}>{time} UTC</time> {label}
          </button>
        );
      })}
    </nav>
  );
}

export function SampleHome({ productName }: { productName: string }) {
  const [light, setLight] = useState(false);
  const [version, setVersion] = useState(0);
  const page = useRef<HTMLDivElement>(null);
  return (
    <div className="studio-desk desk-start studio-home sample-home" ref={page}>
      <header className="start-brand">
        <ContextDeskMark size={36} /> {productName}
        <span className="start-badge">Offline sample</span>
        <div>
          <button
            type="button"
            onClick={() => {
              document.documentElement.dataset.theme = light ? "dark" : "light";
              setLight(!light);
            }}
          >
            {light ? "Dark theme" : "Light theme"}
          </button>
          <button
            type="button"
            onClick={() => {
              setVersion(version + 1);
              page.current?.scrollTo?.(0, 0);
            }}
          >
            Reset sample
          </button>
        </div>
      </header>
      <OfflineSample key={version} guide={(open) => <Milestones open={open} />} />
    </div>
  );
}
