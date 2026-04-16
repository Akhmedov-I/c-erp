'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, CheckCircle2, Clock, XCircle, FileText, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeServiceActs } from '@/lib/db/procurement';
import type { ServiceAct } from '@/types/procurement';

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: any }> = {
  draft:            { label: 'Черновик',         class: 'badge-gray',   icon: Clock },
  submitted:        { label: 'Подан',            class: 'badge-blue',   icon: FileText },
  pending_approval: { label: 'На согласовании', class: 'badge-amber',  icon: Clock },
  approved:         { label: 'Утверждён',        class: 'badge-green',  icon: CheckCircle2 },
  rejected:         { label: 'Отклонён',         class: 'badge-red',    icon: XCircle },
  paid:             { label: 'Оплачен',          class: 'badge-green',  icon: CheckCircle2 },
};

const TYPE_LABELS: Record<string, string> = {
  avr: 'АВР', f2: 'Форма 2', f3: 'Форма 3', f2_f3: 'Ф2+Ф3',
};

export default function ActsPage() {
  const [acts, setActs] = useState<ServiceAct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribeServiceActs((data) => {
        setActs(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredActs = acts.filter((a) => {
    const matchSearch =
      a.actNumber.toLowerCase().includes(search.toLowerCase()) ||
      a.vendorName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" /> Акты выполненных работ
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Приёмка работ и услуг (АВР, Форма 2, Форма 3)
          </p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4" /> Загрузить акт
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по № акта или подрядчику..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 w-full"
          />
        </div>
        <div className="w-full md:w-64 relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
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
        ) : filteredActs.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет актов</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Список актов выполненных работ пуст или не соответствует фильтрам.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ Акта</th>
                  <th>Подрядчик</th>
                  <th>Тип</th>
                  <th>Период</th>
                  <th className="text-right">Сумма</th>
                  <th className="text-right">К выплате</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filteredActs.map((act) => {
                  const status = STATUS_CONFIG[act.status] ?? { label: act.status, class: 'badge-gray', icon: Clock };
                  const Icon = status.icon || Clock;
                  return (
                    <tr key={act.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <span className="font-mono text-brand-400 text-sm">{act.actNumber}</span>
                      </td>
                      <td className="text-slate-700 text-sm max-w-[200px] truncate">{act.vendorName}</td>
                      <td>
                        <span className="badge-gray text-[10px]">{TYPE_LABELS[act.actType] ?? act.actType}</span>
                      </td>
                      <td className="text-slate-500 text-sm">{act.period}</td>
                      <td className="text-right font-mono text-sm text-slate-800">
                        {(act.totalAmount / 1_000_000).toFixed(1)}M
                      </td>
                      <td className="text-right font-mono text-sm text-slate-900 font-semibold">
                        {(act.netPayable / 1_000_000).toFixed(1)}M
                      </td>
                      <td>
                        <span className={cn('badge flex w-max items-center gap-1', status.class)}>
                          <Icon className="w-3 h-3" />
                          {status.label}
                        </span>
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
