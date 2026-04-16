'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Activity, BarChart3, AlertTriangle, CheckCircle2,
  TrendingUp, TrendingDown, Minus, Plus, Save, Send, ChevronDown,
  ChevronRight, Shield, Clock, DollarSign, Calendar, Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WeeklyProgressEntry, RiskRegisterItem, EVMMetrics } from '@/types/project-control';
import { computeEVM } from '@/lib/db/project-control';

// ─── Demo data ────────────────────────────────────────────────
const DEMO_PROGRESS: WeeklyProgressEntry[] = [
  { wbsItemId: 'wbs-01', wbsCode: '4.1', activityName: 'Земляные работы (разработка траншеи)', unit: 'м³', totalQty: 45_000, weight: 20, baselinePct: 25, actualPct: 22, variance: -3, previousPct: 18, weeklyAchievement: 4 },
  { wbsItemId: 'wbs-02', wbsCode: '4.2', activityName: 'Сварочные работы стыков DN400', unit: 'стык', totalQty: 1_200, weight: 30, baselinePct: 20, actualPct: 15, variance: -5, previousPct: 11, weeklyAchievement: 4 },
  { wbsItemId: 'wbs-03', wbsCode: '4.3', activityName: 'Балластировка и засыпка', unit: 'м³', totalQty: 42_000, weight: 15, baselinePct: 10, actualPct: 5, variance: -5, previousPct: 3, weeklyAchievement: 2 },
  { wbsItemId: 'wbs-04', wbsCode: '2.1', activityName: 'Поставка труб DN400', unit: 'тн.', totalQty: 850, weight: 20, baselinePct: 30, actualPct: 35, variance: 5, previousPct: 25, weeklyAchievement: 10 },
  { wbsItemId: 'wbs-05', wbsCode: '1.1', activityName: 'Проектная документация (ПД)', unit: 'компл.', totalQty: 1, weight: 10, baselinePct: 70, actualPct: 65, variance: -5, previousPct: 60, weeklyAchievement: 5 },
  { wbsItemId: 'wbs-06', wbsCode: '3.1', activityName: 'Аренда спецтехники', unit: 'маш/мес', totalQty: 17, weight: 5, baselinePct: 24, actualPct: 24, variance: 0, previousPct: 18, weeklyAchievement: 6 },
];

const DEMO_RISKS: RiskRegisterItem[] = [
  { id: 'r1', projectId: 'prj-001', weeklyReportId: 'wr-01', eventDescription: 'Задержка поставки запорной арматуры из-за проблем с таможенным оформлением', category: 'procurement', impact: 'high', probability: 'medium', riskScore: 6, status: 'open', mitigationPlan: 'Ускорить таможенное оформление, рассмотреть поставку отечественных аналогов', responsibleParty: 'Нач. отдела снабжения (Петров)', dueDate: '2026-04-15' },
  { id: 'r2', projectId: 'prj-001', weeklyReportId: 'wr-01', eventDescription: 'Нехватка сварщиков 6-го разряда — 3 чел. не вышли', category: 'schedule', impact: 'medium', probability: 'high', riskScore: 6, status: 'open', mitigationPlan: 'Привлечь из резерва субподряда, организовать сверхурочные', responsibleParty: 'Прораб Иванов', dueDate: '2026-04-10' },
  { id: 'r3', projectId: 'prj-001', weeklyReportId: 'wr-01', eventDescription: 'Неблагоприятные погодные условия: ливни в регионе Бухара', category: 'weather', impact: 'medium', probability: 'low', riskScore: 2, status: 'mitigated', mitigationPlan: 'Дренажные работы на трассе, перенос земляных работ на утреннее время', responsibleParty: 'ПМ', dueDate: '2026-04-20' },
];

const DEMO_SCURVE = [
  { month: 'Апр-26', planned: 3.2, actual: 0 },
  { month: 'Май-26', planned: 7.1, actual: 5.8 },
  { month: 'Июн-26', planned: 12.4, actual: 10.2 },
  { month: 'Июл-26', planned: 19.8, actual: 16.5 },
  { month: 'Авг-26', planned: 28.5, actual: 22.8 },
  { month: 'Сен-26', planned: 39.2, actual: 30.1 },
  { month: 'Окт-26', planned: 50.8, actual: 38.4 },
  { month: 'Ноя-26', planned: 62.1, actual: 46.2 },
  { month: 'Дек-26', planned: 72.4, actual: null },
  { month: 'Янв-27', planned: 81.3, actual: null },
  { month: 'Фев-27', planned: 89.6, actual: null },
  { month: 'Мар-27', planned: 96.1, actual: null },
  { month: 'Апр-27', planned: 100, actual: null },
];

const IMPACT_LABELS = { low: 'Низкий', medium: 'Средний', high: 'Высокий', critical: 'Критичный' };
const PROB_LABELS   = { low: 'Низкая', medium: 'Средняя', high: 'Высокая' };
const STATUS_LABELS = { open: 'Открыт', mitigated: 'Снижен', closed: 'Закрыт' };
const CAT_LABELS    = { schedule:'График', cost:'Стоимость', quality:'Качество', hse:'HSE', procurement:'Закупки', weather:'Погода' };

function EVMCard({ label, value, unit = '', good }: { label: string; value: number | string; unit?: string; good?: boolean }) {
  const isGood = good === undefined ? undefined : good;
  return (
    <div className={cn('rounded-xl border p-3 text-center',
      isGood === true  ? 'bg-emerald-50 border-emerald-100' :
      isGood === false ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'
    )}>
      <p className={cn('text-lg font-bold font-mono',
        isGood === true  ? 'text-emerald-700' :
        isGood === false ? 'text-red-600' : 'text-slate-700'
      )}>
        {typeof value === 'number' ? value.toFixed(2) : value}{unit}
      </p>
      <p className="text-[10px] text-slate-400 uppercase tracking-wide mt-1">{label}</p>
    </div>
  );
}

type TabType = 'Прогресс' | 'EVM' | 'S-Кривая' | 'Риски';

export default function WeeklyReportPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [tab, setTab] = useState<TabType>('Прогресс');
  const [progress, setProgress] = useState(DEMO_PROGRESS);
  const [risks, setRisks] = useState(DEMO_RISKS);
  const [achievements, setAchievements] = useState('Успешно завершены 4 стыка DN400 на км 12.4; Поставлено 95 м труб на базу.');
  const [issues, setIssues] = useState('Отставание по сварочным работам на 5% ввиду нехватки квалифицированных сварщиков.');
  const [lookahead, setLookahead] = useState('Мобилизация 3 доп. сварщиков из субподряда; усиление темпа земляных работ до 1 000 м³/день.');

  // Compute weighted overall progress
  const overallProgress = progress.reduce((s, e) => s + e.actualPct * (e.weight / 100), 0);
  const plannedProgress = progress.reduce((s, e) => s + e.baselinePct * (e.weight / 100), 0);
  const bac = 11_800_000; // Budget At Completion
  const evm = computeEVM(progress, bac);

  function updateProgress(idx: number, field: keyof WeeklyProgressEntry, value: any) {
    setProgress(prev => prev.map((e, i) => {
      if (i !== idx) return e;
      const updated = { ...e, [field]: value };
      if (field === 'actualPct' || field === 'baselinePct') {
        updated.variance = updated.actualPct - updated.baselinePct;
        updated.weeklyAchievement = updated.actualPct - e.previousPct;
      }
      return updated;
    }));
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-violet-500" />
            Еженедельный отчет контроллинга
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Газопровод Навои–Бухара · <span className="font-medium text-slate-600">Неделя 14 (31 мар — 6 апр 2026)</span>
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 overflow-x-auto">
            {['P01','P02','P03','P04','P05','P06','P07','P08','P09','P10','P11','P12','P13', '●P14'].map(w => (
              <button key={w} className={cn(
                'px-2 py-1 text-[11px] rounded border transition-colors whitespace-nowrap',
                w.startsWith('●') ? 'bg-violet-100 border-violet-300 text-violet-700 font-bold' : 'border-slate-100 text-slate-400 hover:border-slate-200'
              )}>
                {w.replace('●', '')}
              </button>
            ))}
          </div>
          <button className="btn-primary shrink-0"><Send className="w-4 h-4" /> Утвердить</button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Физ. прогресс (факт)', value: `${overallProgress.toFixed(1)}%`, sub: `План: ${plannedProgress.toFixed(1)}%`, color: overallProgress >= plannedProgress ? 'text-emerald-600' : 'text-amber-600', bg: overallProgress >= plannedProgress ? 'bg-emerald-50' : 'bg-amber-50', icon: TrendingUp },
          { label: 'Откл. от плана (SV)', value: `${evm.scheduleVariance > 0 ? '+' : ''}$${Math.round(Math.abs(evm.scheduleVariance) / 1000)}K`, sub: evm.scheduleVariance >= 0 ? 'Опережение' : 'Отставание', color: evm.scheduleVariance >= 0 ? 'text-emerald-600' : 'text-red-600', bg: evm.scheduleVariance >= 0 ? 'bg-emerald-50' : 'bg-red-50', icon: Calendar },
          { label: 'Открытых рисков', value: risks.filter(r => r.status === 'open').length, sub: `Всего в реестре: ${risks.length}`, color: 'text-amber-600', bg: 'bg-amber-50', icon: AlertTriangle },
          { label: 'CPI (эффект. затрат)', value: evm.cpi.toFixed(2), sub: evm.cpi >= 1 ? 'В бюджете' : 'Превышение', color: evm.cpi >= 1 ? 'text-emerald-600' : 'text-red-600', bg: evm.cpi >= 1 ? 'bg-emerald-50' : 'bg-red-50', icon: DollarSign },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('rounded-xl p-4 border', k.bg)}>
              <div className="flex items-center gap-2 mb-1">
                <Icon className={cn('w-4 h-4', k.color)} />
                <p className="text-xs text-slate-500">{k.label}</p>
              </div>
              <p className={cn('text-2xl font-bold', k.color)}>{k.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100">
        {(['Прогресс', 'EVM', 'S-Кривая', 'Риски'] as TabType[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
              tab === t
                ? 'border-violet-500 text-violet-600 bg-violet-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB: Прогресс */}
      {tab === 'Прогресс' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left min-w-[280px]">Наименование работ</th>
                <th className="px-3 py-3 text-center">Ед.</th>
                <th className="px-3 py-3 text-center">Вес %</th>
                <th className="px-3 py-3 text-right">Общ. кол-во</th>
                <th className="px-3 py-3 text-right text-amber-300">Базовый %</th>
                <th className="px-3 py-3 text-right text-emerald-300">Факт %</th>
                <th className="px-3 py-3 text-right">За неделю</th>
                <th className="px-3 py-3 text-right">ΔОткл.</th>
              </tr>
            </thead>
            <tbody>
              {progress.map((entry, idx) => (
                <tr key={entry.wbsItemId} className="border-t hover:bg-slate-50/50">
                  <td className="sticky left-0 bg-white px-4 py-2.5">
                    <span className="font-mono text-slate-300 text-[10px] mr-2">{entry.wbsCode}</span>
                    <span className="text-slate-700">{entry.activityName}</span>
                  </td>
                  <td className="px-3 py-2.5 text-center text-slate-400">{entry.unit}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="font-mono font-bold text-slate-600">{entry.weight}%</span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                    {new Intl.NumberFormat('ru-RU').format(entry.totalQty)}
                  </td>
                  <td className="px-3 py-2.5 text-right bg-amber-50/30">
                    <input
                      type="number"
                      min={0} max={100}
                      value={entry.baselinePct}
                      onChange={e => updateProgress(idx, 'baselinePct', Number(e.target.value))}
                      className="w-16 text-right text-xs border border-amber-200 rounded px-1 py-0.5 bg-amber-50 font-mono text-amber-700"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right bg-emerald-50/20">
                    <input
                      type="number"
                      min={0} max={100}
                      value={entry.actualPct}
                      onChange={e => updateProgress(idx, 'actualPct', Number(e.target.value))}
                      className="w-16 text-right text-xs border border-emerald-200 rounded px-1 py-0.5 bg-emerald-50 font-mono font-bold text-emerald-700"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-brand-600">
                    +{entry.weeklyAchievement}%
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className={cn(
                      'font-mono font-bold text-sm',
                      entry.variance > 0  ? 'text-emerald-600' :
                      entry.variance < -3 ? 'text-red-500' :
                      entry.variance < 0  ? 'text-amber-500' : 'text-slate-400'
                    )}>
                      {entry.variance > 0 ? '+' : ''}{entry.variance}%
                    </span>
                    {entry.variance < 0 && <TrendingDown className="w-3 h-3 text-red-400 inline ml-1" />}
                    {entry.variance > 0 && <TrendingUp className="w-3 h-3 text-emerald-400 inline ml-1" />}
                  </td>
                </tr>
              ))}
              {/* Weighted summary */}
              <tr className="bg-slate-800 text-white border-t-2 font-bold">
                <td className="sticky left-0 bg-slate-800 px-4 py-3">ВЗВЕШЕННЫЙ ПРОГРЕСС</td>
                <td />
                <td className="px-3 py-3 text-center font-mono text-amber-300">100%</td>
                <td />
                <td className="px-3 py-3 text-right font-mono text-amber-300">{plannedProgress.toFixed(1)}%</td>
                <td className="px-3 py-3 text-right font-mono text-emerald-300">{overallProgress.toFixed(1)}%</td>
                <td />
                <td className={cn('px-3 py-3 text-right font-mono text-lg',
                  overallProgress >= plannedProgress ? 'text-emerald-300' : 'text-red-300'
                )}>
                  {(overallProgress - plannedProgress).toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>

          {/* Progress bars */}
          <div className="p-4 space-y-3 border-t">
            {progress.map(e => (
              <div key={e.wbsItemId} className="flex items-center gap-3">
                <span className="text-xs text-slate-500 w-56 truncate">{e.wbsCode} {e.activityName}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full relative overflow-hidden">
                  {/* Baseline */}
                  <div className="absolute top-0 left-0 h-full bg-amber-200 rounded-full" style={{ width: `${e.baselinePct}%` }} />
                  {/* Actual */}
                  <div className={cn('absolute top-0 left-0 h-full rounded-full',
                    e.actualPct >= e.baselinePct ? 'bg-emerald-400' : 'bg-brand-400'
                  )} style={{ width: `${e.actualPct}%` }} />
                </div>
                <span className={cn('text-xs font-mono font-bold w-10 text-right',
                  e.actualPct >= e.baselinePct ? 'text-emerald-600' : 'text-amber-600'
                )}>
                  {e.actualPct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: EVM */}
      {tab === 'EVM' && (
        <div className="space-y-4">
          <div className="card">
            <p className="section-title mb-4">EVM — Earned Value Management</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <EVMCard label="PV (Плановая стоимость)" value={`$${Math.round(evm.plannedValue / 1000)}K`} />
              <EVMCard label="EV (Освоенный объём)" value={`$${Math.round(evm.earnedValue / 1000)}K`} />
              <EVMCard label="AC (Фактические затраты)" value={`$${Math.round(evm.actualCost / 1000)}K`} />
              <EVMCard label="BAC (Бюджет завершения)" value={`$${Math.round(evm.bac / 1_000_000)}M`} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <EVMCard label="CV (Cost Variance)" value={`${evm.costVariance > 0 ? '+' : ''}$${Math.round(evm.costVariance / 1000)}K`} good={evm.costVariance >= 0} />
              <EVMCard label="SV (Schedule Variance)" value={`${evm.scheduleVariance > 0 ? '+' : ''}$${Math.round(evm.scheduleVariance / 1000)}K`} good={evm.scheduleVariance >= 0} />
              <EVMCard label="CPI (Индекс стоим.)" value={evm.cpi} good={evm.cpi >= 1} />
              <EVMCard label="SPI (Индекс сроков)" value={evm.spi} good={evm.spi >= 1} />
              <EVMCard label="TCPI (Целевой CPI)" value={evm.tcpi} good={evm.tcpi <= 1.1} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
              <EVMCard label="EAC (Оценка при завершении)" value={`$${Math.round(evm.eac / 1_000_000).toFixed(1)}M`} good={evm.eac <= evm.bac} />
              <EVMCard label="ETC (До завершения)" value={`$${Math.round(evm.etc / 1_000_000).toFixed(1)}M`} />
              <EVMCard label="% Выполнения" value={`${evm.percentComplete}%`} good={evm.percentComplete >= 20} />
            </div>
          </div>

          {/* Interpretation */}
          <div className="card bg-slate-50">
            <p className="section-title mb-3">Интерпретация показателей</p>
            <div className="space-y-2 text-sm">
              {[
                { ok: evm.cpi >= 1, label: 'CPI', msg: evm.cpi >= 1 ? `CPI ${evm.cpi.toFixed(2)} — проект укладывается в бюджет` : `CPI ${evm.cpi.toFixed(2)} — расходы превышают план на ${Math.round((1 - evm.cpi) * 100)}%` },
                { ok: evm.spi >= 1, label: 'SPI', msg: evm.spi >= 1 ? `SPI ${evm.spi.toFixed(2)} — опережение графика` : `SPI ${evm.spi.toFixed(2)} — отставание от графика на ${Math.round((1 - evm.spi) * 100)}%` },
                { ok: evm.eac <= evm.bac, label: 'EAC', msg: evm.eac <= evm.bac ? `Прогноз $${Math.round(evm.eac / 1e6).toFixed(1)}M — в рамках утвержденного бюджета` : `Прогноз $${Math.round(evm.eac / 1e6).toFixed(1)}M — превышает бюджет на $${Math.round((evm.eac - evm.bac) / 1e3)}K` },
              ].map(item => (
                <div key={item.label} className={cn('flex items-start gap-2 p-3 rounded-lg',
                  item.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                )}>
                  {item.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
                  <span>{item.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: S-Кривая */}
      {tab === 'S-Кривая' && (
        <div className="card">
          <p className="section-title mb-4">S-кривая прогресса (план vs факт)</p>
          <div className="relative">
            {/* Chart area */}
            <div className="flex items-end gap-1 h-56 border-b border-l border-slate-200 relative">
              {/* Y-axis labels */}
              {[0, 25, 50, 75, 100].map(pct => (
                <div key={pct} className="absolute text-[10px] text-slate-400 -left-8" style={{ bottom: `${pct * 2.24}px` }}>
                  {pct}%
                </div>
              ))}
              {/* Grid lines */}
              {[25, 50, 75].map(pct => (
                <div key={pct} className="absolute w-full border-t border-dashed border-slate-100" style={{ bottom: `${pct * 2.24}px` }} />
              ))}
              {/* Bars */}
              {DEMO_SCURVE.map((point, i) => (
                <div key={point.month} className="flex-1 flex items-end gap-0.5 relative group">
                  {/* Planned bar */}
                  <div className="flex-1 bg-indigo-100 rounded-t-sm transition-all"
                    style={{ height: `${point.planned * 2.24}px` }}>
                    <div className="w-full bg-indigo-400 rounded-t-sm" style={{ height: '100%', opacity: 0.6 }} />
                  </div>
                  {/* Actual bar */}
                  {point.actual !== null && (
                    <div className="flex-1 bg-emerald-400 rounded-t-sm transition-all"
                      style={{ height: `${point.actual * 2.24}px` }}>
                    </div>
                  )}
                  {/* Label */}
                  <div className="absolute -bottom-5 left-0 right-0 text-[9px] text-slate-400 text-center">{point.month}</div>
                  {/* Tooltip */}
                  <div className="hidden group-hover:block absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10">
                    П: {point.planned}% {point.actual !== null ? `| Ф: ${point.actual}%` : ''}
                  </div>
                </div>
              ))}
            </div>
            {/* Legend */}
            <div className="flex gap-4 text-xs text-slate-500 mt-8 justify-center">
              <span className="flex items-center gap-1"><span className="w-4 h-3 rounded-sm bg-indigo-300 inline-block" /> Плановый прогресс</span>
              <span className="flex items-center gap-1"><span className="w-4 h-3 rounded-sm bg-emerald-400 inline-block" /> Фактический прогресс</span>
              <span className="text-slate-300">· Данные из ежедневных отчетов</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Риски */}
      {tab === 'Риски' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="section-title">Реестр рисков и проблем (неделя 14)</p>
            <button className="btn-ghost text-sm"><Plus className="w-4 h-4" /> Добавить риск</button>
          </div>
          <div className="space-y-3">
            {risks.map(risk => {
              const impactColor = {
                low: 'text-slate-500 bg-slate-50', medium: 'text-amber-600 bg-amber-50',
                high: 'text-red-600 bg-red-50', critical: 'text-red-700 bg-red-100'
              }[risk.impact];
              const statusColor = {
                open: 'badge-red', mitigated: 'badge-amber', closed: 'badge-green'
              }[risk.status];

              return (
                <div key={risk.id} className="card border-l-4" style={{
                  borderLeftColor: risk.impact === 'critical' ? '#ef4444' :
                                   risk.impact === 'high' ? '#f97316' :
                                   risk.impact === 'medium' ? '#f59e0b' : '#94a3b8'
                }}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className={cn('badge', statusColor)}>{STATUS_LABELS[risk.status]}</span>
                        <span className={cn('badge text-[10px]', impactColor)}>{IMPACT_LABELS[risk.impact]}</span>
                        <span className="badge-gray text-[10px]">{CAT_LABELS[risk.category]}</span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Shield className="w-3 h-3" /> Балл: {risk.riskScore}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-800 mb-2">{risk.eventDescription}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="bg-blue-50 rounded-lg p-2">
                          <p className="text-[10px] text-blue-500 font-semibold mb-1">ПЛАН РЕАГИРОВАНИЯ</p>
                          <p className="text-xs text-slate-600">{risk.mitigationPlan}</p>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-2">
                          <p className="text-[10px] text-slate-400 font-semibold mb-1">ОТВЕТСТВЕННЫЙ / СРОК</p>
                          <p className="text-xs text-slate-600">{risk.responsibleParty}</p>
                          {risk.dueDate && <p className="text-xs text-amber-600 flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3" />{new Date(risk.dueDate).toLocaleDateString('ru-RU')}</p>}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <select
                        value={risk.status}
                        onChange={e => setRisks(prev => prev.map(r => r.id === risk.id ? { ...r, status: e.target.value as any } : r))}
                        className="input-field text-xs py-1 w-28"
                      >
                        {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Narrative section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Ключевые достижения недели', value: achievements, set: setAchievements, icon: CheckCircle2, color: 'text-emerald-500' },
          { label: 'Проблемы и задержки', value: issues, set: setIssues, icon: AlertTriangle, color: 'text-amber-500' },
          { label: 'Lookahead (план следующей недели)', value: lookahead, set: setLookahead, icon: TrendingUp, color: 'text-blue-500' },
        ].map(n => {
          const Icon = n.icon;
          return (
            <div key={n.label} className="card">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn('w-4 h-4', n.color)} />
                <p className="text-xs font-semibold text-slate-600">{n.label}</p>
              </div>
              <textarea
                value={n.value}
                onChange={e => n.set(e.target.value)}
                rows={4}
                className="input-field resize-none text-sm"
              />
            </div>
          );
        })}
      </div>

      {/* Submit */}
      <div className="flex justify-end gap-3">
        <button className="btn-ghost"><Save className="w-4 h-4" /> Сохранить</button>
        <button className="btn-primary px-6"><Send className="w-4 h-4" /> Утвердить отчет P14</button>
      </div>
    </div>
  );
}
