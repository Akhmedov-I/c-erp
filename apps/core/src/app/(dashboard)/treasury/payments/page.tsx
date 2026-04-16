'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Landmark, ArrowRight, Clock, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaymentRequest, PaymentRequestStatus } from '@/types/treasury';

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

const DEMO_PAYMENTS: Partial<PaymentRequest>[] = [
  { id: 'prq1',  prqNumber: 'PRQ-2025-0015', title: 'Аванс 30% — Трубы DN400 (PO-021)',       vendorName: 'ООО МеталлСнаб',        amount:  85_200_000, currency: 'UZS', paymentDate: '2025-03-26', status: 'approved',         paymentType: 'advance',   projectName: 'Газопровод Навои' },
  { id: 'prq2',  prqNumber: 'PRQ-2025-0014', title: 'Оплата АВР №5 — Монтаж кровли',          vendorName: 'ООО СтальТрубМонтаж',   amount:  87_400_000, currency: 'UZS', paymentDate: '2025-03-25', status: 'pending_approval', paymentType: 'milestone', projectName: 'КС Мубарек'         },
  { id: 'prq3',  prqNumber: 'PRQ-2025-0013', title: 'Оплата оборудования — Turbo GmbH',        vendorName: 'Turbo Equipment GmbH',  amount:     47_800,  currency: 'USD', paymentDate: '2025-04-01', status: 'scheduled',        paymentType: 'advance',   projectName: 'Водопровод ККП'     },
  { id: 'prq4',  prqNumber: 'PRQ-2025-0012', title: 'Зарплата март 2025',                      vendorName: 'Сотрудники',            amount: 420_000_000, currency: 'UZS', paymentDate: '2025-03-31', status: 'approved',         paymentType: 'salary',    projectName: 'Все проекты'        },
  { id: 'prq5',  prqNumber: 'PRQ-2025-0011', title: 'НДС 4кв 2025 (ГНК)',                     vendorName: 'ГНК Узбекистана',       amount:  98_600_000, currency: 'UZS', paymentDate: '2025-04-05', status: 'scheduled',        paymentType: 'tax',       projectName: 'Все проекты'        },
  { id: 'prq6',  prqNumber: 'PRQ-2025-0010', title: 'Аренда оргтехники и офиса (март)',        vendorName: 'ООО БизнесПлаза',       amount:  12_500_000, currency: 'UZS', paymentDate: '2025-03-28', status: 'draft',            paymentType: 'overhead',  projectName: 'Всегда'             },
  { id: 'prq7',  prqNumber: 'PRQ-2025-0009', title: 'Финальный расчёт — Арматурные работы',   vendorName: 'Sinopec Engineering',   amount: 240_000_000, currency: 'UZS', paymentDate: '2025-03-15', status: 'paid',             paymentType: 'final',     projectName: 'КС Мубарек'         },
];

const ALL_STATUSES = Object.keys(STATUS_CFG) as PaymentRequestStatus[];

export default function PaymentsListPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentRequestStatus | ''>('');

  const filtered = DEMO_PAYMENTS.filter((p) => {
    const matchSearch = !search ||
      (p.title ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.vendorName ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.prqNumber ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const pendingCount = DEMO_PAYMENTS.filter(p => p.status === 'pending_approval').length;
  const approvedCount = DEMO_PAYMENTS.filter(p => p.status === 'approved').length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-emerald-400" /> Платёжные поручения
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {filtered.length} записей
            {pendingCount > 0 && <span className="text-amber-400 ml-2">· {pendingCount} ожидают согласования</span>}
          </p>
        </div>
        <Link href="/treasury/payments/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Новое поручение
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по получателю, названию..."
            className="input pl-9 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="input text-sm py-2 min-w-[180px]"
        >
          <option value="">Все статусы</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_CFG[s].label}</option>
          ))}
        </select>
      </div>

      {/* Quick filter pills */}
      <div className="flex flex-wrap gap-2">
        {(['pending_approval', 'approved', 'scheduled', 'paid'] as PaymentRequestStatus[]).map((s) => {
          const cfg = STATUS_CFG[s];
          const cnt = DEMO_PAYMENTS.filter(p => p.status === s).length;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? '' : s)}
              className={cn(
                'badge cursor-pointer transition-opacity',
                cfg.cls,
                statusFilter === s ? 'opacity-100 ring-1 ring-white/30' : 'opacity-60 hover:opacity-90'
              )}
            >
              {cfg.label} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>№ Поручения</th>
                <th>Назначение</th>
                <th>Получатель</th>
                <th>Тип</th>
                <th>Проект</th>
                <th className="text-right">Сумма</th>
                <th>Плановая дата</th>
                <th>Статус</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const status = STATUS_CFG[p.status as PaymentRequestStatus] ?? { label: p.status, cls: 'badge-gray' };
                const daysUntil = p.paymentDate
                  ? Math.ceil((new Date(p.paymentDate).getTime() - Date.now()) / 86_400_000)
                  : null;
                const isUrgent = daysUntil !== null && daysUntil >= 0 && daysUntil <= 2 && p.status !== 'paid';
                return (
                  <tr key={p.id} className="cursor-pointer">
                    <td className="font-mono text-brand-400 text-xs whitespace-nowrap">{p.prqNumber}</td>
                    <td className="max-w-[180px]">
                      <p className="text-sm text-slate-800 truncate">{p.title}</p>
                    </td>
                    <td className="text-xs text-slate-500 max-w-[140px] truncate">{p.vendorName}</td>
                    <td>
                      <span className="badge-gray text-[10px]">
                        {TYPE_LABELS[p.paymentType as string] ?? p.paymentType}
                      </span>
                    </td>
                    <td className="text-xs text-slate-500 max-w-[120px] truncate">{p.projectName}</td>
                    <td className="text-right font-mono text-sm text-slate-800 whitespace-nowrap">
                      {p.currency === 'USD'
                        ? `$${(p.amount ?? 0).toLocaleString()}`
                        : `${((p.amount ?? 0) / 1_000_000).toFixed(1)}M`}
                      <span className="text-slate-600 text-[10px] ml-0.5">{p.currency}</span>
                    </td>
                    <td className={cn('text-xs whitespace-nowrap', isUrgent ? 'text-amber-400 font-semibold' : 'text-slate-500')}>
                      {p.paymentDate
                        ? new Date(p.paymentDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: '2-digit' })
                        : '—'}
                      {isUrgent && daysUntil === 0 && <span className="block text-[10px] text-red-400">сегодня!</span>}
                      {isUrgent && daysUntil === 1 && <span className="block text-[10px] text-amber-400">завтра</span>}
                    </td>
                    <td><span className={cn('badge', status.cls)}>{status.label}</span></td>
                    <td>
                      <Link href={`/treasury/payments/${p.id}`} className="p-1.5 text-slate-600 hover:text-slate-700 transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </td>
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
