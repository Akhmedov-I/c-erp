'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Landmark, Plus, TrendingDown, TrendingUp, AlertTriangle,
  RefreshCw, ArrowRight, CreditCard, Clock, CheckCircle2,
  DollarSign, BarChart3, Calendar, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { cn } from '@/lib/utils';
import type { PaymentRequest, PaymentRequestStatus } from '@/types/treasury';
import type { BankAccount } from '@/types/treasury';

// ─── Demo data ─────────────────────────────────────────────
const DEMO_ACCOUNTS: BankAccount[] = [
  { id: 'acc1', name: 'Основной счёт UZS',    bankName: 'Asaka Bank',   currency: 'UZS', accountNumber: '20208000205170631001', balance: 4_820_000_000, reserved: 812_000_000, accountType: 'main',    isActive: true },
  { id: 'acc2', name: 'Валютный счёт USD',     bankName: 'Asaka Bank',   currency: 'USD', accountNumber: '20208840105170631001', balance:   142_500,      reserved:  28_000,     accountType: 'main',    isActive: true },
  { id: 'acc3', name: 'Зарплатный счёт',       bankName: 'Uzpromstroybank',currency:'UZS', accountNumber: '20208000205170632002', balance: 320_000_000,   reserved: 320_000_000, accountType: 'payroll', isActive: true },
  { id: 'acc4', name: 'ПАО «Газопровод» PO WA',bankName: 'NBU',          currency: 'UZS', accountNumber: '20208000205170633001', balance: 1_240_000_000, reserved: 180_000_000, accountType: 'project', isActive: true },
];

const DEMO_PAYMENTS: Partial<PaymentRequest>[] = [
  { id: 'prq1', prqNumber: 'PRQ-2025-0015', title: 'Аванс 30% — Трубы DN400 (PO-021)',  vendorName: 'ООО МеталлСнаб',       amount:  85_200_000, currency: 'UZS', paymentDate: '2025-03-26', status: 'approved',         paymentType: 'advance',   projectName: 'Газопровод Навои' },
  { id: 'prq2', prqNumber: 'PRQ-2025-0014', title: 'Оплата АВР №5 — Монтаж кровли',     vendorName: 'ООО СтальТрубМонтаж',  amount:  87_400_000, currency: 'UZS', paymentDate: '2025-03-25', status: 'pending_approval', paymentType: 'milestone', projectName: 'КС Мубарек'         },
  { id: 'prq3', prqNumber: 'PRQ-2025-0013', title: 'Оплата оборудования — Turbo GmbH',  vendorName: 'Turbo Equipment GmbH', amount:  47_800, currency: 'USD',    paymentDate: '2025-04-01', status: 'scheduled',        paymentType: 'advance',   projectName: 'Водопровод ККП'     },
  { id: 'prq4', prqNumber: 'PRQ-2025-0012', title: 'Зарплата март 2025',                vendorName: 'Сотрудники',           amount: 420_000_000, currency: 'UZS', paymentDate: '2025-03-31', status: 'approved',         paymentType: 'salary',    projectName: 'Все проекты'        },
  { id: 'prq5', prqNumber: 'PRQ-2025-0011', title: 'НДС 4кв 2025 (ГНК)',               vendorName: 'ГНК Узбекистана',      amount:  98_600_000, currency: 'UZS', paymentDate: '2025-04-05', status: 'scheduled',        paymentType: 'tax',       projectName: 'Все проекты'        },
];

const CASH_FLOW_DATA = [
  { month: 'Янв', inflow: 1850, outflow: 1420 },
  { month: 'Фев', inflow: 2100, outflow: 1680 },
  { month: 'Мар', inflow: 980,  outflow: 1240 },
  { month: 'Апр', inflow: 2340, outflow: 1890 },
  { month: 'Май', inflow: 1760, outflow: 1350 },
  { month: 'Июн', inflow: 2580, outflow: 1740 },
];

const BALANCE_TREND = [
  { date: '01.03', balance: 5800 }, { date: '05.03', balance: 5420 },
  { date: '10.03', balance: 6750 }, { date: '15.03', balance: 6100 },
  { date: '20.03', balance: 5940 }, { date: '25.03', balance: 6382 },
];

const STATUS_CFG: Record<PaymentRequestStatus, { label: string; cls: string }> = {
  draft:            { label: 'Черновик',        cls: 'badge-gray'   },
  pending_approval: { label: 'На согласовании', cls: 'badge-amber'  },
  approved:         { label: 'Утверждено',       cls: 'badge-blue'   },
  rejected:         { label: 'Отклонено',        cls: 'badge-red'    },
  scheduled:        { label: 'Запланировано',    cls: 'badge-violet' },
  paid:             { label: 'Оплачено',          cls: 'badge-green'  },
  cancelled:        { label: 'Отменено',          cls: 'badge-gray'   },
};

const TYPE_LABELS: Record<string, string> = {
  advance: 'Аванс', milestone: 'Этап', final: 'Финал',
  salary: 'Зарплата', tax: 'Налог', overhead: 'Накладные', refund: 'Возврат',
};

const CUSTOM_TOOLTIP = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-xs text-slate-400 mb-2 font-semibold">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="text-sm" style={{ color: p.color }}>
          {p.name === 'inflow' ? '↑ Поступления' : '↓ Расходы'}: {p.value}M UZS
        </p>
      ))}
    </div>
  );
};

export default function TreasuryPage() {
  // Total cash UZS across all accounts
  const totalUZS = DEMO_ACCOUNTS.filter(a => a.currency === 'UZS').reduce((s, a) => s + a.balance, 0);
  const totalUSD = DEMO_ACCOUNTS.filter(a => a.currency === 'USD').reduce((s, a) => s + a.balance, 0);
  const pendingPayments = DEMO_PAYMENTS.filter(p => p.status === 'pending_approval').length;
  const scheduledAmt = DEMO_PAYMENTS.filter(p => ['approved', 'scheduled'].includes(p.status as string) && p.currency === 'UZS').reduce((s, p) => s + (p.amount ?? 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-emerald-400" /> Казначейство
          </h1>
          <p className="text-slate-400 text-sm mt-1">Управление денежными потоками, платёжный календарь</p>
        </div>
        <Link href="/treasury/payments/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Платёжное поручение
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { icon: DollarSign,    label: 'Кэш позиция (UZS)', value: `${(totalUZS / 1_000_000_000).toFixed(2)}B`, sub: 'Все счета в UZS',     color: 'text-emerald-400', bg: 'bg-emerald-500/10', big: true },
          { icon: DollarSign,    label: 'Кэш позиция (USD)', value: `$${totalUSD.toLocaleString('ru-RU')}`,       sub: 'Валютный счёт',      color: 'text-blue-400',    bg: 'bg-blue-500/10'   },
          { icon: Clock,         label: 'На согласовании',   value: pendingPayments,                               sub: 'платёж. поручений',  color: 'text-amber-400',   bg: 'bg-amber-500/10', highlight: pendingPayments > 0 },
          { icon: Calendar,      label: 'К оплате (неделя)', value: `${(scheduledAmt / 1_000_000).toFixed(0)}M`,  sub: 'UZS запланировано',  color: 'text-violet-400',  bg: 'bg-violet-500/10' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('kpi-card', k.highlight && 'border-amber-500/30')}>
              <div className={cn('p-2 rounded-lg w-fit', k.bg)}>
                <Icon className={cn('w-5 h-5', k.color)} />
              </div>
              <p className={cn('font-bold', k.big ? 'text-2xl' : 'text-xl', 'text-slate-900 font-mono')}>{k.value}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{k.label}</p>
              <p className="text-xs text-slate-600">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Cash flow bar chart */}
        <div className="card xl:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="section-title">Cash Flow (млн UZS)</p>
              <p className="section-subtitle">Поступления vs расходы по месяцам</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={CASH_FLOW_DATA} barGap={4} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={35} />
              <Tooltip content={<CUSTOM_TOOLTIP />} />
              <Bar dataKey="inflow"  name="inflow"  fill="#34d399" radius={[4,4,0,0]} />
              <Bar dataKey="outflow" name="outflow" fill="#6366f1" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><span className="w-3 h-3 rounded-sm bg-emerald-400" /> Поступления</div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><span className="w-3 h-3 rounded-sm bg-brand-500" /> Расходы</div>
          </div>
        </div>

        {/* Balance trend */}
        <div className="card xl:col-span-2">
          <div className="mb-4">
            <p className="section-title">Баланс (млрд UZS)</p>
            <p className="section-subtitle">Динамика за март 2025</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={BALANCE_TREND}>
              <defs>
                <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date"    tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} width={30} domain={[5000, 7500]} />
              <Area type="monotone" dataKey="balance" stroke="#34d399" strokeWidth={2} fill="url(#balGrad)" />
              <Tooltip contentStyle={{ background: '#131927', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, color: '#e2e8f0' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bank accounts */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <p className="section-title">Банковские счета</p>
          <button className="btn-ghost text-xs">+ Добавить счёт</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {DEMO_ACCOUNTS.map((acc) => {
            const available = acc.balance - acc.reserved;
            const reservedPct = acc.balance > 0 ? (acc.reserved / acc.balance) * 100 : 0;
            return (
              <div key={acc.id} className="glass p-4 rounded-xl space-y-3">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 leading-tight">{acc.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{acc.bankName}</p>
                  </div>
                  <span className={cn('badge shrink-0 ml-2', acc.currency === 'USD' ? 'badge-blue' : 'badge-green')}>
                    {acc.currency}
                  </span>
                </div>

                <div>
                  <p className="text-[10px] text-slate-600 uppercase tracking-wider mb-0.5">Баланс</p>
                  <p className="text-xl font-bold font-mono text-slate-900">
                    {acc.currency === 'USD'
                      ? `$${acc.balance.toLocaleString('ru-RU')}`
                      : `${(acc.balance / 1_000_000).toFixed(0)}M`}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">Зарезервировано</span>
                    <span className="text-amber-400 font-mono">
                      {acc.currency === 'USD'
                        ? `$${acc.reserved.toLocaleString()}`
                        : `${(acc.reserved / 1_000_000).toFixed(0)}M`}
                    </span>
                  </div>
                  <div className="progress-bar h-1.5">
                    <div className="progress-fill bg-amber-500" style={{ width: `${Math.min(reservedPct, 100)}%` }} />
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">Доступно</span>
                    <span className="text-emerald-400 font-mono">
                      {acc.currency === 'USD'
                        ? `$${available.toLocaleString()}`
                        : `${(available / 1_000_000).toFixed(0)}M`}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] font-mono text-slate-600 truncate">{acc.accountNumber}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment queue */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="section-title">Платёжная очередь</p>
            <p className="section-subtitle">Ближайшие платежи и ожидающие согласования</p>
          </div>
          <Link href="/treasury/payments" className="btn-ghost text-xs">
            Все платежи <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>№ Поручения</th>
                <th>Назначение</th>
                <th>Получатель</th>
                <th>Тип</th>
                <th className="text-right">Сумма</th>
                <th>Дата оплаты</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {DEMO_PAYMENTS.map((p) => {
                const status = STATUS_CFG[p.status as PaymentRequestStatus] ?? { label: p.status, cls: 'badge-gray' };
                const daysUntil = p.paymentDate
                  ? Math.ceil((new Date(p.paymentDate).getTime() - Date.now()) / 86_400_000)
                  : null;
                const isUrgent = daysUntil !== null && daysUntil <= 2;
                return (
                  <tr key={p.id} className="cursor-pointer">
                    <td className="font-mono text-brand-400 text-xs whitespace-nowrap">{p.prqNumber}</td>
                    <td className="max-w-[200px]">
                      <p className="text-sm text-slate-800 truncate">{p.title}</p>
                      <p className="text-[11px] text-slate-400">{p.projectName}</p>
                    </td>
                    <td className="text-xs text-slate-500 max-w-[140px] truncate">{p.vendorName}</td>
                    <td>
                      <span className="badge-gray text-[10px]">
                        {TYPE_LABELS[p.paymentType as string] ?? p.paymentType}
                      </span>
                    </td>
                    <td className="text-right font-mono text-sm whitespace-nowrap">
                      {p.currency === 'USD'
                        ? `$${(p.amount ?? 0).toLocaleString()}`
                        : `${((p.amount ?? 0) / 1_000_000).toFixed(1)}M`}
                      <span className="text-slate-600 text-[10px] ml-0.5">{p.currency}</span>
                    </td>
                    <td className={cn('text-xs whitespace-nowrap', isUrgent ? 'text-amber-400 font-semibold' : 'text-slate-500')}>
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }) : '—'}
                      {isUrgent && daysUntil === 0 && <span className="ml-1 text-[10px] text-red-400">(сегодня!)</span>}
                      {isUrgent && daysUntil === 1 && <span className="ml-1 text-[10px] text-amber-400">(завтра)</span>}
                    </td>
                    <td><span className={cn('badge', status.cls)}>{status.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
