import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Msg } from "../../lib/session";
import {
  acceptAnswer,
  answerOrigin,
  checkAnswer,
  type CheckedAnswer,
  type AnswerScope,
} from "../../lib/engine/answerMemory";
import { IconPin, IconCheck } from "../icons";
import "../../styles/components/answer-memory.css";

type Props = {
  msg: Msg;
  scope: AnswerScope;
  browse: (path: string | null) => void;
  onSaved?: () => void;
};

export function MessageRowMemory(props: Props) {
  const [open, setOpen] = useState(false);
  const origin = answerOrigin(props.scope, props.msg.id);
  const saved = origin?.savedId;
  if (!origin) {
    return (
      <button
        type="button"
        className="answer-memory-trigger"
        title="The original workspace of this answer could not be verified. View existing proposals without copying anything."
        onClick={() => props.browse("memory:review-inbox")}
      >
        <IconPin /> Review memory inbox
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        className="answer-memory-trigger"
        aria-haspopup={saved ? undefined : "dialog"}
        onClick={() => (saved ? props.browse(saved) : setOpen(true))}
      >
        {saved ? <IconCheck /> : <IconPin />}
        {saved ? "View saved memory" : "Review for memory"}
      </button>
      {open && <ReviewDialog {...props} dismiss={() => setOpen(false)} />}
    </>
  );
}

type Phase = "checking" | "review" | "saving" | "blocked" | "uncertain" | "saved";

function ReviewDialog({
  msg,
  scope,
  onSaved,
  browse,
  dismiss,
}: Props & { dismiss: () => void }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [review, setReview] = useState<CheckedAnswer | null>(null);
  const [content, setContent] = useState("");
  const [approved, setApproved] = useState(false);
  const [redacted, setRedacted] = useState(false);
  const [initial] = useState({ scope, msg });
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);
  const label = useId();
  const saving = phase === "saving";

  useLayoutEffect(() => {
    const el = dialog.current;
    mounted.current = true;
    if (el?.showModal) el.showModal();
    else el?.setAttribute("open", "");
    return () => {
      mounted.current = false;
      el?.close?.();
    };
  }, []);
  useLayoutEffect(() => {
    if (
      scope !== initial.scope ||
      msg.content !== initial.msg.content ||
      msg.id !== initial.msg.id
    ) {
      mounted.current = false;
      dismiss();
    }
  }, [scope, msg, initial, dismiss]);

  useEffect(() => {
    let current = true;
    void checkAnswer(initial.scope, initial.msg)
      .then((checked) => {
        if (!current) return;
        if (checked?.origin.state !== "available") {
          setPhase(checked?.origin.state === "submitted" ? "uncertain" : "blocked");
          return;
        }
        setReview(checked);
        // Show exactly what can be submitted. Linked citation targets do not
        // get copied into the editable note or independently dereferenced.
        setContent(
          initial.msg.content.replace(/\[([^\]\n]+)\]\(#cite:[^)\n]*\)/g, "$1").trim(),
        );
        setPhase("review");
      })
      .catch(() => {
        if (current) setPhase("blocked");
      });
    return () => {
      current = false;
    };
  }, [initial]);

  const hasMarker = /#cite:/i.test(content);
  const submit = async () => {
    if (
      !review ||
      phase !== "review" ||
      !approved ||
      hasMarker ||
      !content.trim() ||
      review.origin.state !== "available"
    )
      return;
    setPhase("saving");
    try {
      const saved = await acceptAnswer(review, content, () => mounted.current);
      if (!mounted.current) return;
      if (saved) {
        setRedacted(saved.content !== content);
        setContent("");
        setPhase("saved");
        onSaved?.();
        return;
      }
    } catch {
      // Host errors can contain paths or parts of the note. Never reflect them here.
    }
    if (mounted.current)
      setPhase(
        answerOrigin(scope, msg.id)?.state === "submitted" ? "uncertain" : "blocked",
      );
  };
  const refs = msg.citations?.length ?? 0;
  return (
    <dialog
      className="answer-memory"
      ref={dialog}
      aria-labelledby={label}
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) dismiss();
      }}
    >
      <header>
        <div className="answer-memory__icon">
          {phase === "saved" ? <IconCheck /> : <IconPin />}
        </div>
        <div>
          <span>Workspace memory</span>
          <h3 id={label}>
            {phase === "saved" ? "Project note saved" : "Review this answer"}
          </h3>
        </div>
      </header>
      {phase === "checking" && (
        <p role="status">Checking the saved conversation and workspace…</p>
      )}
      {phase === "blocked" && (
        <>
          <p role="alert">
            This answer could not be verified in the current workspace. No note was
            sent.
          </p>
          <p>
            Review requires a completed turn observed here with a matching host record.
            Earlier sessions may lack that record. The inbox shows existing proposals
            only.
          </p>
        </>
      )}
      {phase === "uncertain" && (
        <p role="alert">
          The host did not confirm a save. Check Memory before creating another note.
          This action won’t retry automatically.
        </p>
      )}
      {review && (phase === "review" || saving || phase === "saved") && (
        <>
          <dl className="answer-memory__route">
            <dt>From</dt>
            <dd>
              Assistant answer · {refs} {refs === 1 ? "citation" : "citations"}
            </dd>
            <dt>Destination</dt>
            <dd>
              <bdi>{scope.workspace}</bdi> / Project note
            </dd>
            <dt>Title</dt>
            <dd>{review.title}</dd>
          </dl>
          {phase === "saved" ? (
            <p role="status">
              The workspace store confirmed an active note.{" "}
              {redacted &&
                "The stored text differs from your draft. Review it in Memory. "}
              Future recall depends on your settings and the question.
            </p>
          ) : (
            <>
              <label className="answer-memory__field">
                <span>
                  Note text <small>{content.length.toLocaleString()} characters</small>
                </span>
                <textarea
                  value={content}
                  spellCheck={false}
                  disabled={saving}
                  rows={7}
                  onChange={(event) => {
                    setContent(event.target.value);
                    setApproved(false);
                  }}
                />
              </label>
              <p>
                Only the title and reviewed text become your note. The host applies
                redaction rules. Remove secrets and private details first. Citations
                stay in chat and aren’t verified or attached.
              </p>
              {hasMarker && (
                <p role="alert">Remove remaining citation targets before approving.</p>
              )}
              <label className="answer-memory__approve">
                <input
                  type="checkbox"
                  disabled={saving || hasMarker || !content.trim()}
                  checked={approved}
                  onChange={(event) => setApproved(event.target.checked)}
                />
                I approve this text for future use in this workspace.
              </label>
            </>
          )}
        </>
      )}
      <footer>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={dismiss}
          disabled={saving}
        >
          {phase === "review" || saving ? "Discard draft" : "Close"}
        </button>
        {phase === "blocked" && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => browse("memory:review-inbox")}
          >
            Review inbox
          </button>
        )}
        {(phase === "saved" || phase === "uncertain") && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => browse(review?.origin.savedId ?? null)}
          >
            Open Memory
          </button>
        )}
        {(phase === "review" || saving) && (
          <button
            type="button"
            className="btn btn--primary"
            disabled={!content.trim() || !approved || saving}
            onClick={() => void submit()}
          >
            {saving ? "Saving…" : "Accept and save"}
          </button>
        )}
      </footer>
    </dialog>
  );
}
