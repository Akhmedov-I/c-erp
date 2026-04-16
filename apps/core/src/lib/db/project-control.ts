// ============================================================
// PROJECT FINANCIAL CONTROL — Firestore CRUD Layer
// Collections:
//   project_budgets, budget_items
//   pnl_forecasts, cashflow_forecasts
//   daily_reports, weekly_reports, risk_register
// ============================================================
import {
  collection, doc, addDoc, updateDoc, getDoc, getDocs, setDoc,
  query, where, orderBy, limit, serverTimestamp, onSnapshot,
  Timestamp, QueryConstraint, deleteDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type {
  ProjectBudget, BudgetItem, BudgetLot, BudgetLotCode,
  PnLForecast, PnLRow,
  CashFlowForecast, CashFlowRow, CashFlowSummary,
  DailyReport,
  WeeklyReport, RiskRegisterItem, EVMMetrics,
  ProjectFinanceSummary,
  MonthlyAllocation,
} from '@/types/project-control';

// ─── Helpers ─────────────────────────────────────────────────
function toData<T>(snap: any): T | null {
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as T;
}

function toDocs<T>(snap: any): T[] {
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() } as T));
}

function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// ========================
// BUDGET
// ========================
const BUDGET_COL = 'project_budgets';
const BUDGET_ITEMS_COL = 'budget_items';

export async function createProjectBudget(
  budget: Omit<ProjectBudget, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const ref = await addDoc(collection(db, BUDGET_COL), {
    ...budget,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getProjectBudget(projectId: string): Promise<ProjectBudget | null> {
  const q = query(
    collection(db, BUDGET_COL),
    where('projectId', '==', projectId),
    orderBy('version', 'desc'),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as ProjectBudget;
}

export async function updateProjectBudget(id: string, data: Partial<ProjectBudget>): Promise<void> {
  await updateDoc(doc(db, BUDGET_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function approveBudget(id: string, approvedBy: string): Promise<void> {
  await updateDoc(doc(db, BUDGET_COL, id), {
    status: 'baseline',
    approvedBy,
    approvedAt: serverTimestamp(),
    baselinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// Budget Items
export async function addBudgetItem(
  item: Omit<BudgetItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const ref = await addDoc(collection(db, BUDGET_ITEMS_COL), {
    ...item,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getBudgetItems(projectId: string, lotCode?: BudgetLotCode): Promise<BudgetItem[]> {
  const constraints: QueryConstraint[] = [
    where('projectId', '==', projectId),
    orderBy('lotCode'),
    orderBy('itemCode'),
  ];
  if (lotCode) constraints.push(where('lotCode', '==', lotCode));
  const snap = await getDocs(query(collection(db, BUDGET_ITEMS_COL), ...constraints));
  return toDocs<BudgetItem>(snap);
}

export async function updateBudgetItem(id: string, data: Partial<BudgetItem>): Promise<void> {
  await updateDoc(doc(db, BUDGET_ITEMS_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteBudgetItem(id: string): Promise<void> {
  await deleteDoc(doc(db, BUDGET_ITEMS_COL, id));
}

export function subscribeBudgetItems(
  projectId: string,
  callback: (items: BudgetItem[]) => void
): () => void {
  const q = query(
    collection(db, BUDGET_ITEMS_COL),
    where('projectId', '==', projectId),
    orderBy('lotCode'),
    orderBy('itemCode')
  );
  return onSnapshot(q, (snap) => callback(toDocs<BudgetItem>(snap)));
}

/** Compute aggregated lot summaries from items */
export function aggregateLots(items: BudgetItem[]): BudgetLot[] {
  const lotCodes: BudgetLotCode[] = ['PD', 'TMC', 'USL', 'SMR', 'ADM'];
  return lotCodes.map((lotCode) => {
    const lotItems = items.filter((i) => i.lotCode === lotCode);
    const totalBudget = lotItems.reduce((s, i) => s + i.totalBudget, 0);
    const totalActual = lotItems.reduce((s, i) => s + (i.actualSpent ?? 0), 0);
    const progress =
      totalBudget > 0
        ? lotItems.reduce((s, i) => s + (i.progress ?? 0) * i.totalBudget, 0) / totalBudget
        : 0;
    return { lotCode, items: lotItems, totalBudget, totalActual, progress };
  });
}

/** Generate empty monthly allocations for a date range */
export function generateMonthlyAllocations(
  startMonth: string,
  endMonth: string
): MonthlyAllocation[] {
  const result: MonthlyAllocation[] = [];
  const [sy, sm] = startMonth.split('-').map(Number);
  const [ey, em] = endMonth.split('-').map(Number);
  let y = sy, m = sm;
  while (y < ey || (y === ey && m <= em)) {
    result.push({ month: `${y}-${String(m).padStart(2, '0')}`, planPct: 0 });
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return result;
}

// ========================
// P&L FORECAST
// ========================
const PNL_COL = 'pnl_forecasts';

export async function upsertPnLForecast(
  forecast: Omit<PnLForecast, 'id' | 'updatedAt'>
): Promise<void> {
  const docRef = doc(db, PNL_COL, forecast.projectId);
  await setDoc(docRef, { ...forecast, updatedAt: serverTimestamp() }, { merge: true });
}

export async function getPnLForecast(projectId: string): Promise<PnLForecast | null> {
  const snap = await getDoc(doc(db, PNL_COL, projectId));
  return toData<PnLForecast>(snap);
}

export function subscribePnLForecast(
  projectId: string,
  callback: (f: PnLForecast | null) => void
): () => void {
  return onSnapshot(doc(db, PNL_COL, projectId), (snap) =>
    callback(toData<PnLForecast>(snap))
  );
}

// ========================
// CASH FLOW FORECAST
// ========================
const CF_COL = 'cashflow_forecasts';

export async function upsertCashFlowForecast(
  forecast: Omit<CashFlowForecast, 'id' | 'updatedAt'>
): Promise<void> {
  const docRef = doc(db, CF_COL, forecast.projectId);
  await setDoc(docRef, { ...forecast, updatedAt: serverTimestamp() }, { merge: true });
}

export async function getCashFlowForecast(projectId: string): Promise<CashFlowForecast | null> {
  const snap = await getDoc(doc(db, CF_COL, projectId));
  return toData<CashFlowForecast>(snap);
}

export function subscribeCashFlowForecast(
  projectId: string,
  callback: (f: CashFlowForecast | null) => void
): () => void {
  return onSnapshot(doc(db, CF_COL, projectId), (snap) =>
    callback(toData<CashFlowForecast>(snap))
  );
}

/** Recalculate monthly summary rows from CashFlowRows */
export function computeCashFlowSummary(
  rows: CashFlowRow[],
  months: string[],
  openingBalance: number = 0
): CashFlowSummary[] {
  let balance = openingBalance;
  return months.map((month) => {
    const totalInflow = rows
      .filter((r) => r.category.startsWith('inflow'))
      .reduce((s, r) => {
        const cell = r.months.find((m) => m.month === month);
        return s + (cell?.planAmount ?? 0);
      }, 0);
    const totalOutflow = rows
      .filter((r) => r.category.startsWith('outflow'))
      .reduce((s, r) => {
        const cell = r.months.find((m) => m.month === month);
        return s + (cell?.planAmount ?? 0);
      }, 0);
    const ncf = totalInflow - totalOutflow;
    const openingBalance = balance;
    balance += ncf;
    return { month, totalInflow, totalOutflow, ncf, openingBalance, closingBalance: balance };
  });
}

// ========================
// DAILY REPORTS
// ========================
const DAILY_COL = 'daily_reports';

export async function createDailyReport(
  report: Omit<DailyReport, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const ref = await addDoc(collection(db, DAILY_COL), {
    ...report,
    weekNumber: getISOWeek(new Date(report.reportDate)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDailyReport(id: string, data: Partial<DailyReport>): Promise<void> {
  await updateDoc(doc(db, DAILY_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getDailyReport(id: string): Promise<DailyReport | null> {
  return toData<DailyReport>(await getDoc(doc(db, DAILY_COL, id)));
}

export async function getDailyReports(
  projectId: string,
  fromDate?: string,
  toDate?: string,
  lim = 30
): Promise<DailyReport[]> {
  const constraints: QueryConstraint[] = [
    where('projectId', '==', projectId),
    orderBy('reportDate', 'desc'),
    limit(lim),
  ];
  if (fromDate) constraints.push(where('reportDate', '>=', fromDate));
  if (toDate) constraints.push(where('reportDate', '<=', toDate));
  const snap = await getDocs(query(collection(db, DAILY_COL), ...constraints));
  return toDocs<DailyReport>(snap);
}

export function subscribeDailyReports(
  projectId: string,
  callback: (reports: DailyReport[]) => void,
  lim = 14
): () => void {
  const q = query(
    collection(db, DAILY_COL),
    where('projectId', '==', projectId),
    orderBy('reportDate', 'desc'),
    limit(lim)
  );
  return onSnapshot(q, (snap) => callback(toDocs<DailyReport>(snap)));
}

export async function submitDailyReport(id: string, submittedBy: string): Promise<void> {
  await updateDoc(doc(db, DAILY_COL, id), {
    status: 'submitted',
    submittedBy,
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ========================
// WEEKLY REPORTS
// ========================
const WEEKLY_COL = 'weekly_reports';

export async function createWeeklyReport(
  report: Omit<WeeklyReport, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const ref = await addDoc(collection(db, WEEKLY_COL), {
    ...report,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateWeeklyReport(id: string, data: Partial<WeeklyReport>): Promise<void> {
  await updateDoc(doc(db, WEEKLY_COL, id), { ...data, updatedAt: serverTimestamp() });
}

export async function getWeeklyReports(
  projectId: string,
  lim = 20
): Promise<WeeklyReport[]> {
  const q = query(
    collection(db, WEEKLY_COL),
    where('projectId', '==', projectId),
    orderBy('year', 'desc'),
    orderBy('weekNumber', 'desc'),
    limit(lim)
  );
  const snap = await getDocs(q);
  return toDocs<WeeklyReport>(snap);
}

export function subscribeWeeklyReports(
  projectId: string,
  callback: (reports: WeeklyReport[]) => void,
  lim = 20
): () => void {
  const q = query(
    collection(db, WEEKLY_COL),
    where('projectId', '==', projectId),
    orderBy('year', 'desc'),
    orderBy('weekNumber', 'desc'),
    limit(lim)
  );
  return onSnapshot(q, (snap) => callback(toDocs<WeeklyReport>(snap)));
}

export async function approveWeeklyReport(id: string, approvedBy: string): Promise<void> {
  await updateDoc(doc(db, WEEKLY_COL, id), {
    status: 'approved',
    approvedBy,
    updatedAt: serverTimestamp(),
  });
}

/** Compute EVM metrics from progress entries and budget */
export function computeEVM(
  progressEntries: WeeklyReport['progressEntries'],
  bac: number
): EVMMetrics {
  const percentComplete =
    progressEntries.reduce((s, e) => s + e.actualPct * (e.weight / 100), 0);
  const plannedPct =
    progressEntries.reduce((s, e) => s + e.baselinePct * (e.weight / 100), 0);

  const earnedValue = (percentComplete / 100) * bac;
  const plannedValue = (plannedPct / 100) * bac;
  // actualCost: ideally from daily reports sum; approximate from budget for now
  const actualCost = earnedValue * 1.05; // placeholder until actual data is wired

  const costVariance = earnedValue - actualCost;
  const scheduleVariance = earnedValue - plannedValue;
  const cpi = actualCost > 0 ? earnedValue / actualCost : 1;
  const spi = plannedValue > 0 ? earnedValue / plannedValue : 1;
  const eac = cpi > 0 ? bac / cpi : bac;
  const etc = eac - actualCost;
  const tcpi = (bac - earnedValue) > 0 ? (bac - earnedValue) / (bac - actualCost) : 1;

  return {
    plannedValue,
    earnedValue,
    actualCost,
    costVariance,
    scheduleVariance,
    cpi: Math.round(cpi * 100) / 100,
    spi: Math.round(spi * 100) / 100,
    eac,
    etc,
    bac,
    tcpi: Math.round(tcpi * 100) / 100,
    percentComplete: Math.round(percentComplete * 10) / 10,
  };
}

// ========================
// RISK REGISTER
// ========================
const RISK_COL = 'risk_register';

export async function addRisk(
  risk: Omit<RiskRegisterItem, 'id'>
): Promise<string> {
  const ref = await addDoc(collection(db, RISK_COL), risk);
  return ref.id;
}

export async function updateRisk(id: string, data: Partial<RiskRegisterItem>): Promise<void> {
  await updateDoc(doc(db, RISK_COL, id), data);
}

export async function getRisks(projectId: string): Promise<RiskRegisterItem[]> {
  const q = query(
    collection(db, RISK_COL),
    where('projectId', '==', projectId),
    orderBy('riskScore', 'desc')
  );
  const snap = await getDocs(q);
  return toDocs<RiskRegisterItem>(snap);
}

// ========================
// FINANCE AGGREGATES
// ========================
export async function getProjectFinanceSummaries(
  projectIds: string[]
): Promise<ProjectFinanceSummary[]> {
  // Batch-fetch: Firestore 'in' supports up to 30 items
  const chunks: string[][] = [];
  for (let i = 0; i < projectIds.length; i += 30) {
    chunks.push(projectIds.slice(i, i + 30));
  }
  const summaries: ProjectFinanceSummary[] = [];
  for (const chunk of chunks) {
    const q = query(
      collection(db, BUDGET_COL),
      where('projectId', 'in', chunk),
      orderBy('version', 'desc')
    );
    const snap = await getDocs(q);
    const seen = new Set<string>();
    snap.docs.forEach((d) => {
      const data = d.data() as ProjectBudget;
      if (!seen.has(data.projectId)) {
        seen.add(data.projectId);
        const grossProfit = data.totalBudget * 0.15; // placeholder
        summaries.push({
          projectId: data.projectId,
          projectName: '',
          contractValue: data.totalBudget * 1.18,
          totalBudget: data.totalBudget,
          totalActualCost: data.totalActual,
          earnedValue: (data.overallProgress / 100) * data.totalBudget,
          grossProfit,
          grossMarginPct: 15,
          netProfit: grossProfit * 0.7,
          netMarginPct: 10.5,
          cashBalance: 0,
          cpi: data.totalActual > 0 ? ((data.overallProgress / 100) * data.totalBudget) / data.totalActual : 1,
          spi: 1,
          overallProgress: data.overallProgress,
          currency: data.currency,
        });
      }
    });
  }
  return summaries;
}
