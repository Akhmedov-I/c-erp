'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Users, Star, ShieldCheck, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeVendors } from '@/lib/db/procurement';
import type { Vendor, VendorStatus } from '@/types/procurement';

const STATUS_CONFIG: Record<VendorStatus, { label: string; class: string; icon: any }> = {
  active:                     { label: 'Активен',     class: 'badge-green', icon: ShieldCheck },
  pending_prequalification:   { label: 'На проверке', class: 'badge-amber', icon: ShieldAlert },
  suspended:                  { label: 'Приостановлен',class: 'badge-gray',  icon: ShieldAlert },
  blacklisted:                { label: 'В черном списке',class: 'badge-red', icon: undefined   },
};

export default function VendorsListPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VendorStatus | 'all'>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribeVendors((data) => {
        setVendors(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredVendors = vendors.filter((v) => {
    const matchSearch = v.legalName.toLowerCase().includes(search.toLowerCase()) ||
                        v.inn.includes(search) ||
                        (v.tradeName && v.tradeName.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === 'all' || v.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-400" />
            База Поставщиков (Вендоров)
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Реестр квалифицированных поставщиков и подрядчиков
          </p>
        </div>
        <Link href="/procurement/vendors/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Добавить поставщика
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по названию или ИНН..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 w-full"
          />
        </div>
        <div className="w-full md:w-64 relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as VendorStatus | 'all')}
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
        ) : filteredVendors.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет поставщиков</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Реестр поставщиков пуст, либо ни один поставщик не соответствует вашим фильтрам поиска.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Наименование / ИНН</th>
                  <th>Категории</th>
                  <th>Рейтинг</th>
                  <th>Контакты</th>
                  <th>Статус</th>
                  <th>Предквалификация</th>
                </tr>
              </thead>
              <tbody>
                {filteredVendors.map((vendor) => {
                  const status = STATUS_CONFIG[vendor.status] ?? { label: vendor.status, class: 'badge-gray' };
                  const scoreColor = vendor.score?.totalScore >= 80 ? 'text-green-400' :
                                     vendor.score?.totalScore >= 60 ? 'text-amber-400' : 'text-red-400';
                  return (
                    <tr key={vendor.id} className="cursor-pointer group hover:bg-slate-50">
                      <td className="max-w-[250px]">
                        <p className="text-sm font-medium text-slate-800 truncate group-hover:text-white transition-colors">
                          {vendor.legalName}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">ИНН: {vendor.inn} • {vendor.registrationCountry}</p>
                      </td>
                      <td className="max-w-[150px]">
                        <div className="flex flex-wrap gap-1">
                          {vendor.categories?.slice(0, 2).map((cat) => (
                            <span key={cat} className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {cat}
                            </span>
                          ))}
                          {vendor.categories?.length > 2 && (
                            <span className="text-[10px] font-semibold text-slate-400">+{vendor.categories.length - 2}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Star className={cn("w-4 h-4 fill-current", scoreColor)} />
                          <span className={cn("font-mono text-sm font-medium", scoreColor)}>
                            {vendor.score?.totalScore || 0}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">Заказов: {vendor.score?.totalOrders || 0}</p>
                      </td>
                      <td>
                        <p className="text-sm text-slate-700">{vendor.contactPerson}</p>
                        <p className="text-xs text-slate-400">{vendor.contactPhone}</p>
                      </td>
                      <td>
                        <span className={cn('badge', status.class)}>{status.label}</span>
                      </td>
                      <td>
                        {vendor.isApproved ? (
                          <div className="flex items-center gap-1.5 text-green-400 text-xs">
                            <ShieldCheck className="w-4 h-4" /> Допущен
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-amber-500 text-xs">
                            <ShieldAlert className="w-4 h-4" /> На проверке СБ
                          </div>
                        )}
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
