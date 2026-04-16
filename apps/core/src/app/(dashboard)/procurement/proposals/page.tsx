'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search, Filter, FileText, Building2, Clock, CheckCircle2,
  AlertCircle, DollarSign, Star,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeAllProposals } from '@/lib/db/procurement';
import type { CommercialProposal } from '@/types/procurement';

const COMPLIANCE: Record<string, { label: string; class: string }> = {
  compliant:            { label: 'Соответствует',  class: 'badge-green' },
  partially_compliant:  { label: 'Частично',       class: 'badge-amber' },
  non_compliant:        { label: 'Не соответствует', class: 'badge-red' },
};

export default function ProposalsPage() {
  const [proposals, setProposals] = useState<CommercialProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const unsub = subscribeAllProposals((data) => {
      setProposals(data);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = proposals.filter((p) =>
    p.vendorName.toLowerCase().includes(search.toLowerCase()) ||
    p.proposalNumber.toLowerCase().includes(search.toLowerCase()) ||
    p.rfqId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-violet-400" /> Коммерческие предложения
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Предложения поставщиков по запросам КП (RFQ)
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по поставщику, номеру КП или RFQ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 w-full"
          />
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
              <FileText className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет предложений</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Коммерческие предложения появятся после отправки RFQ поставщикам.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ КП</th>
                  <th>Поставщик</th>
                  <th>RFQ</th>
                  <th className="text-right">Сумма</th>
                  <th>Валюта</th>
                  <th className="text-center">Срок поставки</th>
                  <th>Тех. соответствие</th>
                  <th>Оценка</th>
                  <th>Действительно до</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const compliance = COMPLIANCE[p.technicalCompliance] ?? { label: p.technicalCompliance, class: 'badge-gray' };
                  const isExpired = new Date(p.validUntil) < new Date();
                  return (
                    <tr key={p.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <span className="font-mono text-brand-400 text-sm">{p.proposalNumber}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="text-slate-800 text-sm truncate max-w-[180px]">{p.vendorName}</span>
                        </div>
                      </td>
                      <td className="font-mono text-slate-400 text-xs">{p.rfqId.slice(0, 8)}...</td>
                      <td className="text-right font-mono text-sm text-slate-800 font-semibold">
                        {p.totalAmount.toLocaleString('ru-RU')}
                      </td>
                      <td className="text-slate-500 text-sm">{p.currency}</td>
                      <td className="text-center text-sm text-slate-700">{p.deliveryWeeks} нед.</td>
                      <td>
                        <span className={cn('badge', compliance.class)}>{compliance.label}</span>
                      </td>
                      <td>
                        {p.score ? (
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            <span className="text-sm font-medium text-slate-700">{p.score.total}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td>
                        <span className={cn(
                          'text-xs font-medium',
                          isExpired ? 'text-red-400' : 'text-slate-500'
                        )}>
                          {new Date(p.validUntil).toLocaleDateString('ru-RU')}
                          {isExpired && <AlertCircle className="w-3 h-3 inline ml-1" />}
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
