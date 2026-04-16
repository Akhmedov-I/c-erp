'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, TrendingUp, TrendingDown, DollarSign, CheckSquare,
  BarChart3, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProject } from '@/contexts/ProjectContext';

type PnlTab = 'bdr' | 'bdds';

function fmt(n: number) { return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n); }
function fmtMonth(m: string) {
  const [y, mo] = m.split('-');
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' });
}

export default function PnLPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { project, budgetItems, getMonthRange, updateRevenuePlan, updateCashInflowPlan } = useProject();
  const [tab, setTab] = useState<PnlTab>('bdr');

  const months = getMonthRange();
  const leaves = useMemo(() => budgetItems.filter(i => i.level === 2), [budgetItems]);

  function getMonthCost(month: string): number {
    return leaves.reduce((s, item) => s + ((item.monthlyPct[month] ?? 0) / 100) * item.totalBudget, 0);
  }

  function getGroupCost(lotCode: string, month: string): number {
    return leaves.filter(i => i.lotCode === lotCode)
      .reduce((s, item) => s + ((item.monthlyPct[month] ?? 0) / 100) * item.totalBudget, 0);
  }

  const totalBudget = leaves.reduce((s, i) => s + i.totalBudget, 0);

  // Revenue per month from project.revenuePlan (editable)
  const revenuePlan = project?.revenuePlan ?? {};

  // Cash inflow — user-set (can differ from revenue: upfront payments, retention, etc.)
  const cashInflowPlan = project?.cashInflowPlan ?? {};

  // For BDR: montly totals
  const bdrMonths = months.map(m => ({
    month: m,
    revenue: revenuePlan[m] ?? 0,
    cost: getMonthCost(m),
    grossMargin: (revenuePlan[m] ?? 0) - getMonthCost(m),
  }));
  const totalRevenue = Object.values(revenuePlan).reduce((s, v) => s + v, 0);
  const totalGM = totalRevenue - totalBudget;
  const gmPct = totalRevenue > 0 ? (totalGM / totalRevenue) * 100 : 0;

  // Cumulative cash flow for BDDS
  let cumCash = 0;
  const bddsMonths = months.map(m => {
    const inflow = cashInflowPlan[m] ?? revenuePlan[m] ?? 0;
    const outflow = getMonthCost(m);
    const net = inflow - outflow;
    cumCash += net;
    return { month: m, inflow, outflow, net, cumulative: cumCash };
  });

  const LOT_LABELS: Record<string, string> = {
    PD: 'Проектная документация', TMC: 'Материалы и оборудование',
    USL: 'Услуги и аренда', SMR: 'Строительно-монтажные работы', ADM: 'Административные расходы',
  };
  const lots = ['PD', 'TMC', 'USL', 'SMR', 'ADM'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-500" /> Финансовый план (БДР / БДДС)
          </h1>
          <p className="text-slate-400 text-sm mt-1">{project?.name}</p>
        </div>
        <button className="btn-primary"><CheckSquare className="w-4 h-4" /> Утвердить план</button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Выручка (план)', value: `$${fmt(totalRevenue)}`, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', sub: `${months.length} мес.` },
          { label: 'Себестоимость', value: `$${fmt(totalBudget)}`, icon: TrendingDown, color: 'text-red-500', bg: 'bg-red-50', sub: 'Из бюджета расходов' },
          { label: 'Валовая маржа', value: `$${fmt(totalGM)}`, icon: DollarSign, color: totalGM >= 0 ? 'text-emerald-600' : 'text-red-500', bg: 'bg-slate-50', sub: `${gmPct.toFixed(1)}% от выручки` },
          {
            label: 'Контракт', value: `$${fmt(project?.contractValue ?? 0)}`,
            icon: BarChart3, color: 'text-brand-600', bg: 'bg-brand-50',
            sub: project?.currency ?? 'USD'
          },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('kpi-card border', k.bg)}>
              <div className="flex justify-between items-start">
                <p className={cn('kpi-value', k.color)}>{k.value}</p>
                <Icon className={cn('w-5 h-5 mt-1', k.color, 'opacity-40')} />
              </div>
              <p className="kpi-label">{k.label}</p>
              <p className="text-[10px] text-slate-400">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100">
        {[
          { id: 'bdr' as PnlTab, label: 'БДР — Бюджет доходов и расходов', icon: TrendingUp },
          { id: 'bdds' as PnlTab, label: 'БДДС — Бюджет движения денежных средств', icon: DollarSign },
        ].map(t => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn('flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
                tab === t.id ? 'border-emerald-500 text-emerald-600 bg-emerald-50/40' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}>
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ═══ БДР ══════════════════════════════════════════════════════════════ */}
      {tab === 'bdr' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left font-semibold min-w-[220px]">Показатель</th>
                {months.map(m => (
                  <th key={m} className="px-2 py-3 text-right font-semibold text-slate-300 min-w-[72px]">{fmtMonth(m)}</th>
                ))}
                <th className="px-3 py-3 text-right font-semibold min-w-[90px]">ИТОГО</th>
              </tr>
            </thead>
            <tbody>
              {/* Revenue row */}
              <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                <td className="sticky left-0 bg-emerald-50 px-4 py-3 font-bold text-emerald-700 flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4" /> Выручка (доходы)
                </td>
                {months.map(m => (
                  <td key={m} className="px-1 py-2">
                    <input
                      type="number"
                      value={revenuePlan[m] ?? ''}
                      onChange={e => updateRevenuePlan(m, Number(e.target.value))}
                      className="w-full text-right text-xs rounded border border-emerald-200 bg-white py-1 px-1 font-mono focus:border-emerald-400 focus:outline-none focus:ring-0"
                      placeholder="0"
                    />
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-bold font-mono text-emerald-700">${fmt(totalRevenue)}</td>
              </tr>

              {/* Cost rows by LOT */}
              <tr className="bg-red-50/60 border-t-2 border-red-100">
                <td className="sticky left-0 bg-red-50 px-4 py-2 font-bold text-red-600 flex items-center gap-2" colSpan={1}>
                  <ArrowDownRight className="w-4 h-4" /> Расходы (из бюджета)
                </td>
                {months.map(m => (
                  <td key={m} className="px-2 py-2 text-right font-mono font-semibold text-red-600">
                    {getMonthCost(m) > 0 ? `$${fmt(getMonthCost(m))}` : '—'}
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-bold font-mono text-red-600">${fmt(totalBudget)}</td>
              </tr>
              {lots.map(lt => {
                const rows = leaves.filter(i => i.lotCode === lt);
                if (rows.length === 0) return null;
                const ltTotal = rows.reduce((s, i) => s + i.totalBudget, 0);
                return (
                  <tr key={lt} className="border-t border-slate-50 hover:bg-slate-50/30">
                    <td className="sticky left-0 bg-white px-4 py-1.5 pl-8 text-slate-500">
                      <span className="font-mono text-slate-300 mr-2 text-[10px]">{lt}</span>
                      {LOT_LABELS[lt]}
                    </td>
                    {months.map(m => {
                      const v = getGroupCost(lt, m);
                      return (
                        <td key={m} className="px-2 py-1.5 text-right font-mono text-slate-500">
                          {v > 0 ? `$${fmt(v)}` : '—'}
                        </td>
                      );
                    })}
                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">${fmt(ltTotal)}</td>
                  </tr>
                );
              })}

              {/* Gross Margin */}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">Валовая маржа (P&L)</td>
                {bdrMonths.map(({ month, grossMargin }) => (
                  <td key={month} className={cn('px-2 py-3 text-right font-bold font-mono',
                    grossMargin >= 0 ? 'text-emerald-300' : 'text-red-400'
                  )}>
                    {grossMargin !== 0 ? `${grossMargin >= 0 ? '+' : ''}$${fmt(grossMargin)}` : '—'}
                  </td>
                ))}
                <td className={cn('px-3 py-3 text-right font-bold font-mono text-lg',
                  totalGM >= 0 ? 'text-emerald-300' : 'text-red-400'
                )}>
                  {totalGM >= 0 ? '+' : ''}${fmt(totalGM)}
                </td>
              </tr>

              {/* Margin % */}
              <tr className="bg-slate-700 text-slate-300">
                <td className="sticky left-0 bg-slate-700 px-4 py-2 text-sm">Маржинальность %</td>
                {bdrMonths.map(({ month, revenue, grossMargin }) => (
                  <td key={month} className={cn('px-2 py-2 text-right font-mono text-xs',
                    grossMargin >= 0 ? 'text-emerald-400' : 'text-red-400'
                  )}>
                    {revenue > 0 ? `${((grossMargin / revenue) * 100).toFixed(1)}%` : '—'}
                  </td>
                ))}
                <td className={cn('px-3 py-2 text-right font-mono font-bold', gmPct >= 0 ? 'text-emerald-300' : 'text-red-400')}>
                  {gmPct.toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ═══ БДДС ══════════════════════════════════════════════════════════════ */}
      {tab === 'bdds' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left font-semibold min-w-[220px]">Показатель</th>
                {months.map(m => (
                  <th key={m} className="px-2 py-3 text-right font-semibold text-slate-300 min-w-[72px]">{fmtMonth(m)}</th>
                ))}
                <th className="px-3 py-3 text-right font-semibold min-w-[90px]">ИТОГО</th>
              </tr>
            </thead>
            <tbody>
              {/* Cash Inflows */}
              <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                <td className="sticky left-0 bg-emerald-50 px-4 py-3 font-bold text-emerald-700 flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4" /> Поступления (Cash In)
                </td>
                {months.map(m => (
                  <td key={m} className="px-1 py-2">
                    <input type="number"
                      value={cashInflowPlan[m] ?? revenuePlan[m] ?? ''}
                      onChange={e => updateCashInflowPlan(m, Number(e.target.value))}
                      className="w-full text-right text-xs rounded border border-emerald-200 bg-white py-1 px-1 font-mono focus:border-emerald-400 focus:outline-none"
                      placeholder="0" />
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-bold font-mono text-emerald-700">
                  ${fmt(Object.values(cashInflowPlan).reduce((s, v) => s + v, 0) || totalRevenue)}
                </td>
              </tr>

              {/* Cash Outflows */}
              <tr className="bg-red-50/60 border-t border-red-100">
                <td className="sticky left-0 bg-red-50 px-4 py-2 font-bold text-red-600 flex items-center gap-2">
                  <ArrowDownRight className="w-4 h-4" /> Выплаты (Cash Out)
                </td>
                {bddsMonths.map(({ month, outflow }) => (
                  <td key={month} className="px-2 py-2 text-right font-mono text-red-600">
                    {outflow > 0 ? `$${fmt(outflow)}` : '—'}
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-bold font-mono text-red-600">${fmt(totalBudget)}</td>
              </tr>

              {/* Net Cash Flow */}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">Чистый ДП (Net Cash)</td>
                {bddsMonths.map(({ month, net }) => (
                  <td key={month} className={cn('px-2 py-3 text-right font-bold font-mono',
                    net >= 0 ? 'text-emerald-300' : 'text-red-400'
                  )}>
                    {net !== 0 ? `${net >= 0 ? '+' : ''}$${fmt(net)}` : '—'}
                  </td>
                ))}
                <td className={cn('px-3 py-3 text-right font-bold font-mono text-lg',
                  (totalRevenue - totalBudget) >= 0 ? 'text-emerald-300' : 'text-red-400'
                )}>
                  {(totalRevenue - totalBudget) >= 0 ? '+' : ''}${fmt(totalRevenue - totalBudget)}
                </td>
              </tr>

              {/* Cumulative */}
              <tr className="bg-slate-700 text-white border-t">
                <td className="sticky left-0 bg-slate-700 px-4 py-2 text-sm">Накопленный ДП</td>
                {bddsMonths.map(({ month, cumulative }) => (
                  <td key={month} className={cn('px-2 py-2 text-right font-mono text-xs',
                    cumulative >= 0 ? 'text-emerald-400' : 'text-red-400'
                  )}>
                    {`${cumulative >= 0 ? '+' : ''}$${fmt(cumulative)}`}
                  </td>
                ))}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
