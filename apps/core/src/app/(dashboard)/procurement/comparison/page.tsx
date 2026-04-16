'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search, Filter, BarChart3, Building2, Clock, CheckCircle2,
  XCircle, Award, TrendingDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeComparisonSheets } from '@/lib/db/procurement';
import type { ComparisonSheet } from '@/types/procurement';

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: any }> = {
  draft:            { label: 'Черновик',       class: 'badge-gray',   icon: Clock },
  pending_approval: { label: 'На согласовании', class: 'badge-amber', icon: Clock },
  approved:         { label: 'Утверждена',     class: 'badge-green',  icon: CheckCircle2 },
  rejected:         { label: 'Отклонена',      class: 'badge-red',    icon: XCircle },
};

export default function ComparisonSheetsPage() {
  const [sheets, setSheets] = useState<ComparisonSheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    const unsub = subscribeComparisonSheets((data) => {
      setSheets(data);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = sheets.filter((cs) => {
    const matchSearch =
      cs.recommendedVendorName.toLowerCase().includes(search.toLowerCase()) ||
      cs.rfqId.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || cs.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400" /> Сравнительные ведомости
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Анализ и выбор оптимального поставщика
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по поставщику или RFQ..."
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
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет ведомостей</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Сравнительные ведомости создаются после получения коммерческих предложений.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>RFQ</th>
                  <th>Лот</th>
                  <th>Предложений</th>
                  <th>Рекомендованный поставщик</th>
                  <th className="text-right">Экономия</th>
                  <th>Обоснование</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cs) => {
                  const status = STATUS_CONFIG[cs.status] ?? { label: cs.status, class: 'badge-gray', icon: Clock };
                  const Icon = status.icon;
                  return (
                    <tr key={cs.id} className="cursor-pointer group hover:bg-slate-50">
                      <td className="font-mono text-brand-400 text-sm">{cs.rfqId.slice(0, 8)}...</td>
                      <td className="font-mono text-slate-400 text-xs">{cs.lotId.slice(0, 8)}...</td>
                      <td className="text-center text-sm text-slate-700">{cs.proposals.length}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-slate-800 text-sm font-medium truncate max-w-[200px]">
                            {cs.recommendedVendorName}
                          </span>
                        </div>
                      </td>
                      <td className="text-right">
                        {cs.savingsPercent > 0 ? (
                          <div className="flex items-center justify-end gap-1">
                            <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="font-mono text-sm text-emerald-600 font-semibold">
                              {cs.savingsPercent.toFixed(1)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="text-slate-500 text-sm max-w-[200px] truncate">
                        {cs.recommendationJustification}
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
