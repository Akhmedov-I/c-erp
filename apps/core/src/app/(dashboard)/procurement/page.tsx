'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart, Plus, Clock, AlertTriangle, CheckCircle2,
  TrendingDown, Package, ArrowRight, FileText, Truck,
  Users, BarChart3, RefreshCw, Gavel,
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { subscribePurchaseRequests, getPurchaseOrders, getDeliveries } from '@/lib/db/procurement';
import type { PurchaseRequest, PRStatus } from '@/types/procurement';

// ─── Status config ─────────────────────────────────────────
const STATUS_CONFIG: Record<PRStatus, { label: string; class: string }> = {
  draft:                { label: 'Черновик',          class: 'badge-gray'  },
  pending_approval:     { label: 'На согласовании',   class: 'badge-amber' },
  approved:             { label: 'Утверждено',         class: 'badge-blue'  },
  rejected:             { label: 'Отклонено',          class: 'badge-red'   },
  in_tender:            { label: 'Тендер',             class: 'badge-violet'},
  awarded:              { label: 'Победитель выбран',  class: 'badge-blue'  },
  contracted:           { label: 'Законтрактовано',    class: 'badge-green' },
  partially_delivered:  { label: 'Частично поставлено',class: 'badge-amber' },
  delivered:            { label: 'Поставлено',         class: 'badge-green' },
  closed:               { label: 'Закрыто',            class: 'badge-gray'  },
  cancelled:            { label: 'Отменено',           class: 'badge-red'   },
};

const PRIORITY_CONFIG = {
  low:      { label: 'Низкий',    class: 'text-slate-500' },
  medium:   { label: 'Средний',   class: 'text-blue-400'  },
  high:     { label: 'Высокий',   class: 'text-amber-400' },
  critical: { label: 'Критичный', class: 'text-red-400'   },
};

const TYPE_LABELS = {
  goods:     'Товары/МТР',
  equipment: 'Оборудование',
  services:  'Услуги',
  works:     'Работы',
};

// ─── Operational KPIs (replace with real aggregation queries) ─────
const MOCK_KPIS = {
  activeRequests:   14,
  pendingApprovals:  5,
  openRFQs:          3,
  overdueTasks:      2,
  avgCycleTimeDays:  15,
};

export default function ProcurementPage() {
  const [prs, setPRs] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribePurchaseRequests((data) => {
        setPRs(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  // ─── Analytics ─────────────────────────────────────────────
  const stats = {
    total: prs.length,
    new: prs.filter(p => {
      const created = p.createdAt ? (p.createdAt as any).toDate?.() || new Date(p.createdAt as any) : new Date();
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return created > weekAgo;
    }).length,
    closed: prs.filter(p => ['closed', 'delivered'].includes(p.status)).length,
    pending: prs.filter(p => p.status === 'pending_approval').length,
    inTender: prs.filter(p => p.status === 'in_tender').length,
  };

  // Status distribution for the chart/list
  const statusCounts = Object.keys(STATUS_CONFIG).reduce((acc, status) => {
    acc[status as PRStatus] = prs.filter(p => p.status === status).length;
    return acc;
  }, {} as Record<PRStatus, number>);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-orange-400" />
            Дашборд закупок
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Аналитика и мониторинг процесса закупок (Procure-to-Pay)
          </p>
        </div>
        <Link href="/procurement/requests/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Новая заявка
        </Link>
      </div>

      {/* Main Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          { label: 'Всего заявок (PR)',   value: stats.total,      icon: FileText,  color: 'text-brand-500',  bg: 'bg-brand-500/10' },
          { label: 'Новые (7 дней)',      value: stats.new,        icon: Plus,      color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'На согласовании',     value: stats.pending,    icon: Clock,     color: 'text-amber-500',  bg: 'bg-amber-500/10', highlight: stats.pending > 0 },
          { label: 'В тендере / КП',      value: stats.inTender,   icon: Gavel,     color: 'text-violet-500', bg: 'bg-violet-500/10' },
          { label: 'Закрыто / Выполнено', value: stats.closed,     icon: CheckCircle2, color: 'text-blue-500',   bg: 'bg-blue-500/10'  },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('kpi-card', k.highlight && 'border-amber-500/30 shadow-lg shadow-amber-500/5')}>
              <div className={cn('p-2 rounded-lg w-fit', k.bg)}>
                <Icon className={cn('w-5 h-5', k.color)} />
              </div>
              <p className="kpi-value">{k.value}</p>
              <p className="kpi-label">{k.label}</p>
            </div>
          );
        })}
      </div>

      {/* Status Distribution Section */}
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-slate-400" />
          <p className="section-title">Распределение по этапам</p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {(Object.entries(STATUS_CONFIG) as [PRStatus, any][]).map(([status, config]) => {
            const count = statusCounts[status] || 0;
            if (count === 0 && !['pending_approval', 'in_tender', 'approved', 'contracted'].includes(status)) return null;

            return (
              <div key={status} className="flex flex-col gap-1">
                <span className={cn('badge w-fit text-[10px] mb-1', config.class)}>
                  {config.label}
                </span>
                <p className="text-2xl font-bold text-slate-800">{count}</p>
                <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={cn('h-full transition-all duration-500', 
                      status === 'pending_approval' ? 'bg-amber-400' : 
                      status === 'in_tender' ? 'bg-violet-400' :
                      status === 'approved' ? 'bg-blue-400' :
                      status === 'closed' ? 'bg-slate-400' : 'bg-brand-400'
                    )} 
                    style={{ width: stats.total > 0 ? `${(count / stats.total) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick navigation */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Заявки (PR)',        href: '/procurement/requests',  icon: FileText,  count: 14, color: 'text-orange-400', bg: 'bg-orange-500/10' },
          { label: 'Вендор-лист',        href: '/procurement/vendors',   icon: Users,     count: 87, color: 'text-teal-400',   bg: 'bg-teal-500/10'   },
          { label: 'Запросы на КП',      href: '/procurement/rfq',       icon: Package,   count:  3, color: 'text-blue-400',   bg: 'bg-blue-500/10'   },
          { label: 'Тендеры',             href: '/procurement/tenders',   icon: Gavel,     count:  2, color: 'text-amber-500',  bg: 'bg-amber-500/10'  },
          { label: 'Заказы/Контракты',   href: '/procurement/orders',    icon: ShoppingCart, count: 21, color: 'text-brand-400', bg: 'bg-brand-500/10'  },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="card flex items-center gap-3 hover:border-white/10 transition-colors cursor-pointer group"
            >
              <div className={cn('p-2 rounded-lg', item.bg)}>
                <Icon className={cn('w-4 h-4', item.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 group-hover:text-slate-900 truncate transition-colors">
                  {item.label}
                </p>
                <p className={cn('text-xs font-semibold', item.color)}>{item.count} записей</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-slate-500 transition-colors shrink-0" />
            </Link>
          );
        })}
      </div>

      {/* Recent PRs table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="section-title">Последние заявки на закупку</p>
            <p className="section-subtitle">Требующие внимания и недавно созданные</p>
          </div>
          <Link href="/procurement/requests" className="btn-ghost text-xs">
            Все заявки <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : prs.length === 0 ? (
          /* Empty state (no real data yet) — show demo rows */
          <DemoPRTable />
        ) : (
          <PRTable prs={prs.slice(0, 8)} />
        )}
      </div>
    </div>
  );
}

// ─── Demo data for empty state ──────────────────────────────
const DEMO_PRS = [
  { prNumber: 'PR-2025-0014', title: 'Трубы стальные ГОСТ 8732 (DN400)', type: 'goods',    project: 'Газопровод Навои–Бухара', amount: 284_000_000, status: 'pending_approval', priority: 'high',     date: '2025-03-24' },
  { prNumber: 'PR-2025-0013', title: 'Аренда экскаватора Komatsu PC300',  type: 'services', project: 'КС Мубарек',              amount:  48_500_000, status: 'in_tender',        priority: 'medium',   date: '2025-03-22' },
  { prNumber: 'PR-2025-0012', title: 'Запорная арматура (краны, вентили)',type: 'equipment',project: 'Водопровод Каракалпакстан',amount: 112_300_000, status: 'approved',         priority: 'high',     date: '2025-03-20' },
  { prNumber: 'PR-2025-0011', title: 'Монтажные работы металлоконструкций',type:'works',   project: 'КС Мубарек',              amount: 520_000_000, status: 'contracted',       priority: 'critical', date: '2025-03-18' },
  { prNumber: 'PR-2025-0010', title: 'Цемент М400 (200 тонн)',            type: 'goods',    project: 'Водопровод Каракалпакстан',amount:  36_800_000, status: 'delivered',        priority: 'low',      date: '2025-03-15' },
];

function DemoPRTable() {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3 px-1">
        <div className="badge-amber text-[10px]">Демо-данные</div>
        <p className="text-xs text-slate-600">Создайте первую заявку, чтобы увидеть реальные данные</p>
      </div>
      <PRTable prs={DEMO_PRS as any} isDemo />
    </div>
  );
}

function PRTable({ prs, isDemo }: { prs: any[]; isDemo?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="table-base">
        <thead>
          <tr>
            <th>№ Заявки</th>
            <th>Наименование</th>
            <th>Тип</th>
            <th>Проект</th>
            <th>Сумма (UZS)</th>
            <th>Приоритет</th>
            <th>Статус</th>
            <th>Дата</th>
          </tr>
        </thead>
        <tbody>
          {prs.map((pr: any, i) => {
            const status = STATUS_CONFIG[pr.status as PRStatus] ?? { label: pr.status, class: 'badge-gray' };
            const priority = PRIORITY_CONFIG[pr.priority as keyof typeof PRIORITY_CONFIG];
            return (
              <tr key={pr.prNumber ?? i} className={cn('cursor-pointer', isDemo && 'opacity-70')}>
                <td>
                  <Link href={`/procurement/requests/${pr.id ?? pr.prNumber}`} className="font-mono text-brand-400 hover:text-brand-300 text-xs">
                    {pr.prNumber}
                  </Link>
                </td>
                <td className="max-w-[200px]">
                  <p className="text-sm text-slate-800 truncate">{pr.title}</p>
                </td>
                <td>
                  <span className="text-xs text-slate-500">{TYPE_LABELS[pr.procurementType as keyof typeof TYPE_LABELS] ?? pr.type}</span>
                </td>
                <td className="text-xs text-slate-500 max-w-[140px] truncate">{pr.projectName ?? pr.project}</td>
                <td className="font-mono text-sm text-slate-800 whitespace-nowrap">
                  {((pr.estimatedTotal ?? pr.amount) / 1_000_000).toFixed(1)}M
                </td>
                <td>
                  <span className={cn('text-xs font-semibold', priority?.class)}>
                    {priority?.label ?? pr.priority}
                  </span>
                </td>
                <td><span className={cn('badge', status.class)}>{status.label}</span></td>
                <td className="text-xs text-slate-400">
                  {new Date(pr.createdAt ?? pr.date).toLocaleDateString('ru-RU')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
