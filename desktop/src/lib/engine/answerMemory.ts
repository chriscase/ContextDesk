/**
 * Studio uses the same explicit user-composition command as Compose. The host
 * does not expose proposal creation or a chat -> workspace foreign key. Never
 * infer that link for a historic session by looking at today's configuration.
 */
import { hostGetConfig, hostLoadChatSession, hostSaveCompositionDraft } from "../host";
import { fetchTurnActivity } from "./turnActivity";
import type { Msg } from "../session";
import { classifyCompletedCitation } from "../citations";

export type AnswerScope = {
  session: string;
  workspace: string;
  roots: string;
};

type Origin = {
  scope: AnswerScope;
  state: "available" | "checking" | "submitted" | "saved" | "invalid";
  savedId?: string;
};

// Process-local, bounded and deliberately without answer text, excerpts or
// credentials. Eviction removes the shortcut, never permission to read a chat.
const origins = new Map<string, Origin>();
const key = (session: string, message: string) => JSON.stringify([session, message]);
function sameScope(left: AnswerScope, right: AnswerScope) {
  return (
    left.session === right.session &&
    left.workspace === right.workspace &&
    left.roots === right.roots
  );
}

/** Called only while the assistant is streaming in the active conversation. */
export function observeAnswer(
  scope: AnswerScope | null,
  session: string,
  message: string,
) {
  const id = key(session, message);
  const seen = origins.get(id);
  if (seen) {
    if (!scope || !sameScope(seen.scope, scope)) seen.state = "invalid";
    return;
  }
  if (origins.size >= 128) {
    const oldest = origins.keys().next().value;
    if (oldest) origins.delete(oldest);
  }
  origins.set(id, {
    scope: scope ?? { session, workspace: "", roots: "" },
    state: scope ? "available" : "invalid",
  });
}

export function answerOrigin(scope: AnswerScope, message: string) {
  const found = origins.get(key(scope.session, message));
  return found && found.state !== "invalid" && sameScope(found.scope, scope)
    ? found
    : null;
}

export function eligibleAnswer(msg: Msg) {
  return (
    msg.role === "assistant" &&
    !msg.streaming &&
    !!msg.content.trim() &&
    !/\blog_(?:event|template):/i.test(msg.content) &&
    !msg.citations?.some((item) => {
      const kind = classifyCompletedCitation(item.id);
      return item.corpusId != null || kind === "log" || kind === "invalid";
    })
  );
}

export type CheckedAnswer = {
  origin: Origin;
  workspace: { id: string; name: string; roots: string[] };
  turn: string;
  title: string;
  message: Msg;
};

/** No source reads. Recheck the host session and the terminal record of this exact turn. */
export async function checkAnswer(
  scope: AnswerScope,
  message: Msg,
): Promise<CheckedAnswer | null> {
  const origin = answerOrigin(scope, message.id);
  if (!origin || !eligibleAnswer(message)) return null;
  const [session, record] = await Promise.all([
    hostLoadChatSession(scope.session),
    fetchTurnActivity(scope.session, message.id),
  ]);
  if (
    !session ||
    session.id !== scope.session ||
    session.archived ||
    session.trashed ||
    session.linked_corpus_id ||
    !record ||
    record.session_id !== scope.session ||
    record.message_id !== message.id ||
    record.status !== "ok" ||
    record.scope.kind !== "conversation" ||
    !record.turn_id
  )
    return null;
  const stored = session.messages.filter((m) => m.id === message.id);
  if (
    stored.length !== 1 ||
    stored[0].role !== "assistant" ||
    stored[0].content !== message.content
  )
    return null;
  const refs = stored[0].citations ?? [];
  if (
    !Array.isArray(refs) ||
    refs.length !== (message.citations?.length ?? 0) ||
    refs.some((c, i) => c?.id !== message.citations?.[i]?.id || c?.corpusId != null)
  )
    return null;
  const workspace = (await hostGetConfig())?.workspace;
  if (
    !workspace?.id ||
    workspace.name !== scope.workspace ||
    !workspace.roots.length ||
    JSON.stringify(workspace.roots) !== scope.roots ||
    answerOrigin(scope, message.id) !== origin
  )
    return null;
  // save_composition_draft redacts the body only. No model text in a title.
  const suffix = /^[a-f\d]{8}-/i.test(message.id) ? " · " + message.id.slice(0, 8) : "";
  return {
    origin,
    workspace: { id: workspace.id, name: workspace.name, roots: [...workspace.roots] },
    turn: record.turn_id,
    title: "Reviewed answer" + suffix,
    message,
  };
}

export async function acceptAnswer(
  review: CheckedAnswer,
  content: string,
  stillCurrent: () => boolean,
) {
  const { origin, message } = review;
  if (origin.state !== "available" || !content.trim() || !stillCurrent()) return null;
  origin.state = "checking";
  try {
    const fresh = await checkAnswer(origin.scope, message);
    if (
      !fresh ||
      fresh.origin !== origin ||
      fresh.turn !== review.turn ||
      fresh.workspace.id !== review.workspace.id ||
      !stillCurrent()
    )
      return null;
    // Single flight, including across row virtualization. The host has no
    // idempotency key; a transport error after submission is an unknown result.
    origin.state = "submitted";
    const saved = await hostSaveCompositionDraft({
      title: review.title,
      content,
      kind: "project_note",
      scope: "workspace",
      supersedeId: null,
      expectedWorkspace: fresh.workspace,
    });
    if (
      saved.status !== "active" ||
      saved.scope !== "workspace" ||
      !saved.source_id ||
      saved.source_id !== "memory:" + saved.id
    )
      return null;
    origin.savedId = saved.source_id;
    origin.state = "saved";
    return saved;
  } finally {
    if (origin.state === "checking") origin.state = "available";
  }
}
