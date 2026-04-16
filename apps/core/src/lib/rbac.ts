import { ModuleKey, Permission, RBACMatrix, UserRole } from '@/types';

// ============================================================
// FULL RBAC MATRIX — PBG ERP
// Each role defines which modules it can access and how
// ============================================================
export const RBAC_MATRIX: RBACMatrix = {
  admin: {
    hr:             { view: true, create: true, edit: true, delete: true, approve: true },
    projects:       { view: true, create: true, edit: true, delete: true, approve: true },
    finance:        { view: true, create: true, edit: true, delete: true, approve: true },
    treasury:       { view: true, create: true, edit: true, delete: true, approve: true },
    contracts:      { view: true, create: true, edit: true, delete: true, approve: true },
    subcontractors: { view: true, create: true, edit: true, delete: true, approve: true },
    procurement:    { view: true, create: true, edit: true, delete: true, approve: true },
    warehouse:      { view: true, create: true, edit: true, delete: true, approve: true },
    equipment:      { view: true, create: true, edit: true, delete: true, approve: true },
    hse:            { view: true, create: true, edit: true, delete: true, approve: true },
    documents:      { view: true, create: true, edit: true, delete: true, approve: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
    admin:          { view: true, create: true, edit: true, delete: true },
  },
  ceo: {
    hr:             { view: true },
    projects:       { view: true },
    finance:        { view: true },
    treasury:       { view: true, approve: true },
    contracts:      { view: true, approve: true },
    subcontractors: { view: true },
    procurement:    { view: true },
    warehouse:      { view: true },
    equipment:      { view: true },
    hse:            { view: true },
    documents:      { view: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
  },
  cfo: {
    finance:        { view: true, create: true, edit: true, approve: true },
    treasury:       { view: true, create: true, edit: true, approve: true },
    contracts:      { view: true, approve: true },
    procurement:    { view: true },
    projects:       { view: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
  },
  hrd: {
    hr:             { view: true, create: true, edit: true, approve: true },
    projects:       { view: true },
    hse:            { view: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
  },
  project_manager: {
    projects:       { view: true, create: true, edit: true, approve: true },
    hr:             { view: true },
    finance:        { view: true },
    treasury:       { view: true },
    contracts:      { view: true, create: true },
    subcontractors: { view: true, create: true, edit: true },
    procurement:    { view: true, create: true, approve: true },
    warehouse:      { view: true },
    equipment:      { view: true, create: true, edit: true },
    hse:            { view: true, approve: true },
    documents:      { view: true, create: true, edit: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
  },
  pto_engineer: {
    projects:       { view: true, create: true, edit: true },
    procurement:    { view: true, create: true },
    contracts:      { view: true },
    documents:      { view: true, create: true, edit: true },
    reporting:      { view: true },
    ai_copilot:     { view: true },
  },
  foreman: {
    projects:       { view: true, create: true, edit: true },
    warehouse:      { view: true, create: true },
    equipment:      { view: true },
    hse:            { view: true, create: true },
    procurement:    { view: true },
  },
  procurement: {
    procurement:    { view: true, create: true, edit: true, approve: true },
    warehouse:      { view: true, create: true, edit: true },
    subcontractors: { view: true },
    treasury:       { view: true },
    reporting:      { view: true },
  },
  accountant: {
    finance:        { view: true, create: true, edit: true },
    treasury:       { view: true, create: true, edit: true },
    contracts:      { view: true },
    hr:             { view: true },
    projects:       { view: true },
    reporting:      { view: true },
  },
  hr_specialist: {
    hr:             { view: true, create: true, edit: true },
    hse:            { view: true },
  },
  storekeeper: {
    warehouse:      { view: true, create: true, edit: true },
    procurement:    { view: true },
  },
  mto_dispatcher: {
    equipment:      { view: true, create: true, edit: true },
    projects:       { view: true },
  },
  hse_engineer: {
    hse:            { view: true, create: true, edit: true, approve: true },
    projects:       { view: true },
    hr:             { view: true },
    reporting:      { view: true },
  },
  subcontractor: {
    projects:       { view: true },
    contracts:      { view: true },
    hse:            { view: true },
  },
};

// ---- Helper functions ----
export function hasPermission(
  role: UserRole,
  module: ModuleKey,
  permission: Permission
): boolean {
  return RBAC_MATRIX[role]?.[module]?.[permission] === true;
}

export function canViewModule(role: UserRole, module: ModuleKey): boolean {
  return hasPermission(role, module, 'view');
}

export function getAccessibleModules(role: UserRole): ModuleKey[] {
  const matrix = RBAC_MATRIX[role] ?? {};
  return (Object.keys(matrix) as ModuleKey[]).filter(
    (mod) => matrix[mod]?.view === true
  );
}
