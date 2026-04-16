// ===================================
// GLOBAL TYPES FOR PBG ERP PLATFORM
// ===================================

// ---- Roles ----
export type UserRole =
  | 'ceo'
  | 'cfo'
  | 'hrd'
  | 'project_manager'
  | 'pto_engineer'
  | 'foreman'          // прораб
  | 'procurement'      // снабженец
  | 'accountant'       // бухгалтер
  | 'hr_specialist'    // кадровик
  | 'storekeeper'      // кладовщик
  | 'mto_dispatcher'   // диспетчер МТО
  | 'hse_engineer'     // инженер ТБ
  | 'subcontractor'    // субподрядчик (портал)
  | 'admin';           // системный администратор

// ---- RBAC Permissions ----
export type ModuleKey =
  | 'hr'
  | 'projects'
  | 'finance'
  | 'treasury'
  | 'contracts'
  | 'subcontractors'
  | 'procurement'
  | 'warehouse'
  | 'equipment'
  | 'hse'
  | 'documents'
  | 'reporting'
  | 'ai_copilot'
  | 'admin';

export type Permission = 'view' | 'create' | 'edit' | 'delete' | 'approve';

export type ModulePermissions = Partial<Record<Permission, boolean>>;

export type RBACMatrix = Record<UserRole, Partial<Record<ModuleKey, ModulePermissions>>>;

// ---- User Profile ----
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  companyId: string;
  department?: string;
  position?: string;
  photoURL?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

// ---- Company / Tenant ----
export interface Company {
  id: string;
  name: string;
  legalName: string;
  taxId: string;           // ИНН
  logoUrl?: string;
  industry: string;
  createdAt: string;
}

// ---- Project ----
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';

export interface Project {
  id: string;
  companyId: string;
  code: string;
  name: string;
  customerName: string;
  status: ProjectStatus;
  contractValue: number;
  currency: 'UZS' | 'USD' | 'EUR' | 'RUB';
  startDate: string;
  endDate: string;
  location: string;
  projectManagerId: string;
  description?: string;
  createdAt: string;
}

// ---- WBS Item ----
export interface WBSItem {
  id: string;
  projectId: string;
  parentId: string | null;
  code: string;
  name: string;
  unit: string;
  plannedQty: number;
  plannedCost: number;
  actualQty?: number;
  actualCost?: number;
  progress?: number; // 0-100
  level: number;
}

// ---- Pipeline Joint (Welding Journal) ----
export type NDTStatus = 'pending' | 'passed' | 'failed' | 'rework';
export type EntryMethod = 'auto' | 'manual';

export interface PipelineJoint {
  id: string;
  projectId: string;
  wbsId: string;
  jointNumber: string;
  chainageKm: number;
  pipeGrade: string;
  diameterMm: number;
  wallThickness: number;
  welderId: string;
  weldDate: string;
  ndtStatus: NDTStatus;
  ndtResult?: string;
  inspectorId?: string;
  entryMethod: EntryMethod;
  createdBy: string;
  createdAt: string;
}

// ---- CVR Snapshot ----
export interface CVRSnapshot {
  id: string;
  projectId: string;
  periodDate: string;
  plannedValue: number;     // PV / BCWS
  earnedValue: number;      // EV / BCWP
  actualCost: number;       // AC / ACWP
  costVariance: number;     // CV = EV - AC
  scheduleVariance: number; // SV = EV - PV
  cpi: number;              // CPI = EV / AC
  spi: number;              // SPI = EV / PV
  eac: number;              // Estimate at Completion
  etc: number;              // Estimate to Complete
  createdAt: string;
}

// ---- Payment Request ----
export type PaymentStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'paid';

export interface PaymentRequest {
  id: string;
  companyId: string;
  projectId: string;
  costCenterId: string;
  contractorId: string;
  amount: number;
  currency: string;
  description: string;
  requestedBy: string;
  status: PaymentStatus;
  budgetCheckResult?: 'passed' | 'blocked' | 'over_limit';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

// ---- Equipment ----
export type EquipmentOwnership = 'own' | 'lease' | 'hired';

export interface Equipment {
  id: string;
  companyId: string;
  code: string;
  name: string;
  type: string;
  brand: string;
  model: string;
  year: number;
  ownership: EquipmentOwnership;
  gpsDeviceId?: string;
  currentHours: number;
  nextServiceHours: number;
  currentProjectId?: string;
  status: 'active' | 'in_repair' | 'idle' | 'decommissioned';
  createdAt: string;
}

// ---- HSE Incident ----
export type IncidentSeverity = 'near_miss' | 'first_aid' | 'lost_time' | 'fatality';

export interface HSEIncident {
  id: string;
  projectId: string;
  incidentType: string;
  severity: IncidentSeverity;
  dateTime: string;
  location: string;
  description: string;
  reportedBy: string;
  rcaStatus: 'open' | 'in_progress' | 'closed';
  rcaReportUrl?: string;
  createdAt: string;
}

// ---- Notification ----
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  module: ModuleKey;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}
