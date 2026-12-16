/**
 * The sole investigation-behavior import surface for UI strategies.
 * Transport, protected fetch, controller internals, and route construction are
 * deliberately absent.
 */
export {
  InvestigationRuntimeProvider,
  useInvestigationRuntime,
  type InvestigationContributionCommand,
  type InvestigationCoordinationActionCommand,
  type InvestigationNamedCoordinationSelfCommand,
  type InvestigationNamedCoordinationParticipantCommand,
  type InvestigationArtifactAnnotationCommand,
  type InvestigationArtifactAnnotationsBulkCommand,
  type InvestigationCreateInput,
  type InvestigationEvidenceUploadCommand,
  type InvestigationEvidencePreviewCommand,
  type InvestigationExternalRunJudgmentCommand,
  type InvestigationRuntimeEvidencePreview,
  type InvestigationRuntime,
  type InvestigationRuntimeCommands,
  type InvestigationRuntimeIdentity,
  type InvestigationRuntimeMutations,
  type InvestigationRuntimeProviderProps,
  type InvestigationRuntimeRefresh,
  type InvestigationRuntimeResources,
  type InvestigationSituationCommand,
} from "./InvestigationRuntimeProvider.js";
export type {
  ArtifactAnnotationBulkItemV1,
  ArtifactAnnotationBulkOutcome,
  ArtifactAnnotationBulkRequestV1,
  ArtifactAnnotationBulkResultV1,
  ArtifactAnnotationListV1,
  ArtifactAnnotationV1,
} from "./annotation-contract.js";
export { MAX_ARTIFACT_ANNOTATION_BULK_IDS } from "./annotation-contract.js";
export {
  type EvidencePreviewValue,
  type InvestigationCollectionQueryInput,
  type InvestigationOperationsQueueQueryInput,
  type PreviewEvidenceInput,
} from "./gateway.js";
export type {
  ExternalRunJudgmentActorV1,
  ExternalRunJudgmentLinkV1,
  ExternalRunJudgmentListV1,
  ExternalRunJudgmentRecordV1,
  ExternalRunJudgmentRefusal,
  ExternalRunJudgmentSuccessV1,
  ExternalRunJudgmentValue,
} from "@cd-collab/contracts/external-run-judgment";
export {
  selectEvidenceInventory,
  selectResourceView,
  type EvidenceInventoryView,
  type EvidenceWithAnnotation,
  type ResourceView,
} from "./selectors.js";
export {
  MAX_EVIDENCE_UPLOAD_BYTES,
  type CommandIgnoredReason,
  type CommandOutcome,
  type InvestigationLabelSearchController,
  type MutationState,
  type ResourceState,
} from "./types.js";
export {
  useInvestigationLabelSearch,
  type InvestigationLabelSearchQueryInput,
  type UseInvestigationLabelSearchOptions,
} from "./controllers/use-investigation-label-search.js";
export type {
  InvestigationLabelFacetBucketV1,
  InvestigationLabelFacetV1,
  InvestigationLabelSearchPageV1,
  InvestigationLabelSearchQueryV1,
} from "@cd-collab/contracts/investigation-label-search";
export type { InvestigationRuntimeCapabilities } from "./capabilities.js";
export type {
  ArtifactKind,
  ArtifactV1,
  CaseV1,
  ContributionKind,
  ContributionV1,
  EvidenceUploadSuccessV1,
  InvestigationLifecycleActionSuccessV1,
  InvestigationLifecycleV1,
  InvestigationCoordinationAction,
  InvestigationCoordinationActionSuccessV1,
  InvestigationCoordinationRefusal,
  InvestigationCoordinationV1,
  InvestigationCoordinatorIdentityV1,
  LifecycleAction,
  PrivacyClass,
} from "@cd-collab/contracts/investigation-runtime";
export type {
  InvestigationCollectionFacetsV1,
  InvestigationCollectionPageV1,
  InvestigationCollectionQueryV1,
  InvestigationCollectionStatusV1,
} from "@cd-collab/contracts/investigation-collection";
export type {
  InvestigationOperationsQueueCoordinationScopeCountsV1,
  InvestigationOperationsQueueCoordinationScopeV1,
  InvestigationOperationsQueuePageV1,
  InvestigationOperationsQueueQueryV1,
  InvestigationOperationsQueueRowV1,
} from "@cd-collab/contracts/investigation-operations-queue";

// Canonical label semantics flow through Runtime into the presentation-only workspace.
import { parseEvidenceLabel, projectEvidenceLabels } from "./annotation-contract.js";
export const evidenceLabelModel = Object.freeze({parse: parseEvidenceLabel, project: projectEvidenceLabels});
