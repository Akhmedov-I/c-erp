'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Filter, ArrowRight, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribePurchaseRequests } from '@/lib/db/procurement';
import type { PurchaseRequest, PRStatus, ProcurementType } from '@/types/procurement';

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

const TYPE_LABELS: Record<ProcurementType, string> = {
  goods:     'Товары/МТР',
  equipment: 'Оборудование',
  services:  'Услуги',
  works:     'Работы',
};

export default function PRListPage() {
  const [prs, setPRs] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PRStatus | 'all'>('all');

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

  const filteredPRs = prs.filter((pr) => {
    const matchSearch = pr.prNumber.toLowerCase().includes(search.toLowerCase()) ||
                        pr.title.toLowerCase().includes(search.toLowerCase()) ||
                        pr.projectName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || pr.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-orange-400" />
            Заявки на закупку (PR)
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Управление заявками на приобретение ТМЦ и услуг
          </p>
        </div>
        <Link href="/procurement/requests/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Новая заявка
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по номеру, названию или проекту..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 w-full"
          />
        </div>
        <div className="w-full md:w-64 relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PRStatus | 'all')}
            className="input-field pl-9 w-full appearance-none"
          >
            <option value="all">Все статусы</option>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredPRs.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет заявок</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Пока не создано ни одной заявки на закупку, или ни одна заявка не соответствует вашим фильтрам.
            </p>
            {search || statusFilter !== 'all' ? (
              <button onClick={() => { setSearch(''); setStatusFilter('all'); }} className="btn-ghost">
                Сбросить фильтры
              </button>
            ) : (
              <Link href="/procurement/requests/new" className="btn-primary">
                Создать первую заявку
              </Link>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ Заявки</th>
                  <th>Наименование</th>
                  <th>Тип</th>
                  <th>Проект / Отдел</th>
                  <th>Сумма (UZS)</th>
                  <th>Приоритет</th>
                  <th>Статус</th>
                  <th>Ожидается</th>
                </tr>
              </thead>
              <tbody>
                {filteredPRs.map((pr) => {
                  const status = STATUS_CONFIG[pr.status as PRStatus] ?? { label: pr.status, class: 'badge-gray' };
                  const priority = PRIORITY_CONFIG[pr.priority as keyof typeof PRIORITY_CONFIG] ?? { label: pr.priority, class: 'text-slate-500' };
                  return (
                    <tr key={pr.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <Link href={`/procurement/requests/${pr.id}`} className="font-mono text-brand-400 hover:text-brand-300 text-sm">
                          {pr.prNumber}
                        </Link>
                      </td>
                      <td className="max-w-[200px]">
                        <p className="text-sm text-slate-800 truncate group-hover:text-white transition-colors">{pr.title}</p>
                      </td>
                      <td>
                        <span className="text-xs text-slate-500">{TYPE_LABELS[pr.procurementType] ?? pr.procurementType}</span>
                      </td>
                      <td>
                        <p className="text-sm font-medium text-slate-700 max-w-[150px] truncate">{pr.projectName}</p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{pr.departmentName}</p>
                      </td>
                      <td className="font-mono text-sm text-slate-800">
                        {new Intl.NumberFormat('ru-RU').format(pr.estimatedTotal)}
                      </td>
                      <td>
                        <span className={cn('text-xs font-semibold', priority?.class)}>
                          {priority?.label ?? pr.priority}
                        </span>
                      </td>
                      <td><span className={cn('badge', status.class)}>{status.label}</span></td>
                      <td className="text-xs text-slate-400">
                        {new Date(pr.requiredDate).toLocaleDateString('ru-RU')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
