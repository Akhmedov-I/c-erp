'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, BarChart2, CheckCircle2, AlertTriangle, Telescope, Shield,
  Activity, TrendingUp, Save, Send, Plus, Trash2, ChevronDown,
  CheckSquare, Clock, Target, Zap, Eye, ChevronsUpDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProject, WeeklyReport } from '@/contexts/ProjectContext';

type Tab = 'progress' | 'achievements' | 'issues' | 'lookahead' | 'risks' | 'evm' | 'scurve';

const TABS: { id: Tab; label: string; icon: any; color: string }[] = [
  { id: 'progress',       label: 'Прогресс',          icon: Activity,     color: 'text-brand-600'   },
  { id: 'achievements',   label: 'Достижения',         icon: CheckCircle2, color: 'text-emerald-600' },
  { id: 'issues',         label: 'Проблемы',           icon: AlertTriangle,color: 'text-red-500'     },
  { id: 'lookahead',      label: 'Lookahead',          icon: Telescope,    color: 'text-violet-600'  },
  { id: 'risks',          label: 'Риски',              icon: Shield,       color: 'text-amber-600'   },
  { id: 'evm',            label: 'EVM',                icon: TrendingUp,   color: 'text-blue-600'    },
  { id: 'scurve',         label: 'S-кривая',           icon: BarChart2,    color: 'text-cyan-600'    },
];

const IMPACT_MAP = { low: 1, medium: 2, high: 3, critical: 4 };
const PROB_MAP   = { low: 1, medium: 2, high: 3 };
const RISK_COLOR = (score: number) =>
  score >= 9 ? 'text-red-600 bg-red-50 border-red-200' :
  score >= 6 ? 'text-amber-600 bg-amber-50 border-amber-200' :
  score >= 3 ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-slate-500 bg-slate-50 border-slate-100';

function fmt(n: number) { return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n); }

function SCurveChart({ months, planned, actual }: { months: string[]; planned: number[]; actual: number[] }) {
  const max = Math.max(...planned, 1);
  const w = 700;
  const h = 200;
  const pad = { t: 16, b: 30, l: 50, r: 16 };
  const gw = w - pad.l - pad.r;
  const gh = h - pad.t - pad.b;
  const N = months.length;
  const xs = months.map((_, i) => pad.l + (i / Math.max(N - 1, 1)) * gw);
  const py = planned.map(v => pad.t + gh - (v / max) * gh);
  const ay = actual.map(v => pad.t + gh - (v / max) * gh);
  const toPath = (xs: number[], ys: number[]) =>
    xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-2xl" style={{ fontFamily: 'inherit' }}>
      {/* Grid */}
      {[0, 25, 50, 75, 100].map(v => {
        const y = pad.t + gh - (v / 100) * gh;
        return (
          <g key={v}>
            <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="#e2e8f0" strokeWidth="0.5" />
            <text x={pad.l - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">{v}%</text>
          </g>
        );
      })}
      {/* X labels */}
      {months.filter((_, i) => i % 3 === 0).map((m, idx) => {
        const i = months.indexOf(m);
        const label = new Date(m + '-01').toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' });
        return <text key={m} x={xs[i]} y={h - 6} textAnchor="middle" fontSize="8" fill="#94a3b8">{label}</text>;
      })}
      {/* Planned curve */}
      <path d={toPath(xs, py)} fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="4 2" />
      {/* Actual curve */}
      <path d={toPath(xs.slice(0, ay.length), ay.slice(0, ay.length))} fill="none" stroke="#10b981" strokeWidth="2.5" />
      {/* Today marker */}
      {actual.length < months.length && actual.length > 0 && (
        <line x1={xs[actual.length - 1]} y1={pad.t} x2={xs[actual.length - 1]} y2={h - pad.b} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 2" />
      )}
      {/* Legend */}
      <g transform={`translate(${pad.l}, ${pad.t})`}>
        <line x1="0" y1="0" x2="20" y2="0" stroke="#3b82f6" strokeWidth="2" strokeDasharray="4 2" />
        <text x="24" y="4" fontSize="9" fill="#64748b">Plan</text>
        <line x1="60" y1="0" x2="80" y2="0" stroke="#10b981" strokeWidth="2.5" />
        <text x="84" y="4" fontSize="9" fill="#64748b">Actual</text>
      </g>
    </svg>
  );
}

function RiskMatrix({ risks }: { risks: WeeklyReport['risks'] }) {
  const cells: Record<string, number> = {};
  risks.forEach(r => {
    const k = `${PROB_MAP[r.probability]}-${IMPACT_MAP[r.impact]}`;
    cells[k] = (cells[k] ?? 0) + 1;
  });
  const probs = ['high', 'medium', 'low'];
  const impacts = ['low', 'medium', 'high', 'critical'];
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-[11px]">
        <thead>
          <tr>
            <th className="p-2 text-slate-400 text-[10px] font-medium">Вероятность \ Влияние</th>
            {impacts.map(i => <th key={i} className="p-2 text-slate-500 text-center capitalize w-20">{i}</th>)}
          </tr>
        </thead>
        <tbody>
          {probs.map((prob, pi) => (
            <tr key={prob}>
              <td className="p-2 text-slate-500 capitalize text-right pr-3">{prob}</td>
              {impacts.map((imp, ii) => {
                const score = PROB_MAP[prob as keyof typeof PROB_MAP] * IMPACT_MAP[imp as keyof typeof IMPACT_MAP];
                const count = cells[`${PROB_MAP[prob as keyof typeof PROB_MAP]}-${IMPACT_MAP[imp as keyof typeof IMPACT_MAP]}`] ?? 0;
                const bg = score >= 9 ? 'bg-red-100 border-red-200' : score >= 6 ? 'bg-amber-100 border-amber-200' : score >= 3 ? 'bg-blue-50 border-blue-100' : 'bg-slate-50 border-slate-100';
                return (
                  <td key={imp} className={cn('border p-2 text-center w-20 h-12 align-middle', bg)}>
                    {count > 0 && <span className="font-bold text-slate-700">{count}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function WeeklyReportPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { project, budgetItems, dailyReports, weeklyReports, addWeeklyReport, updateWeeklyReport, submitWeeklyReport } = useProject();

  const [activeTab, setActiveTab] = useState<Tab>('progress');
  const [activeWeekId, setActiveWeekId] = useState<string>(() => weeklyReports[0]?.id ?? 'new');

  const report = weeklyReports.find(r => r.id === activeWeekId);
  const isSubmitted = report?.status === 'submitted';

  // Compute EVM metrics
  const totalBudget = useMemo(() => budgetItems.filter(i => i.level === 2).reduce((s, i) => s + i.totalBudget, 0), [budgetItems]);
  const leaves = useMemo(() => budgetItems.filter(i => i.level === 2), [budgetItems]);

  // BCWS (Planned Value) — from monthly percentages up to today
  const today = new Date();
  const todayMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const PV = useMemo(() => {
    return leaves.reduce((s, item) => {
      const plannedToDate = Object.entries(item.monthlyPct)
        .filter(([m]) => m <= todayMonth)
        .reduce((sum, [, pct]) => sum + pct, 0);
      return s + (plannedToDate / 100) * item.totalBudget;
    }, 0);
  }, [leaves, todayMonth]);

  const EV = useMemo(() => {
    return leaves.reduce((s, item) => s + (item.actualPct / 100) * item.totalBudget, 0);
  }, [leaves]);

  const AC = EV * 1.08; // assumed actual cost slightly above EV for demo
  const BAC = totalBudget;
  const CPI = EV > 0 ? EV / AC : 1;
  const SPI = PV > 0 ? EV / PV : 1;
  const EAC = BAC / CPI;
  const ETC = EAC - AC;
  const VAC = BAC - EAC;
  const CVP = EV > 0 ? ((EV - AC) / EV) * 100 : 0;
  const SVP = PV > 0 ? ((EV - PV) / PV) * 100 : 0;
  const pctComplete = totalBudget > 0 ? (EV / totalBudget) * 100 : 0;

  // S-curve data — cumulative budget plan per month
  const { months, cumulativePlanned, cumulativeActual } = useMemo(() => {
    const allMonths = new Set<string>();
    leaves.forEach(item => {
      Object.keys(item.monthlyPct).forEach(m => allMonths.add(m));
    });
    const months = [...allMonths].sort();
    let cumPlan = 0;
    let cumActual = 0;
    const cumulativePlanned: number[] = [];
    const cumulativeActual: number[] = [];
    const actualMonths = months.filter(m => m <= todayMonth);
    months.forEach(m => {
      const monthAmount = leaves.reduce((s, item) => s + ((item.monthlyPct[m] ?? 0) / 100) * item.totalBudget, 0);
      cumPlan += monthAmount;
      cumulativePlanned.push(parseFloat(((cumPlan / BAC) * 100).toFixed(2)));
      if (m <= todayMonth) {
        const actualPlanToMonth = leaves.reduce((s, item) => {
          const pctUntil = Object.entries(item.monthlyPct)
            .filter(([mm]) => mm <= m)
            .reduce((sum, [, p]) => sum + p, 0);
          return s + (pctUntil / 100) * item.totalBudget;
        }, 0);
        cumActual = parseFloat(((Math.min(EV, actualPlanToMonth) / BAC) * 100).toFixed(2));
        cumulativeActual.push(cumActual);
      }
    });
    return { months, cumulativePlanned, cumulativeActual };
  }, [leaves, BAC, EV, todayMonth]);

  // Local editable fields for draft report
  const [achievements, setAchievements] = useState(report?.achievements ?? '');
  const [issues, setIssues] = useState(report?.issues ?? '');
  const [lookahead, setLookahead] = useState(report?.lookahead ?? '');
  const [risks, setRisks] = useState(report?.risks ?? []);

  function syncField(field: string, value: any) {
    if (report) updateWeeklyReport(report.id, { [field]: value });
  }

  function handleAddRisk() {
    const newRisk = {
      id: Math.random().toString(36).slice(2, 9),
      description: '', category: 'schedule',
      impact: 'medium' as const, probability: 'medium' as const,
      riskScore: 4, status: 'open' as const, mitigationPlan: '',
      responsibleParty: '', dueDate: '',
    };
    setRisks(prev => [...prev, newRisk]);
    if (report) updateWeeklyReport(report.id, { risks: [...(report.risks ?? []), newRisk] });
  }

  function handleUpdateRisk(id: string, field: string, value: any) {
    setRisks(prev => prev.map(r => {
      if (r.id !== id) return r;
      const updated = { ...r, [field]: value };
      updated.riskScore = IMPACT_MAP[updated.impact] * PROB_MAP[updated.probability];
      return updated;
    }));
    if (report) {
      const updated = report.risks.map(r => {
        if (r.id !== id) return r;
        const upd = { ...r, [field]: value };
        upd.riskScore = IMPACT_MAP[upd.impact] * PROB_MAP[upd.probability];
        return upd;
      });
      updateWeeklyReport(report.id, { risks: updated });
    }
  }

  function handleSubmit() {
    if (report) {
      updateWeeklyReport(report.id, { achievements, issues, lookahead, risks });
      submitWeeklyReport(report.id);
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-brand-400" /> Еженедельный отчет
          </h1>
          <p className="text-slate-400 text-sm mt-1">{project?.name}</p>
        </div>
        <div className="flex flex-col gap-2 items-end">
          {/* Week navigation */}
          <div className="flex gap-1">
            {weeklyReports.map(r => (
              <button key={r.id}
                onClick={() => setActiveWeekId(r.id)}
                className={cn('px-2 py-1 text-[11px] rounded border transition-colors',
                  activeWeekId === r.id
                    ? 'bg-brand-100 border-brand-300 text-brand-700 font-bold'
                    : r.status === 'submitted'
                    ? 'border-emerald-100 text-emerald-500 bg-emerald-50'
                    : 'border-slate-100 text-slate-400 hover:border-slate-200'
                )}>
                W{String(r.weekNumber).padStart(2, '0')}
              </button>
            ))}
          </div>
          {report && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{report.weekLabel}</span>
              <span className={cn('badge', isSubmitted ? 'badge-green' : 'badge-amber')}>
                {isSubmitted ? 'Утверждён' : 'Черновик'}
              </span>
              {!isSubmitted && (
                <button onClick={handleSubmit} className="btn-primary text-sm"><Send className="w-4 h-4" /> Утвердить</button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Submitted banner */}
      {isSubmitted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-3 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-700">Отчет утвержден и заблокирован</p>
            <p className="text-xs text-emerald-500">Изменения не допускаются. Утверждено: {report?.submittedAt ? new Date(report.submittedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—'}</p>
          </div>
        </div>
      )}

      {/* KPIs row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'График (SPI)', value: SPI.toFixed(2), sub: SPI >= 1 ? 'Опережение' : 'Отставание', color: SPI >= 1 ? 'text-emerald-600' : 'text-red-500', bg: SPI >= 1 ? 'bg-emerald-50' : 'bg-red-50' },
          { label: 'Стоимость (CPI)', value: CPI.toFixed(2), sub: CPI >= 1 ? 'В бюджете' : 'Перерасход', color: CPI >= 1 ? 'text-emerald-600' : 'text-red-500', bg: CPI >= 1 ? 'bg-emerald-50' : 'bg-red-50' },
          { label: '% выполнения', value: `${pctComplete.toFixed(1)}%`, sub: `EV: $${fmt(EV)}`, color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Прогноз EAC', value: `$${fmt(EAC)}`, sub: `VAC: ${VAC >= 0 ? '+' : ''}$${fmt(VAC)}`, color: VAC >= 0 ? 'text-emerald-600' : 'text-red-500', bg: VAC >= 0 ? 'bg-emerald-50' : 'bg-red-50' },
        ].map(k => (
          <div key={k.label} className={cn('kpi-card border', k.bg)}>
            <p className={cn('kpi-value', k.color)}>{k.value}</p>
            <p className="kpi-label">{k.label}</p>
            <p className="text-[10px] text-slate-400">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100 overflow-x-auto pb-px">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px whitespace-nowrap',
                activeTab === tab.id ? 'border-brand-500 text-brand-600 bg-brand-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}>
              <Icon className={cn('w-3.5 h-3.5', activeTab === tab.id ? tab.color : 'text-slate-300')} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ═══ TAB: Прогресс ════════════════════════════════════════════════════ */}
      {activeTab === 'progress' && (
        <div className="card p-0 overflow-x-auto">
          <table className="table-base min-w-full">
            <thead>
              <tr>
                <th className="min-w-[240px]">Статья бюджета</th>
                <th className="text-right w-24">Бюджет</th>
                <th className="text-right w-20">Ед.изм.</th>
                <th className="text-right w-20">Всего, кол.</th>
                <th className="text-center w-36">План %</th>
                <th className="text-center w-36">Факт %</th>
                <th className="text-center w-20">Откл.</th>
              </tr>
            </thead>
            <tbody>
              {['PD', 'TMC', 'USL', 'SMR', 'ADM'].map(lotCode => {
                const lotItems = leaves.filter(i => i.lotCode === lotCode);
                if (lotItems.length === 0) return null;
                const lotTotal = lotItems.reduce((s, i) => s + i.totalBudget, 0);
                const lotEV = lotItems.reduce((s, i) => s + i.totalBudget * (i.actualPct / 100), 0);
                const lotPV = lotItems.reduce((s, item) => {
                  const pct = Object.entries(item.monthlyPct)
                    .filter(([m]) => m <= todayMonth)
                    .reduce((sum, [, p]) => sum + p, 0);
                  return s + (pct / 100) * item.totalBudget;
                }, 0);

                return (
                  <>
                    <tr key={`lot-${lotCode}`} className="bg-slate-50 border-t-2 border-slate-200">
                      <td colSpan={2} className="font-bold text-slate-600 text-sm px-4 py-2">{lotCode}</td>
                      <td colSpan={2} />
                      <td className="text-center px-3 py-2 text-xs font-bold text-blue-600">
                        {lotTotal > 0 ? ((lotPV / lotTotal) * 100).toFixed(0) : 0}%
                      </td>
                      <td className="text-center px-3 py-2 text-xs font-bold text-emerald-600">
                        {lotTotal > 0 ? ((lotEV / lotTotal) * 100).toFixed(0) : 0}%
                      </td>
                      <td />
                    </tr>
                    {lotItems.map(item => {
                      const planPct = Object.entries(item.monthlyPct)
                        .filter(([m]) => m <= todayMonth)
                        .reduce((s, [, p]) => s + p, 0);
                      const deviation = item.actualPct - planPct;
                      const fromDailies = dailyReports
                        .filter(r => r.status === 'submitted')
                        .flatMap(r => r.workEntries.filter(w => w.budgetItemId === item.id))
                        .reduce((s, w) => s + w.actualQty, 0);

                      return (
                        <tr key={item.id} className="border-t border-slate-50 hover:bg-slate-50/40">
                          <td className="px-4 py-2 pl-8 text-slate-600">
                            <span className="font-mono text-[10px] text-slate-300 mr-2">{item.itemCode}</span>
                            {item.name}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-xs text-slate-500">${fmt(item.totalBudget)}</td>
                          <td className="text-right px-3 py-2 text-xs text-slate-400">{item.unit}</td>
                          <td className="text-right px-3 py-2 text-xs font-mono text-slate-600">
                            {fromDailies > 0 ? <span className="text-emerald-600 font-semibold">{fmt(fromDailies)}</span> : fmt(item.qty)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-blue-100 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-400 rounded-full" style={{ width: `${planPct}%` }} />
                              </div>
                              <span className="text-xs font-mono text-blue-600 w-10 text-right">{planPct.toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${item.actualPct}%` }} />
                              </div>
                              <span className="text-xs font-mono text-emerald-600 w-10 text-right">{item.actualPct}%</span>
                            </div>
                          </td>
                          <td className="text-center px-3 py-2">
                            <span className={cn('text-xs font-bold font-mono',
                              deviation >= 0 ? 'text-emerald-600' : 'text-red-500'
                            )}>
                              {deviation >= 0 ? '+' : ''}{deviation.toFixed(0)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                );
              })}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="px-4 py-3 font-bold">ИТОГО</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">${fmt(totalBudget)}</td>
                <td colSpan={2} />
                <td className="text-center text-blue-300 font-bold">
                  {totalBudget > 0 ? `${((PV / totalBudget) * 100).toFixed(0)}%` : '—'}
                </td>
                <td className="text-center text-emerald-300 font-bold">
                  {totalBudget > 0 ? `${((EV / totalBudget) * 100).toFixed(0)}%` : '—'}
                </td>
                <td className="text-center">
                  <span className={cn('font-bold font-mono text-sm',
                    EV >= PV ? 'text-emerald-300' : 'text-red-400'
                  )}>
                    {EV >= PV ? '+' : ''}{totalBudget > 0 ? (((EV - PV) / totalBudget) * 100).toFixed(0) : 0}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ═══ TAB: Достижения ════════════════════════════════════════════════ */}
      {activeTab === 'achievements' && (
        <div className="card space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <div>
              <h3 className="font-semibold text-slate-800">Ключевые достижения за неделю</h3>
              <p className="text-xs text-slate-400">Опишите выполненные работы и значимые результаты периода</p>
            </div>
          </div>
          <textarea
            value={report ? report.achievements : achievements}
            onChange={e => {
              setAchievements(e.target.value);
              if (report && !isSubmitted) syncField('achievements', e.target.value);
            }}
            readOnly={isSubmitted}
            rows={8}
            placeholder={[
              '• Завершены сварочные работы на стыках 124–136 (км 12.4–14.1)',
              '• Получен и принят на базу комплект запорной арматуры DN400',
              '• Устранена задержка по земляным работам — выход на проектный темп 950 м³/день',
              '• Проведено итоговое совещание с субподрядчиком по вопросам качества сварки',
            ].join('\n')}
            className={cn('input-field resize-none text-sm leading-relaxed', isSubmitted && 'bg-slate-50 cursor-default')}
          />
          {dailyReports.filter(r => r.status === 'submitted').length > 0 && (
            <div className="border rounded-xl p-4 bg-emerald-50/50">
              <p className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1">
                <Activity className="w-3 h-3" /> Данные из утверждённых дневных отчётов
              </p>
              {dailyReports.filter(r => r.status === 'submitted').flatMap(r => r.workEntries).map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-slate-600 py-1 border-b border-emerald-100 last:border-0">
                  <span className="font-mono text-[10px] text-slate-300">{w.itemCode}</span>
                  <span>{w.description}</span>
                  <span className="ml-auto font-semibold text-emerald-600">{w.actualQty}/{w.plannedQty} {w.unit}</span>
                  <span className={cn('font-bold', w.actualQty >= w.plannedQty ? 'text-emerald-600' : 'text-amber-500')}>
                    {w.plannedQty > 0 ? `${Math.round((w.actualQty / w.plannedQty) * 100)}%` : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB: Проблемы ══════════════════════════════════════════════════ */}
      {activeTab === 'issues' && (
        <div className="card space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <div>
              <h3 className="font-semibold text-slate-800">Проблемы и отклонения</h3>
              <p className="text-xs text-slate-400">Опишите все проблемы, отклонения, задержки и их причины</p>
            </div>
          </div>
          <textarea
            value={report ? report.issues : issues}
            onChange={e => {
              setIssues(e.target.value);
              if (report && !isSubmitted) syncField('issues', e.target.value);
            }}
            readOnly={isSubmitted}
            rows={8}
            placeholder={[
              '• Отставание по сварочным работам ~5% — нехватка сварщиков 6-го разряда (2 специалиста на больничном)',
              '• Запорная арматура (16 шт.) задержана на таможне 4 дня — риск смещения укладки',
              '• Высокая загримированность грунта на км 15–16 — снижение темпа земляных работ',
            ].join('\n')}
            className={cn('input-field resize-none text-sm leading-relaxed', isSubmitted && 'bg-slate-50 cursor-default')}
          />
        </div>
      )}

      {/* ═══ TAB: Lookahead ═════════════════════════════════════════════════ */}
      {activeTab === 'lookahead' && (
        <div className="card space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Telescope className="w-5 h-5 text-violet-500" />
            <div>
              <h3 className="font-semibold text-slate-800">Планы на следующий период (Lookahead)</h3>
              <p className="text-xs text-slate-400">Укажите приоритетные работы и мероприятия на следующие 1–2 недели</p>
            </div>
          </div>
          <textarea
            value={report ? report.lookahead : lookahead}
            onChange={e => {
              setLookahead(e.target.value);
              if (report && !isSubmitted) syncField('lookahead', e.target.value);
            }}
            readOnly={isSubmitted}
            rows={8}
            placeholder={[
              '• Мобилизация 3 дополнительных сварщиков до 10.04.2026',
              '• Усиление темпа земляных работ до 1 000 м³/день начиная с 08.04',
              '• Получение и монтаж первой партии запорной арматуры (32 шт.) — 12.04',
              '• Совещание с таможенным брокером по ускорению оформления — 07.04',
              '• Балластировка участка км 2.0–4.5 — 09.04–18.04',
            ].join('\n')}
            className={cn('input-field resize-none text-sm leading-relaxed', isSubmitted && 'bg-slate-50 cursor-default')}
          />
        </div>
      )}

      {/* ═══ TAB: Риски ════════════════════════════════════════════════════ */}
      {activeTab === 'risks' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card">
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <ChevronsUpDown className="w-4 h-4 text-slate-400" /> Матрица рисков
              </h4>
              <RiskMatrix risks={risks} />
            </div>
            <div className="card space-y-2">
              <h4 className="text-sm font-semibold text-slate-700 mb-2">Сводка</h4>
              {[
                { label: 'Открытые риски', value: risks.filter(r => r.status === 'open').length, color: 'text-red-500' },
                { label: 'Смягчены', value: risks.filter(r => r.status === 'mitigated').length, color: 'text-amber-500' },
                { label: 'Закрыты', value: risks.filter(r => r.status === 'closed').length, color: 'text-emerald-600' },
                { label: 'Критические (≥9)', value: risks.filter(r => r.riskScore >= 9).length, color: 'text-red-600' },
              ].map(k => (
                <div key={k.label} className="flex justify-between items-center py-1.5 border-b last:border-0 border-slate-50">
                  <span className="text-sm text-slate-500">{k.label}</span>
                  <span className={cn('font-bold text-base', k.color)}>{k.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Risk table */}
          <div className="card p-0 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50">
              <h4 className="text-sm font-semibold text-slate-700">Реестр рисков</h4>
              {!isSubmitted && (
                <button onClick={handleAddRisk} className="btn-ghost text-xs"><Plus className="w-3 h-3" /> Добавить риск</button>
              )}
            </div>
            <table className="table-base min-w-full">
              <thead>
                <tr>
                  <th className="min-w-[200px]">Описание риска</th>
                  <th className="w-28">Влияние</th>
                  <th className="w-28">Вероятность</th>
                  <th className="w-16 text-center">Балл</th>
                  <th className="w-28">Статус</th>
                  <th className="min-w-[160px]">Меры</th>
                  <th className="w-28">Ответственный</th>
                  <th className="w-24">Срок</th>
                  {!isSubmitted && <th className="w-8" />}
                </tr>
              </thead>
              <tbody>
                {risks.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/40">
                    <td>
                      {isSubmitted ? r.description : (
                        <textarea value={r.description} rows={2}
                          onChange={e => handleUpdateRisk(r.id, 'description', e.target.value)}
                          className="input-field text-xs py-1 w-full resize-none" />
                      )}
                    </td>
                    <td>
                      {isSubmitted ? r.impact : (
                        <select value={r.impact} onChange={e => handleUpdateRisk(r.id, 'impact', e.target.value)} className="input-field text-xs py-1">
                          {(['low', 'medium', 'high', 'critical'] as const).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      )}
                    </td>
                    <td>
                      {isSubmitted ? r.probability : (
                        <select value={r.probability} onChange={e => handleUpdateRisk(r.id, 'probability', e.target.value)} className="input-field text-xs py-1">
                          {(['low', 'medium', 'high'] as const).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="text-center">
                      <span className={cn('inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm border', RISK_COLOR(r.riskScore))}>
                        {r.riskScore}
                      </span>
                    </td>
                    <td>
                      {isSubmitted ? (
                        <span className={cn('badge text-[10px]', r.status === 'open' ? 'badge-red' : r.status === 'mitigated' ? 'badge-amber' : 'badge-green')}>
                          {r.status}
                        </span>
                      ) : (
                        <select value={r.status} onChange={e => handleUpdateRisk(r.id, 'status', e.target.value)} className="input-field text-xs py-1">
                          <option value="open">Открыт</option>
                          <option value="mitigated">Смягчён</option>
                          <option value="closed">Закрыт</option>
                        </select>
                      )}
                    </td>
                    <td>
                      {isSubmitted ? r.mitigationPlan : (
                        <textarea value={r.mitigationPlan} rows={2}
                          onChange={e => handleUpdateRisk(r.id, 'mitigationPlan', e.target.value)}
                          className="input-field text-xs py-1 w-full resize-none" />
                      )}
                    </td>
                    <td>
                      {isSubmitted ? r.responsibleParty : (
                        <input value={r.responsibleParty} onChange={e => handleUpdateRisk(r.id, 'responsibleParty', e.target.value)}
                          className="input-field text-xs py-1 w-full" />
                      )}
                    </td>
                    <td>
                      {isSubmitted ? r.dueDate : (
                        <input type="date" value={r.dueDate} onChange={e => handleUpdateRisk(r.id, 'dueDate', e.target.value)}
                          className="input-field text-xs py-1" />
                      )}
                    </td>
                    {!isSubmitted && (
                      <td>
                        <button onClick={() => {
                          setRisks(prev => prev.filter(x => x.id !== r.id));
                          if (report) updateWeeklyReport(report.id, { risks: report.risks.filter(x => x.id !== r.id) });
                        }} className="p-1 text-slate-300 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══ TAB: EVM ══════════════════════════════════════════════════════ */}
      {activeTab === 'evm' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'BAC — Бюджет',         value: `$${fmt(BAC)}`,    desc: 'Budget at Completion', color: 'text-slate-700' },
              { label: 'PV — Плановый объём',   value: `$${fmt(PV)}`,    desc: 'Planned Value to Date', color: 'text-blue-600' },
              { label: 'EV — Освоенный объём',  value: `$${fmt(EV)}`,    desc: 'Earned Value to Date',  color: 'text-emerald-600' },
              { label: 'AC — Фактические затраты', value: `$${fmt(AC)}`, desc: 'Actual Cost to Date',   color: 'text-amber-600' },
            ].map(k => (
              <div key={k.label} className="card border">
                <p className={cn('text-2xl font-bold font-mono', k.color)}>{k.value}</p>
                <p className="text-sm font-semibold text-slate-600 mt-1">{k.label}</p>
                <p className="text-[11px] text-slate-400">{k.desc}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'CV — Отклонение по стоимости', value: `$${fmt(EV - AC)}`, pct: `${CVP.toFixed(1)}%`, color: EV >= AC ? 'text-emerald-600' : 'text-red-500' },
              { label: 'SV — Отклонение по срокам',    value: `$${fmt(EV - PV)}`, pct: `${SVP.toFixed(1)}%`, color: EV >= PV ? 'text-emerald-600' : 'text-red-500' },
              { label: 'EAC — Прогноз по завершению',  value: `$${fmt(EAC)}`, pct: `VAC ${VAC >= 0 ? '+' : ''}$${fmt(VAC)}`, color: VAC >= 0 ? 'text-emerald-600' : 'text-red-500' },
              { label: 'ETC — Остаток работы',          value: `$${fmt(ETC)}`, pct: `${(100 - pctComplete).toFixed(1)}% осталось`, color: 'text-slate-600' },
            ].map(k => (
              <div key={k.label} className="card border">
                <p className={cn('text-2xl font-bold font-mono', k.color)}>{k.value}</p>
                <p className="text-sm font-semibold text-slate-600 mt-1">{k.label}</p>
                <p className={cn('text-xs font-semibold', k.color)}>{k.pct}</p>
              </div>
            ))}
          </div>
          {/* Gauge-style CPI / SPI display */}
          <div className="card">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Индексы производительности</h4>
            <div className="grid grid-cols-2 gap-8">
              {[
                { label: 'CPI — Индекс стоимости', value: CPI, desc: CPI >= 1.05 ? 'Экономия бюджета' : CPI >= 0.95 ? 'В пределах нормы' : 'Перерасход бюджета' },
                { label: 'SPI — Индекс расписания', value: SPI, desc: SPI >= 1.05 ? 'Опережение графика' : SPI >= 0.95 ? 'По графику' : 'Отставание от графика' },
              ].map(k => {
                const pct = Math.min(100, Math.max(0, k.value * 50));
                const color = k.value >= 1 ? 'bg-emerald-400' : k.value >= 0.9 ? 'bg-amber-400' : 'bg-red-400';
                return (
                  <div key={k.label}>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-slate-500">{k.label}</span>
                      <span className={cn('text-lg font-bold font-mono', k.value >= 1 ? 'text-emerald-600' : 'text-red-500')}>{k.value.toFixed(3)}</span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden relative">
                      <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
                      <div className="absolute top-0 left-1/2 h-full w-px bg-slate-400 opacity-40" />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                      <span>0.5</span><span>1.0</span><span>2.0</span>
                    </div>
                    <p className={cn('text-xs text-center mt-1 font-medium', k.value >= 1 ? 'text-emerald-600' : 'text-red-500')}>{k.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ TAB: S-кривая ══════════════════════════════════════════════════ */}
      {activeTab === 'scurve' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-slate-700">S-кривая выполнения бюджета</h4>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1 text-blue-500"><span className="w-6 border-t-2 border-dashed border-blue-400 inline-block" /> Плановый</span>
              <span className="flex items-center gap-1 text-emerald-500"><span className="w-6 border-t-2 border-emerald-400 inline-block" /> Фактический</span>
              <span className="flex items-center gap-1 text-amber-400"><span className="w-px h-3 bg-amber-400 inline-block" /> Сегодня</span>
            </div>
          </div>
          <SCurveChart months={months} planned={cumulativePlanned} actual={cumulativeActual} />
          <div className="mt-4 grid grid-cols-3 gap-4 text-xs text-center border-t pt-4">
            <div>
              <p className="text-slate-400">Плановый % к сегодня</p>
              <p className="text-blue-600 font-bold text-lg font-mono">
                {totalBudget > 0 ? ((PV / totalBudget) * 100).toFixed(1) : 0}%
              </p>
            </div>
            <div>
              <p className="text-slate-400">Фактический % выполнения</p>
              <p className="text-emerald-600 font-bold text-lg font-mono">{pctComplete.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-slate-400">Отклонение (SV%)</p>
              <p className={cn('font-bold text-lg font-mono', SVP >= 0 ? 'text-emerald-600' : 'text-red-500')}>
                {SVP >= 0 ? '+' : ''}{SVP.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
