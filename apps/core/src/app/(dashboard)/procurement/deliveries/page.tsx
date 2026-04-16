'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Truck, PackageCheck, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribeDeliveries } from '@/lib/db/procurement';
import type { Delivery, DeliveryStatus } from '@/types/procurement';

const STATUS_CONFIG: Record<DeliveryStatus, { label: string; class: string; icon: any }> = {
  scheduled:    { label: 'Запланировано', class: 'badge-gray',   icon: Clock },
  in_transit:   { label: 'В пути',        class: 'badge-blue',   icon: Truck },
  at_customs:   { label: 'На таможне',    class: 'badge-amber',  icon: AlertTriangle },
  arrived:      { label: 'Прибыло',       class: 'badge-violet', icon: PackageCheck },
  inspected:    { label: 'На осмотре',    class: 'badge-amber',  icon: Search },
  accepted:     { label: 'Принято',       class: 'badge-green',  icon: PackageCheck },
  rejected:     { label: 'Отбраковано',   class: 'badge-red',    icon: AlertTriangle },
};

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribeDeliveries((data) => {
        setDeliveries(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredDeliveries = deliveries.filter((d) => {
    const matchSearch = d.deliveryNumber.toLowerCase().includes(search.toLowerCase()) ||
                        d.vendorName.toLowerCase().includes(search.toLowerCase()) ||
                        d.projectId.toLowerCase().includes(search.toLowerCase()) ||
                        (d.trackingNumber && d.trackingNumber.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-6 h-6 text-brand-400" />
            Поставки и Приемка ТМЦ
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Отслеживание логистики и приемка товаров на склад
          </p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4" /> Зарегистрировать поставку
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по № поставки, вендору, трек-номеру..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 w-full"
          />
        </div>
        <div className="w-full md:w-64 relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DeliveryStatus | 'all')}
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
        ) : filteredDeliveries.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Активных поставок нет</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Список поставок пуст или не соответствует фильтрам поиска.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ Поставки</th>
                  <th>Вендор</th>
                  <th>Проект / Склад</th>
                  <th>К-во Позиций</th>
                  <th>Расчетное Прибытие</th>
                  <th>Накладная / ТТН</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeliveries.map((delivery) => {
                  const status = STATUS_CONFIG[delivery.status] ?? { label: delivery.status, class: 'badge-gray' };
                  const Icon = status.icon || Truck;
                  
                  // Calculate total items
                  const totalItems = delivery.deliveryItems.reduce((sum, item) => sum + item.deliveredQty, 0);
                  const isLate = delivery.eta && new Date(delivery.eta) < new Date() && !['arrived', 'inspected', 'accepted'].includes(delivery.status);

                  return (
                    <tr key={delivery.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <Link href={`/procurement/deliveries/${delivery.id}`} className="font-mono text-brand-400 hover:text-brand-300 text-sm flex items-center gap-2">
                          {delivery.deliveryNumber}
                          {isLate && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                        </Link>
                      </td>
                      <td className="max-w-[200px]">
                        <p className="text-sm font-medium text-slate-800 truncate group-hover:text-white transition-colors">
                          {delivery.vendorName}
                        </p>
                      </td>
                      <td>
                        <p className="text-sm text-slate-700 truncate">{delivery.projectId}</p>
                        {delivery.warehouseId && (
                          <p className="text-xs text-slate-400 mt-0.5">В склад: {delivery.warehouseId}</p>
                        )}
                      </td>
                      <td>
                        <p className="font-mono text-sm text-slate-800">{totalItems} ед.</p>
                        <p className="text-xs text-slate-400">{delivery.deliveryItems.length} поз.</p>
                      </td>
                      <td>
                        <span className={cn('text-xs font-medium', isLate ? 'text-amber-400' : 'text-slate-500')}>
                          {delivery.eta ? new Date(delivery.eta).toLocaleDateString('ru-RU') : 'Не указано'}
                        </span>
                      </td>
                      <td>
                        {delivery.trackingNumber ? (
                          <span className="font-mono text-xs text-slate-700">{delivery.trackingNumber}</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td>
                        <div className={cn('badge flex w-max items-center gap-1', status.class)}>
                          <Icon className="w-3 h-3" />
                          {status.label}
                        </div>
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
