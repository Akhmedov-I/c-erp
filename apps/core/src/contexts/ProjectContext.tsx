'use client';
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type LotCode = 'PD' | 'TMC' | 'USL' | 'SMR' | 'ADM';

export interface BudgetItem {
  id: string;
  lotCode: LotCode;
  /** e.g. "1" for статья, "1.1" for подстатья */
  itemCode: string;
  level: 1 | 2; // 1 = статья, 2 = подстатья
  parentId: string | null;
  name: string;
  unit: string;
  qty: number;
  unitRate: number;
  currency: string;
  totalBudget: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  predecessorId: string | null; // id of predecessor item
  notes: string;
  /** Monthly breakdown: key = 'YYYY-MM', value = percentage */
  monthlyPct: Record<string, number>;
  actualPct: number; // filled from daily reports
}

export interface DailyWorkEntry {
  budgetItemId: string;
  lotCode: LotCode;
  itemCode: string;
  description: string;
  unit: string;
  plannedQty: number;
  actualQty: number;
  plannedTomorrow: number;
}

export interface DailyEquipmentEntry {
  id: string;
  name: string;
  regNumber: string;
  status: 'working' | 'idle' | 'breakdown' | 'maintenance';
  workingHours: number;
  idleHours: number;
  fuelConsumed: number;
  notes: string;
}

export interface DailyLaborEntry {
  role: string;
  planned: number;
  actual: number;
}

export interface DailyMaterialEntry {
  id: string;
  materialName: string;
  unit: string;
  received: number;
  consumed: number;
  balance: number;
}

export interface DailyHSEEntry {
  toolboxTalkConducted: boolean;
  inspectionConducted: boolean;
  incidentOccurred: boolean;
  incidentDescription?: string;
}

export interface DailyReport {
  id: string;
  projectId: string;
  date: string; // YYYY-MM-DD
  reportNumber: number; // P01, P02...
  weather: 'sunny' | 'cloudy' | 'rainy' | 'windy' | 'stormy';
  temperature: number;
  siteAccessible: boolean;
  workEntries: DailyWorkEntry[];
  laborEntries: DailyLaborEntry[];
  equipmentEntries: DailyEquipmentEntry[];
  materialEntries: DailyMaterialEntry[];
  hse: DailyHSEEntry;
  notes: string;
  status: 'draft' | 'submitted';
  submittedAt?: string;
}

export interface WeeklyReport {
  id: string;
  projectId: string;
  weekNumber: number; // 1, 2, 3...
  weekLabel: string; // "Неделя 14 (31 мар — 6 апр 2026)"
  startDate: string;
  endDate: string;
  achievements: string;
  issues: string;
  lookahead: string;
  risks: Array<{
    id: string;
    description: string;
    category: string;
    impact: 'low' | 'medium' | 'high' | 'critical';
    probability: 'low' | 'medium' | 'high';
    riskScore: number;
    status: 'open' | 'mitigated' | 'closed';
    mitigationPlan: string;
    responsibleParty: string;
    dueDate: string;
  }>;
  status: 'draft' | 'submitted';
  submittedAt?: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  customerName: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  contractValue: number;
  currency: string;
  startDate: string;
  endDate: string;
  location: string;
  pmName: string;
  cfoName: string;
  siteManagerName: string;
  chiefEngineerName: string;
  description: string;
  /** Revenue plan per month: key = 'YYYY-MM', value = amount */
  revenuePlan: Record<string, number>;
  /** Cash inflow plan per month */
  cashInflowPlan: Record<string, number>;
  /** Cash outflow plan per month */
  cashOutflowPlan: Record<string, number>;
}

interface ProjectContextValue {
  project: Project | null;
  budgetItems: BudgetItem[];
  dailyReports: DailyReport[];
  weeklyReports: WeeklyReport[];
  // Budget CRUD
  addBudgetItem: (item: Omit<BudgetItem, 'id'>) => string;
  updateBudgetItem: (id: string, data: Partial<BudgetItem>) => void;
  deleteBudgetItem: (id: string) => void;
  // Monthly plan
  updateMonthlyPct: (itemId: string, month: string, pct: number) => void;
  distributeEvenly: (itemId: string) => void;
  // Daily reports
  addDailyReport: (report: Omit<DailyReport, 'id' | 'reportNumber'>) => void;
  updateDailyReport: (id: string, data: Partial<DailyReport>) => void;
  submitDailyReport: (id: string) => void;
  // Weekly reports
  addWeeklyReport: (report: Omit<WeeklyReport, 'id'>) => void;
  updateWeeklyReport: (id: string, data: Partial<WeeklyReport>) => void;
  submitWeeklyReport: (id: string) => void;
  // Revenue plan
  updateRevenuePlan: (month: string, amount: number) => void;
  updateCashInflowPlan: (month: string, amount: number) => void;
  // Derived
  getMonthRange: () => string[]; // array of 'YYYY-MM'
  getActualPctForItem: (itemId: string, upToDate?: string) => number;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function monthsBetween(start: string, end: string): string[] {
  const months: string[] = [];
  const s = new Date(start + '-01');
  const e = new Date(end + '-01');
  const cur = new Date(s);
  while (cur <= e) {
    months.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return months;
}

function dateToMonth(dateStr: string): string {
  return dateStr.slice(0, 7); // 'YYYY-MM'
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

const SEED_PROJECT: Project = {
  id: 'prj-001',
  code: 'GZ-2025-01',
  name: 'Газопровод Навои–Бухара',
  customerName: 'АО «Узтрансгаз»',
  status: 'active',
  contractValue: 12_400_000,
  currency: 'USD',
  startDate: '2025-11-01',
  endDate: '2027-03-31',
  location: 'Навоийская обл. — Бухарская обл.',
  pmName: 'Иванов А.В.',
  cfoName: 'Петрова М.С.',
  siteManagerName: 'Кузнецов Д.И.',
  chiefEngineerName: 'Юсупов Б.К.',
  description: 'Строительство газопровода высокого давления Навои–Бухара протяженностью 182 км',
  revenuePlan: {},
  cashInflowPlan: {},
  cashOutflowPlan: {},
};

const SEED_ITEMS: BudgetItem[] = [
  // PD
  { id: 'bi-pd-1', lotCode: 'PD', itemCode: '1', level: 1, parentId: null, name: 'Проектно-изыскательские работы', unit: 'компл.', qty: 1, unitRate: 180_000, currency: 'USD', totalBudget: 180_000, startDate: '2025-11-01', endDate: '2026-02-28', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 60 },
  { id: 'bi-pd-1-1', lotCode: 'PD', itemCode: '1.1', level: 2, parentId: 'bi-pd-1', name: 'Инженерные изыскания', unit: 'компл.', qty: 1, unitRate: 80_000, currency: 'USD', totalBudget: 80_000, startDate: '2025-11-01', endDate: '2026-01-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 100 },
  { id: 'bi-pd-1-2', lotCode: 'PD', itemCode: '1.2', level: 2, parentId: 'bi-pd-1', name: 'Разработка ПД и РД', unit: 'компл.', qty: 1, unitRate: 100_000, currency: 'USD', totalBudget: 100_000, startDate: '2025-12-01', endDate: '2026-02-28', predecessorId: 'bi-pd-1-1', notes: '', monthlyPct: {}, actualPct: 30 },
  // TMC
  { id: 'bi-tmc-1', lotCode: 'TMC', itemCode: '2', level: 1, parentId: null, name: 'Материалы и оборудование', unit: '', qty: 1, unitRate: 0, currency: 'USD', totalBudget: 1_380_000, startDate: '2026-01-01', endDate: '2026-09-30', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 18 },
  { id: 'bi-tmc-1-1', lotCode: 'TMC', itemCode: '2.1', level: 2, parentId: 'bi-tmc-1', name: 'Трубы стальные ГОСТ 8732 DN400', unit: 'тн.', qty: 850, unitRate: 1_200, currency: 'USD', totalBudget: 1_020_000, startDate: '2026-01-01', endDate: '2026-07-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 18 },
  { id: 'bi-tmc-1-2', lotCode: 'TMC', itemCode: '2.2', level: 2, parentId: 'bi-tmc-1', name: 'Запорная арматура', unit: 'шт.', qty: 48, unitRate: 4_500, currency: 'USD', totalBudget: 216_000, startDate: '2026-03-01', endDate: '2026-06-30', predecessorId: 'bi-tmc-1-1', notes: '', monthlyPct: {}, actualPct: 35 },
  { id: 'bi-tmc-1-3', lotCode: 'TMC', itemCode: '2.3', level: 2, parentId: 'bi-tmc-1', name: 'Изоляционные материалы', unit: 'м²', qty: 12_000, unitRate: 12, currency: 'USD', totalBudget: 144_000, startDate: '2026-04-01', endDate: '2026-09-30', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 10 },
  // USL
  { id: 'bi-usl-1', lotCode: 'USL', itemCode: '3', level: 1, parentId: null, name: 'Услуги и аренда', unit: '', qty: 1, unitRate: 0, currency: 'USD', totalBudget: 246_000, startDate: '2026-02-01', endDate: '2027-01-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 20 },
  { id: 'bi-usl-1-1', lotCode: 'USL', itemCode: '3.1', level: 2, parentId: 'bi-usl-1', name: 'Аренда экскаватора Komatsu PC300', unit: 'маш/ч', qty: 3_200, unitRate: 45, currency: 'USD', totalBudget: 144_000, startDate: '2026-02-01', endDate: '2026-12-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 25 },
  { id: 'bi-usl-1-2', lotCode: 'USL', itemCode: '3.2', level: 2, parentId: 'bi-usl-1', name: 'Транспортировка труб', unit: 'рейс', qty: 120, unitRate: 850, currency: 'USD', totalBudget: 102_000, startDate: '2026-04-01', endDate: '2027-01-31', predecessorId: 'bi-tmc-1-1', notes: '', monthlyPct: {}, actualPct: 12 },
  // SMR
  { id: 'bi-smr-1', lotCode: 'SMR', itemCode: '4', level: 1, parentId: null, name: 'Строительно-монтажные работы', unit: '', qty: 1, unitRate: 0, currency: 'USD', totalBudget: 1_068_000, startDate: '2026-03-01', endDate: '2027-03-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 15 },
  { id: 'bi-smr-1-1', lotCode: 'SMR', itemCode: '4.1', level: 2, parentId: 'bi-smr-1', name: 'Земляные работы (разработка траншеи)', unit: 'м³', qty: 45_000, unitRate: 8, currency: 'USD', totalBudget: 360_000, startDate: '2026-03-01', endDate: '2026-11-30', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 20 },
  { id: 'bi-smr-1-2', lotCode: 'SMR', itemCode: '4.2', level: 2, parentId: 'bi-smr-1', name: 'Сварочные работы стыков DN400', unit: 'стык', qty: 1_200, unitRate: 380, currency: 'USD', totalBudget: 456_000, startDate: '2026-04-01', endDate: '2027-01-31', predecessorId: 'bi-smr-1-1', notes: '', monthlyPct: {}, actualPct: 15 },
  { id: 'bi-smr-1-3', lotCode: 'SMR', itemCode: '4.3', level: 2, parentId: 'bi-smr-1', name: 'Балластировка и засыпка', unit: 'м³', qty: 42_000, unitRate: 6, currency: 'USD', totalBudget: 252_000, startDate: '2026-05-01', endDate: '2027-03-31', predecessorId: 'bi-smr-1-2', notes: '', monthlyPct: {}, actualPct: 5 },
  // ADM
  { id: 'bi-adm-1', lotCode: 'ADM', itemCode: '5', level: 1, parentId: null, name: 'Административные расходы', unit: '', qty: 1, unitRate: 0, currency: 'USD', totalBudget: 561_000, startDate: '2025-11-01', endDate: '2027-03-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 23 },
  { id: 'bi-adm-1-1', lotCode: 'ADM', itemCode: '5.1', level: 2, parentId: 'bi-adm-1', name: 'ФОТ управленческого персонала', unit: 'мес', qty: 17, unitRate: 25_000, currency: 'USD', totalBudget: 425_000, startDate: '2025-11-01', endDate: '2027-03-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 23 },
  { id: 'bi-adm-1-2', lotCode: 'ADM', itemCode: '5.2', level: 2, parentId: 'bi-adm-1', name: 'Аренда и содержание базы', unit: 'мес', qty: 17, unitRate: 8_000, currency: 'USD', totalBudget: 136_000, startDate: '2025-11-01', endDate: '2027-03-31', predecessorId: null, notes: '', monthlyPct: {}, actualPct: 23 },
];

// Auto-distribute monthly percentages for seed data
function initMonthlyPct(items: BudgetItem[]): BudgetItem[] {
  return items.map(item => {
    const months = monthsBetween(dateToMonth(item.startDate), dateToMonth(item.endDate));
    if (months.length === 0) return item;
    const pctEach = parseFloat((100 / months.length).toFixed(4));
    const mp: Record<string, number> = {};
    months.forEach((m, i) => {
      mp[m] = i === months.length - 1 ? 100 - pctEach * (months.length - 1) : pctEach;
    });
    return { ...item, monthlyPct: mp };
  });
}

const SEED_DAILY: DailyReport[] = [
  {
    id: 'dr-001',
    projectId: 'prj-001',
    date: '2026-03-25',
    reportNumber: 1,
    weather: 'sunny',
    temperature: 16,
    siteAccessible: true,
    workEntries: [
      { budgetItemId: 'bi-smr-1-1', lotCode: 'SMR', itemCode: '4.1', description: 'Земляные работы', unit: 'м³', plannedQty: 800, actualQty: 720, plannedTomorrow: 850 },
    ],
    laborEntries: [
      { role: 'Прораб', planned: 1, actual: 1 },
      { role: 'Сварщик', planned: 8, actual: 7 },
      { role: 'Разнорабочий', planned: 12, actual: 10 },
    ],
    equipmentEntries: [
      { id: 'eq-1', name: 'Экскаватор Komatsu PC300', regNumber: '01 A 234 BC', status: 'working', workingHours: 8, idleHours: 0, fuelConsumed: 180, notes: '' },
    ],
    materialEntries: [
      { id: 'mat-1', materialName: 'Дизельное топливо', unit: 'л', received: 2000, consumed: 580, balance: 1420 },
    ],
    hse: { toolboxTalkConducted: true, inspectionConducted: true, incidentOccurred: false },
    notes: '',
    status: 'submitted',
    submittedAt: '2026-03-25T18:00:00Z',
  },
];

const SEED_WEEKLY: WeeklyReport[] = [
  {
    id: 'wr-001',
    projectId: 'prj-001',
    weekNumber: 14,
    weekLabel: 'Неделя 14 (31 мар — 6 апр 2026)',
    startDate: '2026-03-31',
    endDate: '2026-04-06',
    achievements: 'Завершены 4 стыка DN400 на км 12.4; Поставлено 95 м труб на базу.',
    issues: 'Отставание по сварочным работам на 5% из-за нехватки сварщиков 6-го разряда.',
    lookahead: 'Мобилизация 3 доп. сварщиков; усиление темпа земляных работ до 1 000 м³/день.',
    risks: [
      { id: 'r1', description: 'Задержка поставки запорной арматуры (таможня)', category: 'procurement', impact: 'high', probability: 'medium', riskScore: 6, status: 'open', mitigationPlan: 'Ускорить оформление, рассмотреть аналоги', responsibleParty: 'Нач. снабжения Петров', dueDate: '2026-04-15' },
      { id: 'r2', description: 'Нехватка сварщиков 6-го разряда', category: 'schedule', impact: 'medium', probability: 'high', riskScore: 6, status: 'open', mitigationPlan: 'Резерв субподряда, сверхурочные', responsibleParty: 'Прораб Иванов', dueDate: '2026-04-10' },
    ],
    status: 'draft',
  },
];

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ProjectProvider({ children, projectId }: { children: ReactNode; projectId: string }) {
  const [project, setProject] = useState<Project>(SEED_PROJECT);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>(() => initMonthlyPct(SEED_ITEMS));
  const [dailyReports, setDailyReports] = useState<DailyReport[]>(SEED_DAILY);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>(SEED_WEEKLY);

  // ─── Budget ────────────────────────────────────────────────────
  const addBudgetItem = useCallback((item: Omit<BudgetItem, 'id'>): string => {
    const id = `bi-${genId()}`;
    const months = monthsBetween(dateToMonth(item.startDate), dateToMonth(item.endDate));
    const pctEach = months.length > 0 ? parseFloat((100 / months.length).toFixed(4)) : 0;
    const mp: Record<string, number> = {};
    months.forEach((m, i) => {
      mp[m] = i === months.length - 1 ? 100 - pctEach * (months.length - 1) : pctEach;
    });
    setBudgetItems(prev => [...prev, { ...item, id, monthlyPct: mp }]);
    return id;
  }, []);

  const updateBudgetItem = useCallback((id: string, data: Partial<BudgetItem>) => {
    setBudgetItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, ...data };
      // Recalculate totalBudget if qty or unitRate changed
      if (data.qty !== undefined || data.unitRate !== undefined) {
        updated.totalBudget = updated.qty * updated.unitRate;
      }
      return updated;
    }));
  }, []);

  const deleteBudgetItem = useCallback((id: string) => {
    setBudgetItems(prev => {
      // Also delete children
      const toDelete = new Set<string>([id]);
      prev.forEach(item => { if (item.parentId === id) toDelete.add(item.id); });
      return prev.filter(item => !toDelete.has(item.id));
    });
  }, []);

  const updateMonthlyPct = useCallback((itemId: string, month: string, pct: number) => {
    setBudgetItems(prev => prev.map(item =>
      item.id === itemId
        ? { ...item, monthlyPct: { ...item.monthlyPct, [month]: pct } }
        : item
    ));
  }, []);

  const distributeEvenly = useCallback((itemId: string) => {
    setBudgetItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      const months = monthsBetween(dateToMonth(item.startDate), dateToMonth(item.endDate));
      const pctEach = months.length > 0 ? parseFloat((100 / months.length).toFixed(4)) : 0;
      const mp: Record<string, number> = {};
      months.forEach((m, i) => {
        mp[m] = i === months.length - 1 ? 100 - pctEach * (months.length - 1) : pctEach;
      });
      return { ...item, monthlyPct: mp };
    }));
  }, []);

  // ─── Daily Reports ────────────────────────────────────────────
  const addDailyReport = useCallback((report: Omit<DailyReport, 'id' | 'reportNumber'>) => {
    setDailyReports(prev => {
      const reportNumber = prev.length + 1;
      return [...prev, { ...report, id: `dr-${genId()}`, reportNumber }];
    });
  }, []);

  const updateDailyReport = useCallback((id: string, data: Partial<DailyReport>) => {
    setDailyReports(prev => prev.map(r => r.id === id ? { ...r, ...data } : r));
  }, []);

  const submitDailyReport = useCallback((id: string) => {
    setDailyReports(prev => prev.map(r =>
      r.id === id ? { ...r, status: 'submitted', submittedAt: new Date().toISOString() } : r
    ));
  }, []);

  // ─── Weekly Reports ───────────────────────────────────────────
  const addWeeklyReport = useCallback((report: Omit<WeeklyReport, 'id'>) => {
    setWeeklyReports(prev => [...prev, { ...report, id: `wr-${genId()}` }]);
  }, []);

  const updateWeeklyReport = useCallback((id: string, data: Partial<WeeklyReport>) => {
    setWeeklyReports(prev => prev.map(r => r.id === id ? { ...r, ...data } : r));
  }, []);

  const submitWeeklyReport = useCallback((id: string) => {
    setWeeklyReports(prev => prev.map(r =>
      r.id === id ? { ...r, status: 'submitted', submittedAt: new Date().toISOString() } : r
    ));
  }, []);

  // ─── Revenue / Cash Plans ─────────────────────────────────────
  const updateRevenuePlan = useCallback((month: string, amount: number) => {
    setProject(prev => ({ ...prev, revenuePlan: { ...prev.revenuePlan, [month]: amount } }));
  }, []);

  const updateCashInflowPlan = useCallback((month: string, amount: number) => {
    setProject(prev => ({ ...prev, cashInflowPlan: { ...prev.cashInflowPlan, [month]: amount } }));
  }, []);

  // ─── Derived helpers ──────────────────────────────────────────
  const getMonthRange = useCallback((): string[] => {
    const leaves = budgetItems.filter(i => i.level === 2 || (i.level === 1 && !budgetItems.some(o => o.parentId === i.id)));
    if (leaves.length === 0) return [];
    const starts = leaves.map(i => i.startDate).sort();
    const ends = leaves.map(i => i.endDate).sort();
    return monthsBetween(dateToMonth(starts[0]), dateToMonth(ends[ends.length - 1]));
  }, [budgetItems]);

  const getActualPctForItem = useCallback((itemId: string): number => {
    const item = budgetItems.find(i => i.id === itemId);
    if (!item) return 0;
    const submitted = dailyReports.filter(r => r.status === 'submitted');
    const entries = submitted.flatMap(r => r.workEntries.filter(w => w.budgetItemId === itemId));
    const totalActual = entries.reduce((s, e) => s + e.actualQty, 0);
    const totalQty = item.qty;
    if (totalQty === 0) return 0;
    return Math.min(100, Math.round((totalActual / totalQty) * 100));
  }, [budgetItems, dailyReports]);

  return (
    <ProjectContext.Provider value={{
      project,
      budgetItems,
      dailyReports,
      weeklyReports,
      addBudgetItem,
      updateBudgetItem,
      deleteBudgetItem,
      updateMonthlyPct,
      distributeEvenly,
      addDailyReport,
      updateDailyReport,
      submitDailyReport,
      addWeeklyReport,
      updateWeeklyReport,
      submitWeeklyReport,
      updateRevenuePlan,
      updateCashInflowPlan,
      getMonthRange,
      getActualPctForItem,
    }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within ProjectProvider');
  return ctx;
}
