import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconChevronLeft, IconChevronRight, IconFile, IconLogExplorer } from "../icons";
import {
  latencySamples,
  peakLatency as peak,
  sampleFiles,
  searchSample,
  type SampleMatch,
} from "./sampleSearch";

const examples = ["Why was checkout slow?", "What changed at 14:04?", "How did checkout recover?"];

function LatencyChart() {
  const points = latencySamples.map(([, ms], i) => `${i * 20},${74 - ms / 28}`).join(" ");
  return (
    <div className="sample-chart">
      <div>
        <strong>Checkout latency · p95</strong>
        <span>Peak {peak[1].toLocaleString()} ms at {peak[0]} UTC</span>
      </div>
      <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 10H300M0 40H300M0 70H300" stroke="currentColor" strokeOpacity=".24" strokeDasharray="3 4" />
        <polygon points={`0,80 ${points} 300,80`} fill="currentColor" opacity=".12" />
        <polyline points={points} stroke="currentColor" fill="none" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div><span>{latencySamples[0][0]}</span><span>UTC</span><span>{latencySamples.at(-1)?.[0]}</span></div>
    </div>
  );
}

type SampleProps =
  | { onBack: () => void; onSetup: () => void }
  | { guide: (open: (match: SampleMatch) => void) => ReactNode };

/** Deliberately receives no setup, chat, host or storage handles. */
export function OfflineSample(props: SampleProps) {
  const [draft, setDraft] = useState(examples[0]!);
  const [asked, setAsked] = useState("");
  const [active, setActive] = useState<SampleMatch | null>(null);
  const source = useRef<HTMLElement>(null);
  const results = searchSample(asked);

  // Focus the updated pane after its accessible name and citation change.
  useEffect(() => {
    if (active) {
      source.current?.focus();
      source.current?.querySelector("mark")?.scrollIntoView?.({ block: "nearest" });
    }
  }, [active]);

  function search(question: string) {
    setDraft(question);
    setAsked(question.trim());
    setActive(null);
  }

  return (
    <main className="offline-sample">
      {"onSetup" in props && (
        <div className="start-actions">
          <button type="button" onClick={props.onBack}><IconChevronLeft /> Back</button>
          <button type="button" className="start-primary" onClick={props.onSetup}>
            Set up my workspace <IconChevronRight />
          </button>
        </div>
      )}
      <h1 tabIndex={-1}>Investigate checkout latency</h1>
      <p>Search three sample files by keyword. Questions stay here and disappear when you leave.</p>
      <form
        className="sample-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) search(draft);
        }}
      >
        <IconLogExplorer />
        <input
          type="text"
          aria-label="Ask about the sample files"
          value={draft}
          maxLength={240}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setDraft(event.currentTarget.value)}
        />
        <button className="start-primary" type="submit" disabled={!draft.trim()}>Search sample</button>
      </form>
      <div className="sample-examples" role="group" aria-label="Search examples">
        {examples.map((question) => (
          <button key={question} type="button" onClick={() => search(question)}>{question}</button>
        ))}
      </div>
      {"guide" in props && props.guide(setActive)}
      <div className="sample-panes">
        <section aria-label="Sample search results">
          <h2>{asked ? "Matching passages" : "Sample sources"}</h2>
          <p role="status">
            {asked
              ? results.length
                ? `${results.length} of ${sampleFiles.length} files matched “${asked}”. Select a passage to view the source.`
                : "No matching passage. Try checkout, database or rollback."
              : "Run a search or inspect the original files. No AI model is involved."}
          </p>
          {asked ? results.map((hit, index) => (
            <button
              type="button"
              key={hit.file.name}
              className="sample-hit"
              aria-controls="sample-source"
              aria-pressed={active?.file === hit.file && active.line === hit.line}
              onClick={() => setActive(hit)}
            >
              <span>{hit.file.lines[hit.line]}</span>
              <strong><span>[{index + 1}]</span>{hit.file.name} · Line {hit.line + 1} <IconChevronRight /></strong>
            </button>
          )) : sampleFiles.map((file) => (
            <button
              type="button"
              key={file.name}
              className="sample-file"
              aria-controls="sample-source"
              onClick={() => setActive({ file, line: 0 })}
            >
              <IconFile /> {file.name}
              <span>{file.lines.length} lines</span> <IconChevronRight />
            </button>
          ))}
        </section>
        <section
          ref={source}
          id="sample-source"
          aria-label={active ? `${active.file.name}, line ${active.line + 1}` : "Sample metrics"}
          tabIndex={-1}
        >
          {active ? (
            <>
              <h2>{active.file.name}</h2>
              <p>Sample source · Line {active.line + 1} of {active.file.lines.length}</p>
              <ol className="sample-lines">
                {active.file.lines.map((line, i) => (
                  <li key={line} aria-current={i === active.line ? "true" : undefined}>
                    {i === active.line ? <mark>{line}</mark> : line}
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => setActive(null)}>Show latency chart</button>
            </>
          ) : (
            <>
              <h2>Incident timeline</h2>
              <LatencyChart />
              <button
                type="button"
                className="sample-file"
                onClick={() => setActive({ file: sampleFiles[2]!, line: 0 })}
              >
                <IconFile /> View metric records <IconChevronRight />
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
