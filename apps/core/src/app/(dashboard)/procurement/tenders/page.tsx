'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Gavel, Send, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeRFQs } from '@/lib/db/procurement';
import type { RFQ } from '@/types/procurement';

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: any }> = {
  draft:     { label: 'Черновик',  class: 'badge-gray',   icon: Clock },
  sent:      { label: 'Разослан', class: 'badge-violet', icon: Send },
  open:      { label: 'Открыт',   class: 'badge-green',  icon: Gavel },
  closed:    { label: 'Закрыт',   class: 'badge-gray',   icon: CheckCircle2 },
  evaluated: { label: 'Оценён',   class: 'badge-blue',   icon: CheckCircle2 },
};

export default function TendersPage() {
  const [tenders, setTenders] = useState<RFQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      // NOTE: Using subscribeRFQs for now as a shared collection, 
      // in production we might filter by processType === 'tender'
      unsub = subscribeRFQs((data) => {
        setTenders(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredTenders = tenders.filter((t) => {
    const matchSearch =
      t.rfqNumber.toLowerCase().includes(search.toLowerCase()) ||
      t.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Gavel className="w-6 h-6 text-amber-500" /> Тендеры
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Управление тендерными процедурами и закупками большого объема
          </p>
        </div>
        <Link href="/procurement/tenders/new" className="btn-primary">
          <Gavel className="w-4 h-4" /> Объявить тендер
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по № тендера или названию..."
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
        ) : filteredTenders.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Gavel className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет тендеров</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Список тендеров пуст или не соответствует фильтрам поиска.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ Тендера</th>
                  <th>Наименование</th>
                  <th>Лот</th>
                  <th>Участников</th>
                  <th>Срок подачи</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filteredTenders.map((t) => {
                  const status = STATUS_CONFIG[t.status] ?? { label: t.status, class: 'badge-gray', icon: Clock };
                  const Icon = status.icon || Clock;
                  const isExpired = new Date(t.submissionDeadline) < new Date() && t.status === 'open';
                  return (
                    <tr key={t.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <Link
                          href={`/procurement/tenders/${t.id}`}
                          className="font-mono text-brand-400 hover:text-brand-300 text-sm"
                        >
                          {t.rfqNumber}
                        </Link>
                      </td>
                      <td className="text-slate-800 text-sm max-w-[250px] truncate">{t.title}</td>
                      <td className="font-mono text-slate-400 text-xs">{t.lotId}</td>
                      <td className="text-slate-700 text-center">{t.vendorResponses?.length || 0}</td>
                      <td>
                        <span className={cn(
                          'text-xs font-medium',
                          isExpired ? 'text-red-400' : 'text-slate-500'
                        )}>
                          {new Date(t.submissionDeadline).toLocaleDateString('ru-RU')}
                          {isExpired && <AlertCircle className="w-3 h-3 inline ml-1 text-red-400" />}
                        </span>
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
