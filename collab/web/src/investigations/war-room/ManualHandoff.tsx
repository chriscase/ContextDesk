import { useLayoutEffect, useRef, useState } from "react";
import { blank, fields, prepareReview, type ManualSummary, type Review } from "./reviewed-evidence.js";
import { RoomIcon } from "./IncidentActivity.js";

interface Props {
  verifyAccess: (signal: AbortSignal) => Promise<boolean>;
  containsCaseText: (text: string) => boolean;
  download: (json: string) => () => void;
}

// The parent keys this component by route, authority and case. An old handler
// must become inert in the replacement commit, before passive cleanup.
export function ManualHandoff(props: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ManualSummary>(blank);
  const [review, setReview] = useState<Review | null>(null);
  const [approved, setApproved] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const live = useRef(false);
  const request = useRef<AbortController | null>(null);
  const latest = useRef<Review | null>(null);
  const approval = useRef<Review | null>(null);
  const release = useRef<(() => void) | null>(null);
  const preview = useRef<HTMLPreElement>(null);

  function invalidate() {
    latest.current = null;
    approval.current = null;
    request.current?.abort();
    request.current = null;
    release.current?.();
    release.current = null;
  }

  function close() {
    invalidate();
    setDraft(blank);
    setEditing(false);
    setApproved(false);
    setReview(null);
    setPending(false);
    setError("");
    setNotice("");
  }

  useLayoutEffect(() => {
    live.current = true;
    window.addEventListener("pagehide", close);
    return () => {
      live.current = false;
      invalidate();
      window.removeEventListener("pagehide", close);
    };
  }, []);

  useLayoutEffect(() => {
    latest.current = review;
    if (review) preview.current?.focus();
  }, [review]);

  async function check(target: Review | null) {
    if (!live.current || request.current || (target && approval.current !== target)) return;
    const attempt = new AbortController();
    request.current = attempt;
    setPending(true);
    setError("");
    setNotice("");
    let authorized = false;
    try {
      authorized = await props.verifyAccess(attempt.signal);
    } catch {
      // Permission, transport and parsing failures all invalidate this draft.
    }
    if (!live.current || request.current !== attempt || attempt.signal.aborted) return;
    request.current = null;
    setPending(false);
    if (!authorized) {
      close();
      setError("Could not confirm export access. The local draft was cleared.");
      return;
    }
    if (!target) {
      setEditing(true);
      return;
    }
    if (approval.current !== target) return;
    approval.current = null;
    setApproved(false);
    try {
      release.current?.();
      release.current = props.download(target.json);
      setNotice("Download requested. Import the file manually in GrokPtah for a separate review.");
    } catch {
      setError("The browser could not start the download. Review and approve again to retry.");
    }
  }

  return (
    <section className="manual-handoff" aria-label="GrokPtah handoff">
      <header>
        <div>
          <span className="manual-kicker">Offline · Unsigned</span>
          <h4>GrokPtah handoff</h4>
        </div>
        {editing ? (
          <button type="button" onClick={close}>Discard draft</button>
        ) : (
          <button type="button" disabled={pending} onClick={() => void check(null)}>
            <RoomIcon name="edit" /> Write a summary
          </button>
        )}
      </header>
      <p>Write an unverified summary from scratch. The JSON grants no permissions, sends nothing to GrokPtah and starts no work.</p>
      {editing && (
        <div className="manual-grid">
          <form autoComplete="off" aria-label="Manual summary" onSubmit={(event) => {
            event.preventDefault();
            if (!live.current || pending || review) return;
            const result = prepareReview(draft, props.containsCaseText);
            if ("error" in result) setError(result.error);
            else setReview(result);
          }}>
            {fields.map(({ key, label, limit }) => {
              const input = {
                "aria-label": label, value: draft[key], required: true, spellCheck: false, disabled: pending,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  invalidate();
                  setDraft({ ...draft, [key]: event.currentTarget.value });
                  setReview(null);
                  setApproved(false);
                  setError("");
                  setNotice("");
                },
              };
              return (
                <label key={key}>
                  <span>{label}<small>{draft[key].length} / {limit}</small></span>
                  {key === "caseRef" ? <input {...input} autoFocus /> : (
                    <textarea {...input} rows={key === "observation" ? 3 : 2} />
                  )}
                </label>
              );
            })}
            <button className="manual-primary" type="submit" disabled={pending || !!review}>Review JSON</button>
          </form>
          <div className="manual-check">
            <h5><RoomIcon name="lock" /> {review ? "Exact file preview" : "Before you share"}</h5>
            <p>Use a new alias. Omit case IDs, titles, names, credentials, paths, private material and raw logs. Automatic checks can miss sensitive details.</p>
            {review ? (
              <>
                <pre aria-label="Exact JSON" tabIndex={0} ref={preview}>{review.json}</pre>
                <small>UTF-8 · {review.bytes} bytes · Edits require a new review.</small>
                <label className="manual-approval">
                  <input type="checkbox" checked={approved} disabled={pending}
                    onChange={(event) => {
                      if (latest.current !== review) return;
                      approval.current = event.currentTarget.checked ? review : null;
                      setApproved(event.currentTarget.checked);
                    }} />
                  I reviewed this exact JSON and approve saving it locally.
                </label>
                <button type="button" className="manual-primary" disabled={!approved || pending}
                  onClick={() => void check(review)}>Download JSON</button>
              </>
            ) : (
              <p>Review the exact file before downloading. Leaving this stage discards the draft. Only access checks contact the War Room server.</p>
            )}
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {(pending || notice) && <p role="status">{pending ? "Checking current export access…" : notice}</p>}
    </section>
  );
}
