// ============================================================
// APPROVAL ENGINE — Configurable Multi-Level Workflow
// PBG ERP v2.0
//
// All roles, routes, and threshold amounts are stored in
// Firestore `approval_configs` collection and can be changed
// via Admin UI (Система → Настройки согласований).
// Hardcoded defaults below serve as fallback when Firestore
// has no config yet.
// ============================================================
import type { ApprovalStep, ApprovalWorkflowConfig } from '@/types/procurement';
import {
  collection, doc, getDocs, getDoc, updateDoc, addDoc,
  query, where, serverTimestamp, onSnapshot,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ─── Document types for routing ────────────────────────────
export type WorkflowDocumentType =
  | 'purchase_request'
  | 'contract'
  | 'payment'
  | 'act'
  | 'comparison_sheet'
  | 'vendor';

// ─── Hardcoded Fallback Defaults ───────────────────────────
// Used ONLY when Firestore `approval_configs` has no matching
// config for the requested document type. Admin should
// configure proper routes via UI.
const DEFAULT_CONFIGS: Record<string, ApprovalWorkflowConfig> = {
  purchase_request: {
    id: 'default_pr',
    name: 'Стандартное согласование закупки',
    documentType: 'purchase_request',
    thresholds: [
      {
        maxAmount: 10_000_000,
        steps: [
          { stepId: 's1', order: 1, approverRole: 'department_head', slaHours: 24 },
          { stepId: 's2', order: 2, approverRole: 'finance_manager', slaHours: 24 },
        ],
      },
      {
        maxAmount: 100_000_000,
        steps: [
          { stepId: 's1', order: 1, approverRole: 'department_head',      slaHours: 24 },
          { stepId: 's2', order: 2, approverRole: 'procurement_director', slaHours: 24 },
          { stepId: 's3', order: 3, approverRole: 'finance_manager',      slaHours: 24 },
        ],
      },
      {
        maxAmount: 500_000_000,
        steps: [
          { stepId: 's1', order: 1, approverRole: 'department_head',      slaHours: 24 },
          { stepId: 's2', order: 2, approverRole: 'procurement_director', slaHours: 24 },
          { stepId: 's3', order: 3, approverRole: 'cfo',                  slaHours: 48 },
        ],
      },
      {
        maxAmount: -1,
        steps: [
          { stepId: 's1', order: 1, approverRole: 'department_head',      slaHours: 24 },
          { stepId: 's2', order: 2, approverRole: 'procurement_director', slaHours: 24 },
          { stepId: 's3', order: 3, approverRole: 'cfo',                  slaHours: 48 },
          { stepId: 's4', order: 4, approverRole: 'ceo',                  slaHours: 72 },
        ],
      },
    ],
  },
  contract: {
    id: 'default_contract',
    name: 'Согласование договора',
    documentType: 'contract',
    thresholds: [
      {
        maxAmount: -1,
        steps: [
          { stepId: 's1', order: 1, approverRole: 'procurement_director', slaHours: 24 },
          { stepId: 's2', order: 2, approverRole: 'legal',               slaHours: 48 },
          { stepId: 's3', order: 3, approverRole: 'cfo',                 slaHours: 48 },
          { stepId: 's4', order: 4, approverRole: 'ceo',                 slaHours: 72 },
        ],
      },
    ],
  },
};

// Firestore collection name
const CONFIGS_COL = 'approval_configs';

// ─── Config CRUD (for Admin UI) ────────────────────────────

/** Load all configs from Firestore */
export async function getApprovalConfigs(): Promise<ApprovalWorkflowConfig[]> {
  try {
    const snap = await getDocs(collection(db, CONFIGS_COL));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ApprovalWorkflowConfig));
  } catch {
    return Object.values(DEFAULT_CONFIGS);
  }
}

/** Load config for specific document type from Firestore, fallback to defaults */
export async function getApprovalConfigByDocType(
  documentType: WorkflowDocumentType
): Promise<ApprovalWorkflowConfig | null> {
  try {
    const snap = await getDocs(
      query(collection(db, CONFIGS_COL), where('documentType', '==', documentType))
    );
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...d.data() } as ApprovalWorkflowConfig;
    }
  } catch {
    // Firestore not available — use defaults
  }
  return DEFAULT_CONFIGS[documentType] ?? null;
}

/** Save new config to Firestore */
export async function saveApprovalConfig(
  config: Omit<ApprovalWorkflowConfig, 'id'>
): Promise<string> {
  const ref = await addDoc(collection(db, CONFIGS_COL), {
    ...config,
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

/** Update existing config in Firestore */
export async function updateApprovalConfig(
  id: string,
  data: Partial<ApprovalWorkflowConfig>
): Promise<void> {
  await updateDoc(doc(db, CONFIGS_COL, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/** Subscribe to configs (for Admin panel real-time updates) */
export function subscribeApprovalConfigs(
  callback: (configs: ApprovalWorkflowConfig[]) => void
) {
  return onSnapshot(
    collection(db, CONFIGS_COL),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ApprovalWorkflowConfig))),
    () => {
      callback(Object.values(DEFAULT_CONFIGS));
    }
  );
}

// ============================================================
// CORE: Generate Approval Steps
// Reads Firestore config (or falls back to hardcoded defaults)
// and resolves the correct route based on amount + thresholds.
// ============================================================

export async function generateApprovalSteps(
  amount: number,
  documentType: WorkflowDocumentType = 'purchase_request'
): Promise<ApprovalStep[]> {
  const config = await getApprovalConfigByDocType(documentType);
  if (!config || !config.thresholds.length) {
    return [];
  }

  // Sort ascending by maxAmount, with -1 (catch-all) last
  const sorted = [...config.thresholds].sort((a, b) => {
    const aMax = a.maxAmount === -1 ? Infinity : a.maxAmount;
    const bMax = b.maxAmount === -1 ? Infinity : b.maxAmount;
    return aMax - bMax;
  });

  const matched = sorted.find((t) =>
    t.maxAmount === -1 || amount <= t.maxAmount
  );

  if (!matched) return [];

  return matched.steps.map((step) => ({
    ...step,
    stepId: step.stepId || crypto.randomUUID(),
    status: 'pending' as const,
  }));
}

/**
 * Synchronous version — uses hardcoded defaults only.
 * For cases where async is not possible (e.g. component init).
 */
export function generateApprovalStepsSync(
  amount: number,
  documentType: WorkflowDocumentType = 'purchase_request'
): ApprovalStep[] {
  const config = DEFAULT_CONFIGS[documentType];
  if (!config || !config.thresholds.length) return [];

  const sorted = [...config.thresholds].sort((a, b) => {
    const aMax = a.maxAmount === -1 ? Infinity : a.maxAmount;
    const bMax = b.maxAmount === -1 ? Infinity : b.maxAmount;
    return aMax - bMax;
  });

  const matched = sorted.find((t) =>
    t.maxAmount === -1 || amount <= t.maxAmount
  );

  if (!matched) return [];

  return matched.steps.map((step) => ({
    ...step,
    status: 'pending' as const,
  }));
}

// ============================================================
// WORKFLOW ACTIONS
// ============================================================

/** Returns the current step index (0-based) that needs action. */
export function getCurrentStepIndex(steps: ApprovalStep[]): number {
  return steps.findIndex((s) => s.status === 'pending');
}

/** Checks if the user's role can act on the current step. */
export function canApprove(steps: ApprovalStep[], userRole: string, userId: string): boolean {
  const idx = getCurrentStepIndex(steps);
  if (idx === -1) return false;
  const step = steps[idx];
  if (step.approverId) return step.approverId === userId;
  return step.approverRole === userRole;
}

/** Processes an approval or rejection action. Returns updated steps array. */
export function processApprovalAction(
  steps: ApprovalStep[],
  userRole: string,
  userId: string,
  userName: string,
  action: 'approved' | 'rejected',
  comment?: string
): ApprovalStep[] {
  const updated = [...steps];
  const idx = getCurrentStepIndex(updated);
  if (idx === -1) return updated;

  updated[idx] = {
    ...updated[idx],
    status: action,
    approverId: userId,
    approverName: userName,
    comment,
    actionAt: new Date().toISOString(),
  };

  return updated;
}

/** Return for revision — resets all steps to pending */
export function returnForRevision(
  steps: ApprovalStep[],
  userId: string,
  userName: string,
  comment?: string
): ApprovalStep[] {
  return steps.map((step, idx) => ({
    ...step,
    status: 'pending' as const,
    approverId: undefined,
    approverName: undefined,
    comment: idx === 0 ? `Возвращено на доработку (${userName}): ${comment || ''}` : undefined,
    actionAt: undefined,
  }));
}

/** Derives the overall document status from the workflow steps. */
export function getWorkflowStatus(
  steps: ApprovalStep[]
): 'pending_approval' | 'approved' | 'rejected' | 'draft' {
  if (steps.length === 0) return 'draft';
  if (steps.some((s) => s.status === 'rejected')) return 'rejected';
  if (steps.every((s) => s.status === 'approved')) return 'approved';
  return 'pending_approval';
}

/** Get progress statistics */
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
    total, approved, rejected, pending,
    percent: total > 0 ? Math.round((approved / total) * 100) : 0,
  };
}

// ─── Role Labels (configurable in future) ──────────────────
export const ROLE_LABELS: Record<string, string> = {
  department_head:      'Начальник отдела',
  procurement_director: 'Директор по закупкам',
  procurement_specialist: 'Специалист по закупкам',
  finance_manager:      'Финансовый менеджер',
  cfo:                  'CFO / Финансовый директор',
  ceo:                  'CEO / Генеральный директор',
  project_manager:      'Руководитель проекта',
  legal:                'Юридический отдел',
  quality_assurance:    'Отдел контроля качества',
  commercial_director:  'Коммерческий директор',
  chief_accountant:     'Главный бухгалтер',
  security:             'Служба безопасности',
  system_auto:          'Система (авто)',
};

/** All available roles for Admin UI */
export const AVAILABLE_ROLES = Object.entries(ROLE_LABELS).map(([key, label]) => ({
  value: key,
  label,
}));
