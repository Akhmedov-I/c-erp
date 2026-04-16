// ============================================================
// PROJECT FINANCIAL CONTROL — Type Definitions
// Covers: Budget (WBS/LOTs), P&L, Cash Flow, Daily Report,
//         Weekly Report, EVM Metrics, Risk Register
// ============================================================

// ─── Common ──────────────────────────────────────────────────
export type Currency = 'UZS' | 'USD' | 'EUR' | 'RUB';

export type BudgetLotCode = 'PD' | 'TMC' | 'USL' | 'SMR' | 'ADM';

export const LOT_LABELS: Record<BudgetLotCode, string> = {
  PD:  'ПД — Проектная документация',
  TMC: 'ТМЦ — Материалы и оборудование',
  USL: 'УСЛ — Услуги',
  SMR: 'СМР — Строительно-монтажные работы',
  ADM: 'АДМ — Административные расходы',
};

/** One month column in the budget grid: YYYY-MM */
export interface MonthlyAllocation {
  month: string;            // "2026-04"
  planPct: number;          // planned % of lot/item budget to spend this month (0–100)
  actualPct?: number;       // actual % spent
  planAmount?: number;      // computed: (planPct/100) * budgetAmount
  actualAmount?: number;    // computed: (actualPct/100) * budgetAmount
}

// ─── Budget ──────────────────────────────────────────────────
export type BudgetStatus = 'draft' | 'pending_approval' | 'approved' | 'baseline';

export interface BudgetItem {
  id: string;
  projectId: string;
  lotCode: BudgetLotCode;
  /** Hierarchical code: "1.1.2" */
  itemCode: string;
  name: string;
  unit: string;       // ед.изм.
  qty: number;
  unitRate: number;   // ставка в валюте проекта
  currency: Currency;
  totalBudget: number; // qty * unitRate
  /** Monthly % of totalBudget to be consumed */
  monthlyPlan: MonthlyAllocation[];
  /** Actual data from Daily/Weekly reports */
  actualSpent?: number;
  progress?: number;  // 0–100 weighted physical progress
  notes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface BudgetLot {
  lotCode: BudgetLotCode;
  items: BudgetItem[];
  totalBudget: number;   // sum of items
  totalActual: number;
  progress: number;      // weighted avg
}

export interface ProjectBudget {
  id: string;
  projectId: string;
  version: number;        // budget version (v1, v2, v3…)
  status: BudgetStatus;
  currency: Currency;
  /** Start / end months for the budget grid */
  startMonth: string;    // "2026-04"
  endMonth: string;      // "2027-04"
  lots: BudgetLot[];
  totalBudget: number;
  totalActual: number;
  overallProgress: number;
  approvedBy?: string;
  approvedAt?: any;
  baselinedAt?: any;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

// ─── P&L Forecast ────────────────────────────────────────────
export type PnLRowType =
  | 'revenue'
  | 'cogs_pd' | 'cogs_tmc' | 'cogs_usl' | 'cogs_smr' | 'cogs_adm'
  | 'gross_profit'
  | 'opex'
  | 'ebitda'
  | 'tax_vat' | 'tax_income'
  | 'net_profit';

export interface PnLMonthCell {
  month: string;
  planAmount: number;
  actualAmount: number;
  variance: number; // actual - plan
}

export interface PnLRow {
  rowType: PnLRowType;
  label: string;
  isHeader?: boolean;
  isSummary?: boolean;
  months: PnLMonthCell[];
  total: number;
}

export interface PnLForecast {
  id: string;
  projectId: string;
  currency: Currency;
  rows: PnLRow[];
  grossMarginPct: number;
  netMarginPct: number;
  startMonth: string;
  endMonth: string;
  updatedAt: any;
  updatedBy: string;
}

// ─── Cash Flow ────────────────────────────────────────────────
export type CashFlowCategory =
  | 'inflow_advance'        // аванс от заказчика
  | 'inflow_progress'       // оплата актов выполненных работ
  | 'inflow_final'          // финальный расчет
  | 'outflow_tmc'           // оплата поставщикам ТМЦ
  | 'outflow_smr'           // оплата субподрядчикам СМР
  | 'outflow_usl'           // оплата за услуги
  | 'outflow_adm'           // административные расходы
  | 'outflow_tax'           // налоги
  | 'outflow_salary';       // зарплата (если проект несёт)

export interface CashFlowCell {
  month: string;
  planAmount: number;
  actualAmount: number;
}

export interface CashFlowRow {
  id: string;
  projectId: string;
  category: CashFlowCategory;
  label: string;
  /** Payment terms description: "30% advance, 70% on delivery" */
  paymentTerms?: string;
  months: CashFlowCell[];
  total: number;
}

export interface CashFlowSummary {
  month: string;
  totalInflow: number;
  totalOutflow: number;
  ncf: number;              // Net Cash Flow = inflow - outflow
  openingBalance: number;
  closingBalance: number;
}

export interface CashFlowForecast {
  id: string;
  projectId: string;
  currency: Currency;
  rows: CashFlowRow[];
  monthlySummary: CashFlowSummary[];
  startMonth: string;
  endMonth: string;
  updatedAt: any;
  updatedBy: string;
}

// ─── Daily Report ─────────────────────────────────────────────
export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'windy' | 'stormy' | 'snowy';
export type EquipmentDailyStatus = 'working' | 'idle' | 'breakdown' | 'maintenance';

export interface DailyWorkEntry {
  id: string;
  wbsItemId: string;       // linked WBS item
  wbsCode: string;
  description: string;
  unit: string;
  plannedQtyToday: number;
  actualQtyToday: number;
  plannedQtyTomorrow: number;
  cumulativeActual?: number;
  notes?: string;
}

export interface DailyLaborEntry {
  role: string;            // e.g. "Сварщик", "Инженер ПТО"
  planned: number;         // кол-во по плану
  actual: number;          // явка
  absent: number;
}

export interface DailyEquipmentEntry {
  equipmentId?: string;
  name: string;            // "Экскаватор Komatsu PC300"
  status: EquipmentDailyStatus;
  workingHours: number;
  idleHours: number;
  fuelConsumed?: number;   // литров
  notes?: string;
}

export interface DailyMaterialEntry {
  materialName: string;
  unit: string;
  received: number;
  consumed: number;
  balance: number;
}

export interface DailyHSEEntry {
  incidentOccurred: boolean;
  incidentDescription?: string;
  toolboxTalkConducted: boolean;
  inspectionConducted: boolean;
  inspectionNotes?: string;
}

export type DailyReportStatus = 'draft' | 'submitted' | 'reviewed';

export interface DailyReport {
  id: string;
  projectId: string;
  reportDate: string;        // ISO date "2026-04-01"
  weekNumber: number;        // ISO week
  /** Field conditions */
  weather: WeatherCondition;
  temperatureC: number;
  siteAccessible: boolean;
  /** Work progress entries */
  workEntries: DailyWorkEntry[];
  /** Labor */
  laborEntries: DailyLaborEntry[];
  totalPresent: number;
  totalAbsent: number;
  /** Equipment */
  equipmentEntries: DailyEquipmentEntry[];
  /** Materials */
  materialEntries: DailyMaterialEntry[];
  /** HSE */
  hse: DailyHSEEntry;
  /** Narrative */
  generalNotes?: string;
  /** Approval */
  status: DailyReportStatus;
  submittedBy: string;
  submittedAt?: any;
  reviewedBy?: string;
  reviewedAt?: any;
  createdAt: any;
  updatedAt: any;
}

// ─── Weekly Report ────────────────────────────────────────────
export interface WeeklyProgressEntry {
  wbsItemId: string;
  wbsCode: string;
  activityName: string;
  unit: string;
  totalQty: number;
  weight: number;            // % weight for overall progress calc (sums to 100)
  baselinePct: number;       // planned % this week per original schedule
  actualPct: number;         // actual cumulative % complete
  variance: number;          // actualPct - baselinePct (SV in %)
  previousPct: number;       // last week's actual %
  weeklyAchievement: number; // actualPct - previousPct
}

export interface RiskRegisterItem {
  id: string;
  projectId: string;
  weeklyReportId: string;
  eventDescription: string;
  category: 'schedule' | 'cost' | 'quality' | 'hse' | 'procurement' | 'weather';
  impact: 'low' | 'medium' | 'high' | 'critical';
  probability: 'low' | 'medium' | 'high';
  riskScore: number;        // impact * probability (computed)
  status: 'open' | 'mitigated' | 'closed';
  mitigationPlan: string;
  responsibleParty: string;
  dueDate?: string;
  closedAt?: string;
}

/** EVM Snapshot for the week */
export interface EVMMetrics {
  /** Planned Value (BCWS) — budget for work scheduled to date */
  plannedValue: number;
  /** Earned Value (BCWP) — budget for work actually done */
  earnedValue: number;
  /** Actual Cost (ACWP) */
  actualCost: number;
  /** Cost Variance = EV - AC */
  costVariance: number;
  /** Schedule Variance = EV - PV */
  scheduleVariance: number;
  /** Cost Performance Index = EV / AC */
  cpi: number;
  /** Schedule Performance Index = EV / PV */
  spi: number;
  /** Estimate at Completion = BAC / CPI */
  eac: number;
  /** Estimate to Complete = EAC - AC */
  etc: number;
  /** Budget at Completion */
  bac: number;
  /** To Complete Performance Index = (BAC - EV) / (BAC - AC) */
  tcpi: number;
  /** Percent Complete */
  percentComplete: number;
}

export type WeeklyReportStatus = 'draft' | 'submitted' | 'approved';

export interface WeeklyReport {
  id: string;
  projectId: string;
  weekNumber: number;
  year: number;
  /** ISO dates */
  weekStartDate: string;
  weekEndDate: string;
  /** Weighted progress entries (one per major WBS activity) */
  progressEntries: WeeklyProgressEntry[];
  /** Overall project progress (weighted sum) */
  overallProgress: number;
  /** EVM */
  evm: EVMMetrics;
  /** S-curve data points (cumulative) */
  sCurveData: { month: string; planned: number; actual: number }[];
  /** Risk register */
  risks: RiskRegisterItem[];
  /** Key achievements / issues narrative */
  keyAchievements: string;
  keyIssues: string;
  lookahead: string;        // plan for next week
  status: WeeklyReportStatus;
  preparedBy: string;
  reviewedBy?: string;
  approvedBy?: string;
  createdAt: any;
  updatedAt: any;
}

// ─── Finance Dashboard Aggregates ─────────────────────────────
export interface ProjectFinanceSummary {
  projectId: string;
  projectName: string;
  contractValue: number;
  totalBudget: number;
  totalActualCost: number;
  earnedValue: number;
  grossProfit: number;
  grossMarginPct: number;
  netProfit: number;
  netMarginPct: number;
  cashBalance: number;
  cpi: number;
  spi: number;
  overallProgress: number;
  currency: Currency;
}
