/**
 * Centralized Enterprise Revision & Approval Governance Engine
 * 
 * Enforces strict, unbreakable document governance rules across ALL ERP modules:
 * 1. Automatic Revision Bump (+1) when an approved/issued/signed document is modified.
 * 2. Automatic Signature Clearing (wipes all previous authorization & approval signatures).
 * 3. Automatic Status Reset to DRAFT/PENDING requiring fresh re-approval.
 * 4. Strict Operational Preservation (preserves deliveryStatus, payments, GRNs, stock movements).
 */

export interface GovernanceDocumentState {
  status?: string | null;
  controlStatus?: string | null;
  revision?: number | null;
  version?: number | null;
  authorizedByName?: string | null;
  authorizedBySignature?: string | null;
  authorizedBy?: string | null;
  authorizedBySignaturePo?: string | null;
  approvedBy?: string | null;
  approvedBySignature?: string | null;
  preparedBySignature?: string | null;
  deliveryStatus?: string | null;
}

export interface GovernanceEvaluationResult {
  isApprovedOrIssued: boolean;
  nextRevision: number;
  nextControlStatus: string;
  clearedSignatures: {
    authorizedByName: null;
    authorizedBySignature: null;
    authorizedBy: null;
    approvedBy: null;
    approvedBySignature: null;
    preparedBySignature: null;
  };
  preservedDeliveryStatus: string | null;
}

const APPROVED_STATUSES = new Set([
  'APPROVED',
  'ISSUED',
  'SENT',
  'BILLED',
  'AUTHORIZED',
  'SENT_FOR_APPROVAL',
  'AWAITING_APPROVAL',
  'PAID'
]);

export function evaluateDocumentRevisionState(
  currentDocumentState: GovernanceDocumentState
): GovernanceEvaluationResult {
  const statusCandidate = (currentDocumentState.controlStatus || currentDocumentState.status || '').toUpperCase();
  const hasSignatures = !!(
    currentDocumentState.authorizedBySignature ||
    currentDocumentState.approvedBySignature ||
    currentDocumentState.preparedBySignature ||
    currentDocumentState.authorizedBy
  );

  const isApprovedOrIssued = APPROVED_STATUSES.has(statusCandidate) || hasSignatures;

  const currentRev = currentDocumentState.revision ?? currentDocumentState.version ?? 0;
  const nextRevision = isApprovedOrIssued ? currentRev + 1 : currentRev;
  const nextControlStatus = isApprovedOrIssued ? 'DRAFT' : (currentDocumentState.controlStatus || currentDocumentState.status || 'DRAFT');

  return {
    isApprovedOrIssued,
    nextRevision,
    nextControlStatus,
    clearedSignatures: {
      authorizedByName: null,
      authorizedBySignature: null,
      authorizedBy: null,
      approvedBy: null,
      approvedBySignature: null,
      preparedBySignature: null,
    },
    preservedDeliveryStatus: currentDocumentState.deliveryStatus || null,
  };
}
