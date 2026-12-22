import { describe, expect, it } from "vitest";
import type { InvestigationRuntimeProviderProps } from "./public.js";
import type {
  ArtifactAnnotationBulkResultV1,
  InvestigationCoordinationActionCommand,
  InvestigationExternalRunJudgmentCommand,
  InvestigationNamedCoordinationParticipantCommand,
  InvestigationArtifactAnnotationsBulkCommand,
  InvestigationOperationsQueuePageV1,
  InvestigationOperationsQueueQueryInput,
  InvestigationOperationsQueueQueryV1,
  InvestigationRuntime,
} from "./public.js";
import { MAX_ARTIFACT_ANNOTATION_BULK_IDS } from "./public.js";
import * as publicRuntime from "./public.js";
import {parseEvidenceLabel,projectEvidenceLabels} from "./annotation-contract.js";

const STRATEGY_FACING_PROPS: InvestigationRuntimeProviderProps = {
  identityKey: "alice",
  authorityKey: "alice-authority-v1",
  capabilities: ["investigation:read"],
  readOnly: false,
  active: true,
  focusCaseId: null,
  isInvestigationLocation: true,
  onOpenCreated: () => undefined,
  children: null,
};

describe("investigation runtime public surface", () => {
  it("does not expose transport or protected-fetch internals at runtime", () => {
    expect(Object.keys(publicRuntime).sort()).toEqual([
      "InvestigationRuntimeProvider",
      "MAX_ARTIFACT_ANNOTATION_BULK_IDS",
      "MAX_EVIDENCE_UPLOAD_BYTES",
      "evidenceLabelModel",
      "selectEvidenceInventory",
      "selectResourceView",
      "useInvestigationLabelSearch",
      "useInvestigationRuntime",
    ]);
  });

  it("exposes only frozen canonical label semantics in the presentation model", () => {
    expect(Object.isFrozen(publicRuntime.evidenceLabelModel)).toBe(true);
    expect(Object.keys(publicRuntime.evidenceLabelModel).sort()).toEqual(["parse", "project"]);
    expect(publicRuntime.evidenceLabelModel.parse).toBe(parseEvidenceLabel);
    expect(publicRuntime.evidenceLabelModel.project).toBe(projectEvidenceLabels);
  });

  it("gives strategies no transport-injection seam on the provider contract", () => {
    // The guard here is the type error itself: typecheck fails if a `gateway`
    // prop ever returns to the strategy-facing contract. Transport reaches the
    // provider only through the runtime's internal test harness.
    // @ts-expect-error Runtime V1 accepts no transport from a strategy.
    const smuggled: InvestigationRuntimeProviderProps = { ...STRATEGY_FACING_PROPS, gateway: {} };
    expect(smuggled.capabilities).toEqual(["investigation:read"]);
  });

  it("exposes typed annotation and coordination commands only through the public seam", () => {
    const command: InvestigationArtifactAnnotationsBulkCommand = {
      artifactIds: ["evidence-a", "evidence-b"],
      body: "A shared observation.",
      idempotencyKey: "bulk-runtime-0001",
    };
    const result: ArtifactAnnotationBulkResultV1 | null = null;
    const runtime: Pick<InvestigationRuntime, "presentationScopeKey" | "commands"> = {
      presentationScopeKey: "opaque-presentation-scope",
      commands: {
        createInvestigation: null,
        uploadEvidence: null,
        createContribution: null,
        updateSituation: null,
        applyLifecycle: null,
        applyCoordinationAction: null,
        applyNamedCoordinationSelf: null,
        applyNamedCoordinationParticipant: null,
        createArtifactAnnotation: null,
        createArtifactAnnotations: null,
        queryExternalRunJudgments: null,
        createExternalRunJudgment: null,
      },
    };
    expect(command.artifactIds).toHaveLength(2);
    expect(MAX_ARTIFACT_ANNOTATION_BULK_IDS).toBe(64);
    expect(publicRuntime.MAX_ARTIFACT_ANNOTATION_BULK_IDS).toBe(64);
    expect(result).toBeNull();
    expect(runtime.presentationScopeKey).toBe("opaque-presentation-scope");
    expect(runtime.commands.createArtifactAnnotations).toBeNull();
    const judgmentCommand: InvestigationExternalRunJudgmentCommand = {
      runId: "22222222-2222-4222-8222-222222222222",
      judgment: "insufficient_evidence",
      links: [],
      rationale: null,
      idempotencyKey: "public-judgment-0001",
    };
    expect(judgmentCommand.judgment).toBe("insufficient_evidence");
    expect(publicRuntime).not.toHaveProperty("parseExternalRunJudgmentList");
    const coordinationCommand: InvestigationCoordinationActionCommand = {
      action: "claim_self",
      idempotencyKey: "coord-public-0001",
    };
    expect(coordinationCommand.action).toBe("claim_self");
    const participantCommand: InvestigationCoordinationActionCommand = {
      action: "assign_participant",
      targetIdentityId: "identity-bob",
      idempotencyKey: "coord-public-0002",
    };
    expect(participantCommand.targetIdentityId).toBe("identity-bob");
    // @ts-expect-error Self actions must never carry a participant target.
    const invalidSelf: InvestigationCoordinationActionCommand = {
      action: "release_self",
      targetIdentityId: "identity-bob",
      idempotencyKey: "coord-public-0003",
    };
    // @ts-expect-error Participant actions require an explicit target.
    const invalidParticipant: InvestigationCoordinationActionCommand = {
      action: "release_participant",
      idempotencyKey: "coord-public-0004",
    };
    expect([invalidSelf.action, invalidParticipant.action]).toHaveLength(2);
    const namedParticipant: InvestigationNamedCoordinationParticipantCommand = {
      investigationId: "case-populated",
      action: "assign_participant",
      targetIdentityId: "identity-bob",
      idempotencyKey: "named-participant-public-0001",
    };
    expect(namedParticipant.action).toBe("assign_participant");
    const invalidNamedSelf: InvestigationNamedCoordinationParticipantCommand = {
      investigationId: "case-populated",
      // @ts-expect-error Named-row participant commands are not self-actions.
      action: "claim_self",
      targetIdentityId: "identity-bob",
      idempotencyKey: "named-participant-public-0002",
    };
    // @ts-expect-error Named-row participant commands require an explicit target.
    const invalidNamedTarget: InvestigationNamedCoordinationParticipantCommand = {
      investigationId: "case-populated",
      action: "release_participant",
      idempotencyKey: "named-participant-public-0003",
    };
    expect([invalidNamedSelf.action, invalidNamedTarget.action]).toHaveLength(2);
  });

  it("exposes the read-only queue DTO and command without transport or action authority", () => {
    const input: InvestigationOperationsQueueQueryInput = {
      q: "checkout",
      coordinationScope: "mine",
      limit: 25,
    };
    const parsed: InvestigationOperationsQueueQueryV1 | null = null;
    const page: InvestigationOperationsQueuePageV1 | null = null;
    const command: NonNullable<InvestigationRuntime["commands"]["queryOperationsQueue"]> =
      () => undefined;

    expect(input).toEqual({ q: "checkout", coordinationScope: "mine", limit: 25 });
    expect(parsed).toBeNull();
    expect(page).toBeNull();
    expect(command(input)).toBeUndefined();
    expect(publicRuntime).not.toHaveProperty("parseInvestigationOperationsQueuePage");
    expect(publicRuntime).not.toHaveProperty("INVESTIGATION_OPERATIONS_QUEUE_QUERY_SCHEMA_ID");
  });
});
