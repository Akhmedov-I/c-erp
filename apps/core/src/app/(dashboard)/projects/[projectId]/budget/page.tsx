'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  BarChart3, Plus, Save, CheckSquare, Download, ChevronDown, ChevronRight,
  ArrowLeft, Trash2, Edit3, TrendingUp, TrendingDown, Minus, Package,
  Wrench, Truck, Building, FileText
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { subscribeBudgetItems, addBudgetItem, updateBudgetItem, deleteBudgetItem, aggregateLots, generateMonthlyAllocations } from '@/lib/db/project-control';
import type { BudgetItem, BudgetLotCode, MonthlyAllocation } from '@/types/project-control';

// ─── Config ──────────────────────────────────────────────────
const LOT_META: Record<BudgetLotCode, { label: string; icon: any; color: string; bg: string }> = {
  PD:  { label: 'ПД — Проектная документация', icon: FileText,  color: 'text-violet-600', bg: 'bg-violet-50' },
  TMC: { label: 'ТМЦ — Материалы и оборудование', icon: Package,  color: 'text-blue-600',   bg: 'bg-blue-50'   },
  USL: { label: 'УСЛ — Услуги',               icon: Truck,     color: 'text-amber-600',  bg: 'bg-amber-50'  },
  SMR: { label: 'СМР — Строительно-монтажные работы', icon: Wrench,  color: 'text-orange-600', bg: 'bg-orange-50' },
  ADM: { label: 'АДМ — Административные расходы', icon: Building, color: 'text-slate-600',  bg: 'bg-slate-50'  },
};

const LOT_ORDER: BudgetLotCode[] = ['PD', 'TMC', 'USL', 'SMR', 'ADM'];
const TABS = ['Статьи бюджета', 'Помесячный план', 'Факт vs План', 'S-Кривая'] as const;
type TabType = typeof TABS[number];

// Generate months Apr-26 to Apr-27
const DEFAULT_START = '2026-04';
const DEFAULT_END   = '2027-04';

function formatMonth(m: string) {
  const [y, mo] = m.split('-');
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' });
}

function fmt(n: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n);
}

// ─── Demo seed items ─────────────────────────────────────────
const DEMO_ITEMS: Omit<BudgetItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { projectId: 'prj-001', lotCode: 'PD',  itemCode: '1.1', name: 'Проектно-изыскательские работы', unit: 'компл.', qty: 1, unitRate: 180_000, currency: 'USD', totalBudget: 180_000, monthlyPlan: [], progress: 60 },
  { projectId: 'prj-001', lotCode: 'TMC', itemCode: '2.1', name: 'Трубы стальные ГОСТ 8732 DN400', unit: 'тн.',    qty: 850, unitRate: 1_200, currency: 'USD', totalBudget: 1_020_000, monthlyPlan: [], progress: 18 },
  { projectId: 'prj-001', lotCode: 'TMC', itemCode: '2.2', name: 'Запорная арматура (краны, вентили)', unit: 'шт.', qty: 48, unitRate: 4_500, currency: 'USD', totalBudget: 216_000, monthlyPlan: [], progress: 35 },
  { projectId: 'prj-001', lotCode: 'TMC', itemCode: '2.3', name: 'Изоляционные материалы', unit: 'м²',  qty: 12_000, unitRate: 12, currency: 'USD', totalBudget: 144_000, monthlyPlan: [], progress: 10 },
  { projectId: 'prj-001', lotCode: 'USL', itemCode: '3.1', name: 'Аренда экскаватора Komatsu PC300', unit: 'маш/ч', qty: 3_200, unitRate: 45, currency: 'USD', totalBudget: 144_000, monthlyPlan: [], progress: 25 },
  { projectId: 'prj-001', lotCode: 'USL', itemCode: '3.2', name: 'Транспортировка труб', unit: 'рейс', qty: 120, unitRate: 850, currency: 'USD', totalBudget: 102_000, monthlyPlan: [], progress: 12 },
  { projectId: 'prj-001', lotCode: 'SMR', itemCode: '4.1', name: 'Земляные работы (разработка траншеи)', unit: 'м³', qty: 45_000, unitRate: 8, currency: 'USD', totalBudget: 360_000, monthlyPlan: [], progress: 20 },
  { projectId: 'prj-001', lotCode: 'SMR', itemCode: '4.2', name: 'Сварочные работы стыков DN400', unit: 'стык', qty: 1_200, unitRate: 380, currency: 'USD', totalBudget: 456_000, monthlyPlan: [], progress: 15 },
  { projectId: 'prj-001', lotCode: 'SMR', itemCode: '4.3', name: 'Балластировка и засыпка', unit: 'м³', qty: 42_000, unitRate: 6, currency: 'USD', totalBudget: 252_000, monthlyPlan: [], progress: 5 },
  { projectId: 'prj-001', lotCode: 'ADM', itemCode: '5.1', name: 'ФОТ управленческого персонала', unit: 'мес', qty: 17, unitRate: 25_000, currency: 'USD', totalBudget: 425_000, monthlyPlan: [], progress: 23 },
  { projectId: 'prj-001', lotCode: 'ADM', itemCode: '5.2', name: 'Аренда и содержание базы', unit: 'мес', qty: 17, unitRate: 8_000, currency: 'USD', totalBudget: 136_000, monthlyPlan: [], progress: 23 },
];

export default function BudgetPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [activeTab, setActiveTab] = useState<TabType>('Статьи бюджета');
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedLots, setExpandedLots] = useState<Set<BudgetLotCode>>(new Set(LOT_ORDER));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<BudgetLotCode | null>(null);
  const [newItem, setNewItem] = useState({ name: '', unit: 'шт.', qty: '', unitRate: '', notes: '' });

  const months = generateMonthlyAllocations(DEFAULT_START, DEFAULT_END).map(m => m.month);

  useEffect(() => {
    setLoading(false);
    // Use demo data for display; real: subscribeBudgetItems(projectId, setItems)
    setItems(DEMO_ITEMS.map((item, i) => ({
      ...item,
      id: `demo-${i}`,
      monthlyPlan: generateMonthlyAllocations(DEFAULT_START, DEFAULT_END),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })));
  }, [projectId]);

  const lots = aggregateLots(items);
  const grandTotal = lots.reduce((s, l) => s + l.totalBudget, 0);
  const grandActual = lots.reduce((s, l) => s + l.totalActual, 0);
  const overallProgress = grandTotal > 0
    ? lots.reduce((s, l) => s + l.progress * l.totalBudget, 0) / grandTotal : 0;

  const toggleLot = (code: BudgetLotCode) => {
    setExpandedLots(prev => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  };

  function handlePlanPctChange(itemId: string, month: string, value: number) {
    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      const mp = item.monthlyPlan.map(mp =>
        mp.month === month
          ? { ...mp, planPct: value, planAmount: (value / 100) * item.totalBudget }
          : mp
      );
      return { ...item, monthlyPlan: mp };
    }));
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-400" />
            Бюджет расходов проекта
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Проект: <span className="text-slate-600 font-medium">Газопровод Навои–Бухара (GZ-2025-01)</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost text-sm">
            <Download className="w-4 h-4" /> Excel
          </button>
          <button className="btn-primary">
            <CheckSquare className="w-4 h-4" /> Утвердить бюджет
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Общий бюджет', value: `$${fmt(grandTotal)}`, sub: 'USD', color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Факт освоения', value: grandActual > 0 ? `$${fmt(grandActual)}` : '—', sub: `${((grandActual / grandTotal) * 100).toFixed(1)}% от бюджета`, color: 'text-slate-600', bg: 'bg-slate-50' },
          { label: 'Физ. прогресс', value: `${overallProgress.toFixed(1)}%`, sub: 'Взвешенный', color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Остаток', value: `$${fmt(grandTotal - grandActual)}`, sub: 'ETC (прогноз)', color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map(k => (
          <div key={k.label} className={cn('kpi-card border', k.bg)}>
            <p className={cn('kpi-value', k.color)}>{k.value}</p>
            <p className="kpi-label">{k.label}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100 pb-0">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
              activeTab === tab
                ? 'border-brand-500 text-brand-600 bg-brand-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB: Статьи бюджета */}
      {activeTab === 'Статьи бюджета' && (
        <div className="card overflow-hidden p-0">
          {/* Column headers */}
          <div className="grid grid-cols-[auto_1fr_80px_100px_100px_100px_80px_60px] gap-2 px-4 py-2.5 bg-slate-50 border-b text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            <span />
            <span>Наименование</span>
            <span className="text-right">Ед.изм.</span>
            <span className="text-right">Кол-во</span>
            <span className="text-right">Ставка ($)</span>
            <span className="text-right">Бюджет ($)</span>
            <span className="text-right">Прогресс</span>
            <span />
          </div>

          {LOT_ORDER.map(lotCode => {
            const lot = lots.find(l => l.lotCode === lotCode)!;
            const meta = LOT_META[lotCode];
            const Icon = meta.icon;
            const expanded = expandedLots.has(lotCode);

            return (
              <div key={lotCode} className="border-b last:border-b-0">
                {/* Lot header */}
                <button
                  onClick={() => toggleLot(lotCode)}
                  className={cn('w-full grid grid-cols-[auto_1fr_80px_100px_100px_100px_80px_60px] gap-2 px-4 py-3 items-center text-left hover:bg-slate-50 transition-colors', meta.bg)}
                >
                  {expanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  <span className={cn('font-semibold text-sm flex items-center gap-2', meta.color)}>
                    <Icon className="w-4 h-4" /> {meta.label}
                  </span>
                  <span />
                  <span />
                  <span />
                  <span className={cn('text-right font-bold font-mono text-sm', meta.color)}>
                    ${fmt(lot.totalBudget)}
                  </span>
                  <span className="text-right">
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      {lot.progress.toFixed(0)}%
                    </div>
                  </span>
                  <span />
                </button>

                {/* Items */}
                {expanded && lot.items.map(item => (
                  <div
                    key={item.id}
                    className="grid grid-cols-[auto_1fr_80px_100px_100px_100px_80px_60px] gap-2 px-4 py-3 items-center border-t border-slate-50 hover:bg-slate-50/50 transition-colors group"
                  >
                    <span className="text-[10px] font-mono text-slate-300 pl-4">{item.itemCode}</span>
                    <span className="text-sm text-slate-700">{item.name}</span>
                    <span className="text-right text-xs text-slate-400">{item.unit}</span>
                    <span className="text-right text-xs font-mono text-slate-600">{fmt(item.qty)}</span>
                    <span className="text-right text-xs font-mono text-slate-600">${fmt(item.unitRate)}</span>
                    <span className="text-right text-sm font-mono font-semibold text-slate-800">
                      ${fmt(item.totalBudget)}
                    </span>
                    <span className="text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={cn(
                          'text-xs font-bold',
                          (item.progress ?? 0) >= 70 ? 'text-emerald-600' :
                          (item.progress ?? 0) >= 30 ? 'text-amber-600' : 'text-slate-500'
                        )}>
                          {item.progress ?? 0}%
                        </span>
                        <div className="w-12 h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={cn('h-full rounded-full',
                              (item.progress ?? 0) >= 70 ? 'bg-emerald-400' :
                              (item.progress ?? 0) >= 30 ? 'bg-amber-400' : 'bg-brand-400'
                            )}
                            style={{ width: `${item.progress ?? 0}%` }}
                          />
                        </div>
                      </div>
                    </span>
                    <span className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1 hover:text-brand-500 text-slate-400 transition-colors">
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button className="p-1 hover:text-red-500 text-slate-400 transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  </div>
                ))}

                {/* Add item button */}
                {expanded && (
                  <button
                    onClick={() => setShowAddForm(lotCode)}
                    className="w-full py-2 text-xs text-slate-400 hover:text-brand-500 hover:bg-brand-50/30 transition-colors flex items-center gap-1 px-8 border-t border-dashed border-slate-100"
                  >
                    <Plus className="w-3 h-3" /> Добавить статью
                  </button>
                )}
              </div>
            );
          })}

          {/* Grand Total */}
          <div className="grid grid-cols-[auto_1fr_80px_100px_100px_100px_80px_60px] gap-2 px-4 py-3 bg-slate-800 text-white">
            <span />
            <span className="font-bold text-sm">ИТОГО по проекту</span>
            <span />
            <span />
            <span />
            <span className="text-right font-bold font-mono text-base text-amber-300">
              ${fmt(grandTotal)}
            </span>
            <span className="text-right text-sm font-bold text-emerald-300">
              {overallProgress.toFixed(1)}%
            </span>
            <span />
          </div>
        </div>
      )}

      {/* TAB: Помесячный план */}
      {activeTab === 'Помесячный план' && (
        <div className="card overflow-x-auto p-0">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="sticky left-0 bg-slate-50 px-4 py-3 text-left font-semibold text-slate-600 min-w-[280px]">
                  Наименование статьи
                </th>
                <th className="px-3 py-3 text-right font-semibold text-slate-600 min-w-[90px]">Бюджет ($)</th>
                {months.map(m => (
                  <th key={m} className="px-2 py-3 text-center font-semibold text-slate-500 min-w-[60px]">
                    {formatMonth(m)}
                  </th>
                ))}
                <th className="px-3 py-3 text-right font-semibold text-slate-600">Итого %</th>
              </tr>
            </thead>
            <tbody>
              {LOT_ORDER.map(lotCode => {
                const lot = lots.find(l => l.lotCode === lotCode)!;
                const meta = LOT_META[lotCode];
                return (
                  <>
                    {/* Lot subtotal row */}
                    <tr key={`lot-${lotCode}`} className={cn('border-t-2 border-slate-200', meta.bg)}>
                      <td className={cn('sticky left-0 px-4 py-2 font-bold text-sm flex items-center gap-2', meta.color, meta.bg)}>
                        <span className="font-mono">{lotCode}</span> — {meta.label.split('—')[1]?.trim()}
                      </td>
                      <td className={cn('px-3 py-2 text-right font-bold font-mono', meta.color)}>
                        ${fmt(lot.totalBudget)}
                      </td>
                      {months.map(m => {
                        const monthTotal = lot.items.reduce((s, item) => {
                          const mp = item.monthlyPlan.find(p => p.month === m);
                          return s + (mp?.planAmount ?? 0);
                        }, 0);
                        return (
                          <td key={m} className={cn('px-2 py-2 text-center font-mono', meta.color)}>
                            {monthTotal > 0 ? `$${fmt(monthTotal)}` : '—'}
                          </td>
                        );
                      })}
                      <td className={cn('px-3 py-2 text-right font-bold', meta.color)}>100%</td>
                    </tr>
                    {/* Item rows */}
                    {lot.items.map(item => {
                      const totalPct = item.monthlyPlan.reduce((s, mp) => s + mp.planPct, 0);
                      return (
                        <tr key={item.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                          <td className="sticky left-0 bg-white px-4 py-1.5 text-slate-600 pl-8">
                            <span className="font-mono text-slate-300 mr-2 text-[10px]">{item.itemCode}</span>
                            {item.name}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-600">${fmt(item.totalBudget)}</td>
                          {item.monthlyPlan.map(mp => (
                            <td key={mp.month} className="px-1 py-1">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={mp.planPct || ''}
                                onChange={e => handlePlanPctChange(item.id, mp.month, Number(e.target.value))}
                                className={cn(
                                  'w-full text-center text-xs rounded border py-0.5 font-mono transition-colors',
                                  mp.planPct > 0
                                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                                    : 'border-slate-100 bg-transparent text-slate-400'
                                )}
                                placeholder="0"
                              />
                            </td>
                          ))}
                          <td className={cn(
                            'px-3 py-1.5 text-right font-mono font-bold',
                            Math.abs(totalPct - 100) < 0.1 ? 'text-emerald-600' :
                            totalPct > 100 ? 'text-red-500' : 'text-amber-500'
                          )}>
                            {totalPct.toFixed(0)}%
                          </td>
                        </tr>
                      );
                    })}
                  </>
                );
              })}
              {/* Grand totals */}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">ИТОГО</td>
                <td className="px-3 py-3 text-right font-bold font-mono text-amber-300">${fmt(grandTotal)}</td>
                {months.map(m => {
                  const monthTotal = items.reduce((s, item) => {
                    const mp = item.monthlyPlan.find(p => p.month === m);
                    return s + (mp?.planAmount ?? 0);
                  }, 0);
                  return (
                    <td key={m} className="px-2 py-3 text-center text-emerald-300 font-mono text-[11px]">
                      {monthTotal > 0 ? `$${fmt(monthTotal)}` : '—'}
                    </td>
                  );
                })}
                <td className="px-3 py-3 text-right font-bold text-amber-300">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: Факт vs План */}
      {activeTab === 'Факт vs План' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="sticky left-0 bg-slate-50 px-4 py-3 text-left font-semibold text-slate-600 min-w-[280px]">Наименование</th>
                <th className="px-3 py-3 text-right text-slate-600 font-semibold">Бюджет</th>
                <th className="px-3 py-3 text-right text-emerald-600 font-semibold">Факт</th>
                <th className="px-3 py-3 text-right font-semibold text-slate-600">Отклонение</th>
                <th className="px-3 py-3 text-right font-semibold text-slate-600">Прогресс</th>
              </tr>
            </thead>
            <tbody>
              {LOT_ORDER.map(lotCode => {
                const lot = lots.find(l => l.lotCode === lotCode)!;
                const meta = LOT_META[lotCode];
                const variance = lot.totalActual - lot.totalBudget;
                return (
                  <>
                    <tr key={lotCode} className={cn('border-t-2 border-slate-200 font-semibold', meta.bg)}>
                      <td className={cn('sticky left-0 px-4 py-2.5', meta.bg, meta.color)}><span className="font-mono">{lotCode}</span> — {meta.label.split('—')[1]?.trim()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${fmt(lot.totalBudget)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-600">${fmt(lot.totalActual)}</td>
                      <td className={cn('px-3 py-2.5 text-right font-mono', variance > 0 ? 'text-red-500' : 'text-emerald-600')}>
                        {variance !== 0 ? `${variance > 0 ? '+' : ''}$${fmt(variance)}` : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${lot.progress}%` }} />
                          </div>
                          <span className="font-bold">{lot.progress.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                    {lot.items.map(item => {
                      const v = (item.actualSpent ?? 0) - item.totalBudget;
                      return (
                        <tr key={item.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                          <td className="sticky left-0 bg-white px-4 py-1.5 pl-8 text-slate-600">{item.name}</td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-600">${fmt(item.totalBudget)}</td>
                          <td className="px-3 py-1.5 text-right font-mono text-emerald-600">
                            {item.actualSpent ? `$${fmt(item.actualSpent)}` : '—'}
                          </td>
                          <td className={cn('px-3 py-1.5 text-right font-mono', v > 0 ? 'text-red-400' : v < 0 ? 'text-emerald-500' : 'text-slate-300')}>
                            {item.actualSpent ? (v > 0 ? `+$${fmt(v)}` : `$${fmt(v)}`) : '—'}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            <div className="flex items-center gap-2 justify-end">
                              <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-brand-400 rounded-full" style={{ width: `${item.progress ?? 0}%` }} />
                              </div>
                              <span className="text-slate-500 text-[11px]">{item.progress ?? 0}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                );
              })}
              {/* Totals */}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">ИТОГО</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">${fmt(grandTotal)}</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-emerald-300">${fmt(grandActual)}</td>
                <td className={cn('px-3 py-3 text-right font-mono font-bold', grandActual > grandTotal ? 'text-red-400' : 'text-emerald-300')}>
                  ${fmt(grandActual - grandTotal)}
                </td>
                <td className="px-3 py-3 text-right text-emerald-300 font-bold">{overallProgress.toFixed(1)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: S-Кривая */}
      {activeTab === 'S-Кривая' && (
        <div className="card">
          <p className="section-title mb-4">S-кривая освоения бюджета (Cumulative)</p>
          <div className="relative h-72 border border-slate-100 rounded-xl overflow-hidden bg-gradient-to-b from-slate-50/50 to-white p-4">
            {/* Simple SVG S-curve visualization */}
            <svg viewBox="0 0 100 60" className="w-full h-full" preserveAspectRatio="none">
              {/* Grid */}
              {[0, 25, 50, 75, 100].map(y => (
                <line key={y} x1="0" y1={60 - y * 0.6} x2="100" y2={60 - y * 0.6} stroke="#f1f5f9" strokeWidth="0.5" />
              ))}
              {/* Planned S-curve */}
              <path
                d="M 0,60 C 10,58 20,52 30,42 C 40,32 45,22 55,14 C 65,6 80,3 100,2"
                fill="none" stroke="#6366f1" strokeWidth="1.5"
              />
              {/* Actual progress (shorter, slower) */}
              <path
                d="M 0,60 C 8,59 15,56 22,50 C 28,44 33,37 40,32"
                fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="2,1"
              />
              {/* Today marker */}
              <line x1="40" y1="0" x2="40" y2="60" stroke="#f59e0b" strokeWidth="0.7" strokeDasharray="1,0.5" />
              <text x="41" y="4" fontSize="3" fill="#f59e0b">Сегодня</text>
            </svg>
            {/* Legend */}
            <div className="absolute bottom-4 right-4 flex gap-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-6 h-0.5 bg-indigo-500" /> <span className="text-slate-500">План</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-6 h-0.5 bg-emerald-500" style={{ borderTop: '1px dashed' }} />
                <span className="text-slate-500">Факт</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400 text-center mt-2">
            Фактические данные обновляются из ежедневных отчетов
          </p>
        </div>
      )}
    </div>
  );
}
