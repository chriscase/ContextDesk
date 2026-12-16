import type { InvestigationLabelSearchPageV1 } from "@cd-collab/contracts/investigation-label-search";
import type { RuntimeFailure } from "./errors.js";

export const MAX_EVIDENCE_UPLOAD_BYTES = 1_000_000;

export type CommandIgnoredReason = "busy" | "stale" | "not_ready";

/** The bounded result of a controller command. */
export type CommandOutcome<T> =
  | { status: "succeeded"; value: T }
  | { status: "failed"; error: RuntimeFailure }
  | { status: "ignored"; reason: CommandIgnoredReason };

/**
 * The complete public state of one runtime read.
 *
 * A refresh never discards a value that was already published. `previous`
 * lets selectors keep rendering that value while also reporting that it is
 * stale or that its refresh failed.
 */
export type ResourceState<T> =
  | { status: "idle" }
  | { status: "loading"; previous?: T }
  | { status: "ready"; value: T }
  | { status: "failed"; error: RuntimeFailure; previous?: T };

/** Label pages never expose a cursor or retain stale data on failure. */
export type InvestigationLabelSearchController =
  | {
      readonly status: "idle" | "loading" | "denied" | "invalid";
      readonly loadMore: null;
      readonly retry: null;
    }
  | {
      readonly status: "malformed" | "transport-failure";
      readonly loadMore: null;
      readonly retry: () => void;
    }
  | {
      readonly status: "ready" | "empty";
      readonly items: Readonly<InvestigationLabelSearchPageV1["items"]>;
      readonly labelFacet: InvestigationLabelSearchPageV1["labelFacet"];
      readonly hiddenArchivedCount: number;
      readonly hasMore: boolean;
      readonly restarted: boolean;
      readonly loadMore: (() => void) | null;
      readonly retry: () => void;
    };

/** The public progress of one mutation, with no transport object attached. */
export type MutationState<TResult = void> =
  | { status: "idle" }
  | { status: "running" }
  | { status: "succeeded"; value: TResult }
  | { status: "failed"; error: RuntimeFailure; evidenceReadGeneration?: number };
