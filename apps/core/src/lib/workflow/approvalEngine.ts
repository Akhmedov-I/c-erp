// ============================================================
// APPROVAL ENGINE — Configurable Workflow Routing
// All roles, routes, and thresholds come from Firestore
// (`approval_configs` collection), NOT hardcoded.
// ============================================================
import {
  collection, doc, getDocs, getDoc, updateDoc, addDoc,
  query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ApprovalStep, ApprovalWorkflowConfig } from '@/types/procurement';

// ─── Types ─────────────────────────────────────────────────
export type DocumentType = 'purchase_request' | 'contract' | 'payment' | 'act' | 'comparison_sheet' | 'vendor';

export interface ApprovalAction {
  documentId: string;
  documentType: DocumentType;
  stepId: string;
  action: 'approve' | 'reject' | 'return_for_revision' | 'delegate';
  userId: string;
  userName: string;
  comment?: string;
  delegateTo?: string;
}

export interface ApprovalAuditEntry {
  action: string;
  stepId: string;
  userId: string;
  userName: string;
  comment?: string;
  timestamp: string;
}

// ─── Firestore Collection ──────────────────────────────────
const CONFIGS_COL = 'approval_configs';

// ─── Load All Configs ──────────────────────────────────────
export async function getApprovalConfigs(): Promise<ApprovalWorkflowConfig[]> {
  const snap = await getDocs(collection(db, CONFIGS_COL));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ApprovalWorkflowConfig));
}

export async function getApprovalConfigByDocType(
  documentType: DocumentType
): Promise<ApprovalWorkflowConfig | null> {
  const snap = await getDocs(
    query(collection(db, CONFIGS_COL), where('documentType', '==', documentType))
  );
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as ApprovalWorkflowConfig;
}

// ─── Save / Update Config (Admin) ──────────────────────────
export async function saveApprovalConfig(
  config: Omit<ApprovalWorkflowConfig, 'id'>
): Promise<string> {
  const ref = await addDoc(collection(db, CONFIGS_COL), {
    ...config,
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateApprovalConfig(
  id: string,
  data: Partial<ApprovalWorkflowConfig>
): Promise<void> {
  await updateDoc(doc(db, CONFIGS_COL, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================
// CORE: Resolve Approval Route
// Given document type and amount, returns the correct
// ApprovalStep[] based on the configured thresholds.
// ============================================================
export async function resolveApprovalRoute(
  documentType: DocumentType,
  amount: number
): Promise<ApprovalStep[]> {
  const config = await getApprovalConfigByDocType(documentType);
  if (!config || !config.thresholds.length) {
    // No config → return single auto-approved step
    return [{
      stepId: crypto.randomUUID(),
      order: 1,
      approverRole: 'system_auto',
      status: 'approved',
      slaHours: 0,
      comment: 'No approval config found — auto-approved.',
      actionAt: new Date().toISOString(),
    }];
  }

  // Sort thresholds ascending by maxAmount, with -1 (catch-all) last
  const sorted = [...config.thresholds].sort((a, b) => {
    if (a.maxAmount === -1) return 1;
    if (b.maxAmount === -1) return -1;
    return a.maxAmount - b.maxAmount;
  });

  // Find matching threshold
  const matched = sorted.find((t) =>
    t.maxAmount === -1 || amount <= t.maxAmount
  );

  if (!matched) {
    // Fallback to last (should be catch-all)
    const fallback = sorted[sorted.length - 1];
    return buildSteps(fallback.steps);
  }

  return buildSteps(matched.steps);
}

// ─── Build Steps from Template ─────────────────────────────
function buildSteps(
  templates: Omit<ApprovalStep, 'status' | 'actionAt' | 'comment'>[]
): ApprovalStep[] {
  return templates.map((t, idx) => ({
    ...t,
    stepId: t.stepId || crypto.randomUUID(),
    order: t.order ?? idx + 1,
    status: 'pending' as const,
    comment: undefined,
    actionAt: undefined,
  }));
}

// ============================================================
// WORKFLOW ACTIONS
// ============================================================

export function approveStep(
  steps: ApprovalStep[],
  action: ApprovalAction
): { steps: ApprovalStep[]; isFullyApproved: boolean } {
  const updated = steps.map((step) => {
    if (step.stepId === action.stepId && step.status === 'pending') {
      return {
        ...step,
        status: 'approved' as const,
        approverId: action.userId,
        approverName: action.userName,
        comment: action.comment,
        actionAt: new Date().toISOString(),
      };
    }
    return step;
  });

  const isFullyApproved = updated.every((s) => s.status === 'approved');
  return { steps: updated, isFullyApproved };
}

export function rejectStep(
  steps: ApprovalStep[],
  action: ApprovalAction
): { steps: ApprovalStep[]; rejectionReason: string } {
  const updated = steps.map((step) => {
    if (step.stepId === action.stepId && step.status === 'pending') {
      return {
        ...step,
        status: 'rejected' as const,
        approverId: action.userId,
        approverName: action.userName,
        comment: action.comment,
        actionAt: new Date().toISOString(),
      };
    }
    return step;
  });

  return {
    steps: updated,
    rejectionReason: action.comment || 'Отклонено без комментария',
  };
}

export function returnForRevision(
  steps: ApprovalStep[],
  action: ApprovalAction
): ApprovalStep[] {
  // Reset all steps to pending, record who returned it
  return steps.map((step, idx) => ({
    ...step,
    status: 'pending' as const,
    approverId: idx === 0 ? undefined : step.approverId,
    approverName: idx === 0 ? undefined : step.approverName,
    comment: step.stepId === action.stepId
      ? `Возвращено на доработку: ${action.comment || ''}`
      : step.comment,
    actionAt: step.stepId === action.stepId
      ? new Date().toISOString()
      : undefined,
  }));
}

export function delegateStep(
  steps: ApprovalStep[],
  action: ApprovalAction
): ApprovalStep[] {
  return steps.map((step) => {
    if (step.stepId === action.stepId && step.status === 'pending') {
      return {
        ...step,
        status: 'delegated' as const,
        delegatedTo: action.delegateTo,
        comment: action.comment,
        actionAt: new Date().toISOString(),
      };
    }
    return step;
  });
}

// ─── Query Helpers ─────────────────────────────────────────
export function getNextPendingStep(steps: ApprovalStep[]): ApprovalStep | null {
  // For sequential: find first pending in order
  const sorted = [...steps].sort((a, b) => a.order - b.order);
  return sorted.find((s) => s.status === 'pending') ?? null;
}

export function getParallelPendingSteps(steps: ApprovalStep[]): ApprovalStep[] {
  const next = getNextPendingStep(steps);
  if (!next) return [];
  // Return all pending steps at the same order level (parallel)
  if (next.isParallel) {
    return steps.filter((s) => s.order === next.order && s.status === 'pending');
  }
  return [next];
}

export function getApprovalProgress(steps: ApprovalStep[]): {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
  percent: number;
} {
  const total = steps.length;
  const approved = steps.filter((s) => s.status === 'approved').length;
  const rejected = steps.filter((s) => s.status === 'rejected').length;
  const pending = steps.filter((s) => s.status === 'pending').length;
  return {
    total,
    approved,
    rejected,
    pending,
    percent: total > 0 ? Math.round((approved / total) * 100) : 0,
  };
}

// ─── Audit Trail ───────────────────────────────────────────
export function buildAuditEntry(action: ApprovalAction): ApprovalAuditEntry {
  return {
    action: action.action,
    stepId: action.stepId,
    userId: action.userId,
    userName: action.userName,
    comment: action.comment,
    timestamp: new Date().toISOString(),
  };
}
