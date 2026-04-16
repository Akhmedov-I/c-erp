'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Package, Send, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeRFQs } from '@/lib/db/procurement';
import type { RFQ } from '@/types/procurement';

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: any }> = {
  draft:     { label: 'Черновик',  class: 'badge-gray',   icon: Clock },
  sent:      { label: 'Разослан', class: 'badge-violet', icon: Send },
  open:      { label: 'Открыт',   class: 'badge-green',  icon: Package },
  closed:    { label: 'Закрыт',   class: 'badge-gray',   icon: CheckCircle2 },
  evaluated: { label: 'Оценён',   class: 'badge-blue',   icon: CheckCircle2 },
};

export default function RFQPage() {
  const [rfqs, setRFQs] = useState<RFQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribeRFQs((data) => {
        setRFQs(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredRFQs = rfqs.filter((r) => {
    const matchSearch =
      r.rfqNumber.toLowerCase().includes(search.toLowerCase()) ||
      r.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-400" /> Запросы на КП
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Запросы коммерческих предложений от поставщиков (Request for Proposal)
          </p>
        </div>
        <Link href="/procurement/rfq/new" className="btn-primary">
          <Send className="w-4 h-4" /> Создать RFQ
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по № RFQ или названию..."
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
        ) : filteredRFQs.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет RFQ</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Список запросов КП пуст или не соответствует фильтрам поиска.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ RFQ</th>
                  <th>Наименование тендера</th>
                  <th>Лот</th>
                  <th>Вендоров</th>
                  <th>Срок подачи</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filteredRFQs.map((r) => {
                  const status = STATUS_CONFIG[r.status] ?? { label: r.status, class: 'badge-gray', icon: Clock };
                  const Icon = status.icon || Clock;
                  const isExpired = new Date(r.submissionDeadline) < new Date() && r.status === 'open';
                  return (
                    <tr key={r.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <Link
                          href={`/procurement/rfq/${r.id}`}
                          className="font-mono text-brand-400 hover:text-brand-300 text-sm"
                        >
                          {r.rfqNumber}
                        </Link>
                      </td>
                      <td className="text-slate-800 text-sm max-w-[250px] truncate">{r.title}</td>
                      <td className="font-mono text-slate-400 text-xs">{r.lotId}</td>
                      <td className="text-slate-700 text-center">{r.vendorResponses?.length || 0}</td>
                      <td>
                        <span className={cn(
                          'text-xs font-medium',
                          isExpired ? 'text-red-400' : 'text-slate-500'
                        )}>
                          {new Date(r.submissionDeadline).toLocaleDateString('ru-RU')}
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
