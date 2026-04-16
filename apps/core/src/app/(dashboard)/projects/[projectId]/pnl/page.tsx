'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  TrendingUp, ArrowLeft, Download, Info, ChevronDown, ChevronRight,
  DollarSign, BarChart3, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ───────────────────────────────────────────────────
type RowVariant = 'header' | 'item' | 'subtotal' | 'total' | 'divider';
interface Row {
  key: string;
  label: string;
  indent?: number;
  variant: RowVariant;
  values: number[];          // plan per month
  actuals?: number[];        // actual per month
  isMinus?: boolean;         // render as negative (cost rows)
  highlight?: 'green' | 'red' | 'amber' | 'blue';
}

// ─── Months ──────────────────────────────────────────────────
const MONTHS = ['Апр-26', 'Май-26', 'Июн-26', 'Июл-26', 'Авг-26', 'Сен-26', 'Окт-26', 'Ноя-26', 'Дек-26', 'Янв-27', 'Фев-27', 'Мар-27', 'Апр-27'];
const TODAY_IDX = 0; // first month is current

// ─── Demo P&L Data ────────────────────────────────────────────
const PNL_ROWS: Row[] = [
  { key: 'rev_hdr',   label: 'ВЫРУЧКА',               variant: 'header',   values: [] },
  { key: 'rev_prog',  label: 'Оплата по актам ВР',     indent: 1, variant: 'item',
    values: [0, 350_000, 420_000, 680_000, 720_000, 880_000, 950_000, 980_000, 1_200_000, 800_000, 640_000, 480_000, 300_000],
    actuals:[0, 310_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'rev_adv',   label: 'Авансовые поступления',  indent: 1, variant: 'item',
    values: [1_500_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    actuals:[1_500_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'rev_total', label: 'ИТОГО ВЫРУЧКА',          variant: 'subtotal', highlight: 'blue',
    values: [1_500_000, 350_000, 420_000, 680_000, 720_000, 880_000, 950_000, 980_000, 1_200_000, 800_000, 640_000, 480_000, 300_000],
    actuals:[1_500_000, 310_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'divider1',  label: '',                       variant: 'divider',  values: [] },
  { key: 'cogs_hdr',  label: 'СЕБЕСТОИМОСТЬ',          variant: 'header',   values: [] },
  { key: 'cogs_pd',   label: 'ПД — Проектные работы',  indent: 1, variant: 'item', isMinus: true,
    values: [0, 45_000, 45_000, 45_000, 45_000, 0, 0, 0, 0, 0, 0, 0, 0],
    actuals:[0, 44_200, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'cogs_tmc',  label: 'ТМЦ — Материалы',        indent: 1, variant: 'item', isMinus: true,
    values: [380_000, 180_000, 120_000, 150_000, 180_000, 200_000, 210_000, 0, 0, 0, 0, 0, 0],
    actuals:[380_000, 165_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'cogs_usl',  label: 'УСЛ — Услуги',           indent: 1, variant: 'item', isMinus: true,
    values: [0, 30_000, 35_000, 40_000, 40_000, 42_000, 45_000, 45_000, 45_000, 30_000, 20_000, 15_000, 0],
    actuals:[0, 28_500, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'cogs_smr',  label: 'СМР — Строительство',    indent: 1, variant: 'item', isMinus: true,
    values: [0, 50_000, 80_000, 150_000, 180_000, 210_000, 220_000, 240_000, 280_000, 210_000, 160_000, 120_000, 80_000],
    actuals:[0, 42_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'cogs_adm',  label: 'АДМ — Накладные расходы', indent: 1, variant: 'item', isMinus: true,
    values: [25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000, 25_000],
    actuals:[25_000, 25_000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'cogs_total',label: 'ИТОГО СЕБЕСТОИМОСТЬ',    variant: 'subtotal', isMinus: true, highlight: 'red',
    values: [405_000, 330_000, 305_000, 410_000, 470_000, 477_000, 500_000, 310_000, 350_000, 265_000, 205_000, 160_000, 105_000],
    actuals:[405_000, 304_700, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'divider2',  label: '',                       variant: 'divider',  values: [] },
  { key: 'gp',        label: 'ВАЛОВАЯ ПРИБЫЛЬ',        variant: 'total', highlight: 'green',
    values: [1_095_000, 20_000, 115_000, 270_000, 250_000, 403_000, 450_000, 670_000, 850_000, 535_000, 435_000, 320_000, 195_000],
    actuals:[1_095_000, 5_300, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'tax_vat',   label: 'НДС (12%)',              indent: 1, variant: 'item', isMinus: true,
    values: [180_000, 42_000, 50_400, 81_600, 86_400, 105_600, 114_000, 117_600, 144_000, 96_000, 76_800, 57_600, 36_000],
    actuals:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'tax_inc',   label: 'Налог на прибыль (15%)', indent: 1, variant: 'item', isMinus: true,
    values: [0, 0, 0, 40_500, 37_500, 60_450, 67_500, 100_500, 127_500, 80_250, 65_250, 48_000, 29_250],
    actuals:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { key: 'np',        label: 'ЧИСТАЯ ПРИБЫЛЬ',         variant: 'total', highlight: 'green',
    values: [915_000, -22_000, 64_600, 148_000, 126_100, 236_950, 268_500, 451_900, 578_500, 358_750, 292_950, 214_400, 129_750],
    actuals:[1_095_000, 5_300, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
];

// ─── Cash Flow Rows ───────────────────────────────────────────
interface CFRow {
  key: string; label: string; isHeader?: boolean; isInflow?: boolean; isSummary?: boolean;
  values: number[];
}

const CF_ROWS: CFRow[] = [
  { key: 'in_hdr',    label: 'ПОСТУПЛЕНИЯ (Inflows)',  isHeader: true, isInflow: true, values: [] },
  { key: 'in_adv',    label: 'Аванс от заказчика (30%)', isInflow: true, values: [1_500_000,0,0,0,0,0,0,0,0,0,0,0,0] },
  { key: 'in_act1',   label: 'Оплата Акта ВР №1',     isInflow: true, values: [0,0,350_000,420_000,0,0,0,0,0,0,0,0,0] },
  { key: 'in_act2',   label: 'Оплата Акта ВР №2',     isInflow: true, values: [0,0,0,0,680_000,720_000,0,0,0,0,0,0,0] },
  { key: 'in_act3',   label: 'Оплата Акта ВР №3',     isInflow: true, values: [0,0,0,0,0,0,880_000,950_000,0,0,0,0,0] },
  { key: 'in_fin',    label: 'Финальный расчет',       isInflow: true, values: [0,0,0,0,0,0,0,0,980_000,800_000,640_000,480_000,300_000] },
  { key: 'in_total',  label: 'ИТОГО ПОСТУПЛЕНИЯ',      isInflow: true, isSummary: true, values: [1_500_000,0,350_000,420_000,680_000,720_000,880_000,950_000,980_000,800_000,640_000,480_000,300_000] },
  { key: 'out_hdr',   label: 'ВЫПЛАТЫ (Outflows)',     isHeader: true, values: [] },
  { key: 'out_tmc',   label: 'ТМЦ — 30% аванс поставщикам', values: [380_000,0,0,0,0,0,0,0,0,0,0,0,0] },
  { key: 'out_tmc2',  label: 'ТМЦ — 70% по факту поставки', values: [0,0,180_000,120_000,150_000,180_000,200_000,210_000,0,0,0,0,0] },
  { key: 'out_smr',   label: 'СМР субподряд',          values: [0,50_000,80_000,150_000,180_000,210_000,220_000,240_000,280_000,210_000,160_000,120_000,80_000] },
  { key: 'out_usl',   label: 'Услуги (аренда техники)', values: [0,30_000,35_000,40_000,40_000,42_000,45_000,45_000,45_000,30_000,20_000,15_000,0] },
  { key: 'out_pd',    label: 'Проектные работы',        values: [0,45_000,45_000,45_000,45_000,0,0,0,0,0,0,0,0] },
  { key: 'out_adm',   label: 'ФОТ + административные', values: [25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000,25_000] },
  { key: 'out_tax',   label: 'Налоги',                  values: [0,0,0,40_500,37_500,60_450,67_500,100_500,127_500,80_250,65_250,48_000,29_250] },
  { key: 'out_total', label: 'ИТОГО ВЫПЛАТЫ',           isSummary: true, values: [405_000,150_000,365_000,420_500,477_500,517_450,557_500,620_500,477_500,345_250,270_250,208_000,134_250] },
];

function fmt(n: number) {
  if (n === 0) return '—';
  return new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

function fmtFull(n: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.abs(n));
}

type ActiveTab = 'P&L' | 'Cash Flow';

export default function PnLPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [tab, setTab] = useState<ActiveTab>('P&L');

  // Compute totals
  function rowTotal(row: Row): number {
    return row.values.reduce((s, v) => s + v, 0);
  }

  // Total revenue and COGS
  const revRow = PNL_ROWS.find(r => r.key === 'rev_total')!;
  const cogsRow = PNL_ROWS.find(r => r.key === 'cogs_total')!;
  const npRow = PNL_ROWS.find(r => r.key === 'np')!;
  const totalRevenue = rowTotal(revRow);
  const totalCOGS = rowTotal(cogsRow);
  const totalNP = rowTotal(npRow);
  const grossMargin = totalRevenue > 0 ? ((totalRevenue - totalCOGS) / totalRevenue * 100) : 0;

  // CF summary
  const inTotals = CF_ROWS.find(r => r.key === 'in_total')!.values;
  const outTotals = CF_ROWS.find(r => r.key === 'out_total')!.values;
  let balance = 0;
  const cfSummary = MONTHS.map((m, i) => {
    const ncf = inTotals[i] - outTotals[i];
    balance += ncf;
    return { month: m, inflow: inTotals[i], outflow: outTotals[i], ncf, balance };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-emerald-500" />
            P&L и Денежные потоки
          </h1>
          <p className="text-slate-400 text-sm mt-1">Газопровод Навои–Бухара (GZ-2025-01) · Финансовая модель</p>
        </div>
        <button className="btn-ghost text-sm"><Download className="w-4 h-4" /> Excel</button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Контрактная выручка', value: `$${fmtFull(totalRevenue)}`, color: 'text-blue-600', bg: 'bg-blue-50', icon: DollarSign },
          { label: 'Себестоимость (COGS)', value: `$${fmtFull(totalCOGS)}`, color: 'text-red-500', bg: 'bg-red-50', icon: BarChart3 },
          { label: 'Валовая маржа', value: `${grossMargin.toFixed(1)}%`, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: TrendingUp },
          { label: 'Чистая прибыль', value: `$${fmtFull(totalNP)}`, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle2 },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('rounded-xl p-4 border', k.bg)}>
              <div className="flex items-center gap-2 mb-1">
                <Icon className={cn('w-4 h-4', k.color)} />
                <p className="text-xs text-slate-500">{k.label}</p>
              </div>
              <p className={cn('text-xl font-bold font-mono', k.color)}>{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100">
        {(['P&L', 'Cash Flow'] as ActiveTab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
              tab === t
                ? 'border-emerald-500 text-emerald-600 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            {t === 'P&L' ? 'Отчет о прибылях и убытках (P&L)' : 'Движение денежных средств'}
          </button>
        ))}
      </div>

      {/* P&L Table */}
      {tab === 'P&L' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left font-semibold min-w-[260px]">Статья</th>
                <th className="px-3 py-3 text-right font-semibold min-w-[100px]">ИТОГО</th>
                {MONTHS.map((m, i) => (
                  <th key={m} className={cn('px-2 py-3 text-right font-medium min-w-[72px]', i <= TODAY_IDX && 'text-amber-300')}>
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PNL_ROWS.map(row => {
                if (row.variant === 'divider') return (
                  <tr key={row.key}><td colSpan={2 + MONTHS.length} className="py-1 bg-slate-50" /></tr>
                );
                if (row.variant === 'header') return (
                  <tr key={row.key} className="bg-slate-700 text-slate-200">
                    <td colSpan={2 + MONTHS.length} className="px-4 py-2 font-bold text-xs uppercase tracking-widest">
                      {row.label}
                    </td>
                  </tr>
                );

                const total = rowTotal(row);
                const isNeg = row.isMinus;

                const rowClass = cn(
                  'border-t transition-colors',
                  row.variant === 'subtotal' && 'bg-slate-50 font-semibold border-t-2 border-slate-200',
                  row.variant === 'total' && 'font-bold border-t-2 border-slate-300',
                  row.highlight === 'green' && 'bg-emerald-50',
                  row.highlight === 'red'   && 'bg-red-50',
                  row.highlight === 'blue'  && 'bg-blue-50',
                  row.variant === 'item' && 'hover:bg-slate-50/50'
                );

                return (
                  <tr key={row.key} className={rowClass}>
                    <td className={cn(
                      'sticky left-0 bg-inherit px-4 py-2',
                      row.indent === 1 && 'pl-8',
                      row.variant === 'total' && 'text-sm',
                      row.highlight === 'green' && 'text-emerald-700',
                      row.highlight === 'red' && 'text-red-600',
                      row.highlight === 'blue' && 'text-blue-700',
                    )}>
                      {row.label}
                    </td>
                    <td className={cn('px-3 py-2 text-right font-mono font-bold',
                      isNeg ? 'text-red-600' : total > 0 ? 'text-emerald-700' : 'text-slate-400'
                    )}>
                      {isNeg ? `-$${fmtFull(total)}` : total !== 0 ? `$${fmtFull(Math.abs(total))}` : '—'}
                    </td>
                    {row.values.map((v, i) => {
                      const actual = row.actuals?.[i];
                      const hasActual = actual !== undefined && actual !== 0;
                      return (
                        <td key={i} className={cn('px-2 py-2 text-right font-mono',
                          i <= TODAY_IDX && 'bg-amber-50/40',
                          isNeg ? 'text-red-500' : v > 0 ? 'text-slate-700' : 'text-slate-300'
                        )}>
                          <div>
                            <div className={cn(isNeg ? 'text-slate-400' : '')}>
                              {v !== 0 ? (isNeg ? `-${fmt(v)}` : fmt(v)) : '—'}
                            </div>
                            {hasActual && (
                              <div className={cn('text-[10px]', actual !== undefined && actual < v ? 'text-red-400' : 'text-emerald-500')}>
                                ●{fmt(actual)}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[10px] text-slate-400 p-3">● — Фактические данные · Жёлтый фон — прошедший период · Данные обновляются из актов ВР</p>
        </div>
      )}

      {/* Cash Flow Table */}
      {tab === 'Cash Flow' && (
        <div className="space-y-4">
          {/* Summary heat map */}
          <div className="card">
            <p className="section-title mb-4">Чистый денежный поток (NCF) по месяцам</p>
            <div className="grid grid-flow-col auto-cols-fr gap-1">
              {cfSummary.map((row, i) => (
                <div
                  key={row.month}
                  className={cn(
                    'rounded-lg p-2 text-center transition-colors',
                    row.ncf > 0 ? 'bg-emerald-50 border border-emerald-100' :
                    row.ncf < 0 ? 'bg-red-50 border border-red-100' : 'bg-slate-50 border border-slate-100'
                  )}
                >
                  <p className="text-[9px] text-slate-400 mb-1">{row.month}</p>
                  <p className={cn(
                    'text-[11px] font-bold font-mono',
                    row.ncf > 0 ? 'text-emerald-600' : row.ncf < 0 ? 'text-red-500' : 'text-slate-400'
                  )}>
                    {row.ncf !== 0 ? `${row.ncf > 0 ? '+' : ''}${fmt(row.ncf)}` : '—'}
                  </p>
                  <p className={cn(
                    'text-[9px] font-mono mt-1',
                    row.balance > 0 ? 'text-emerald-500' : 'text-red-400'
                  )}>
                    Σ{fmt(row.balance)}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex gap-4 text-xs text-slate-400 mt-3">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-100 inline-block" /> Положительный NCF</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 inline-block" /> Кассовый разрыв</span>
              <span className="text-slate-500">Σ — накопленный остаток</span>
            </div>
          </div>

          {/* Detailed CF table */}
          <div className="card p-0 overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left font-semibold min-w-[240px]">Категория</th>
                  <th className="px-3 py-3 text-right font-semibold">ИТОГО</th>
                  {MONTHS.map((m, i) => (
                    <th key={m} className={cn('px-2 py-3 text-right font-medium min-w-[65px]', i <= TODAY_IDX && 'text-amber-300')}>
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CF_ROWS.map(row => {
                  if (row.isHeader) return (
                    <tr key={row.key} className={cn('text-white', row.isInflow ? 'bg-blue-700' : 'bg-red-700')}>
                      <td colSpan={2 + MONTHS.length} className="px-4 py-2 font-bold text-xs uppercase tracking-widest">
                        {row.label}
                      </td>
                    </tr>
                  );
                  const total = row.values.reduce((s, v) => s + v, 0);
                  return (
                    <tr key={row.key} className={cn(
                      'border-t',
                      row.isSummary && row.isInflow && 'bg-blue-50 font-bold border-t-2 border-blue-200',
                      row.isSummary && !row.isInflow && 'bg-red-50 font-bold border-t-2 border-red-200',
                      !row.isSummary && 'hover:bg-slate-50/50'
                    )}>
                      <td className="sticky left-0 bg-inherit px-4 py-2 pl-8">{row.label}</td>
                      <td className={cn('px-3 py-2 text-right font-mono font-bold',
                        row.isInflow ? 'text-blue-700' : 'text-red-600'
                      )}>
                        {total !== 0 ? `${row.isInflow ? '+' : '-'}$${fmtFull(total)}` : '—'}
                      </td>
                      {row.values.map((v, i) => (
                        <td key={i} className={cn(
                          'px-2 py-2 text-right font-mono',
                          i <= TODAY_IDX && 'bg-amber-50/30',
                          row.isInflow ? 'text-blue-600' : 'text-red-500',
                          v === 0 && 'text-slate-300'
                        )}>
                          {v !== 0 ? `${fmt(v)}` : '—'}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {/* NCF row */}
                <tr className="bg-slate-800 text-white border-t-2 font-bold">
                  <td className="sticky left-0 bg-slate-800 px-4 py-3">NCF (Чистый ДДС)</td>
                  <td className={cn('px-3 py-3 text-right font-mono text-lg', cfSummary.at(-1)!.balance > 0 ? 'text-emerald-300' : 'text-red-300')}>
                    ${fmtFull(cfSummary.at(-1)!.balance)}
                  </td>
                  {cfSummary.map((row, i) => (
                    <td key={i} className={cn(
                      'px-2 py-3 text-right font-mono text-[11px]',
                      row.ncf > 0 ? 'text-emerald-300' : row.ncf < 0 ? 'text-red-300' : 'text-slate-500'
                    )}>
                      {row.ncf !== 0 ? `${row.ncf > 0 ? '+' : ''}${fmt(row.ncf)}` : '—'}
                    </td>
                  ))}
                </tr>
                {/* Balance row */}
                <tr className="bg-slate-700 text-white font-semibold border-t">
                  <td className="sticky left-0 bg-slate-700 px-4 py-2.5">Остаток нарастающим итогом</td>
                  <td className="px-3 py-2.5" />
                  {cfSummary.map((row, i) => (
                    <td key={i} className={cn(
                      'px-2 py-2.5 text-right font-mono text-[11px]',
                      row.balance > 0 ? 'text-emerald-300' : 'text-red-300'
                    )}>
                      {fmt(row.balance)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
