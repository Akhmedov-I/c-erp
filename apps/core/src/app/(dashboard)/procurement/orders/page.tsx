'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, FileText, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { subscribePurchaseOrders } from '@/lib/db/procurement';
import type { PurchaseOrder } from '@/types/procurement';

const STATUS_CONFIG: Record<string, { label: string; class: string; icon: any }> = {
  draft:            { label: 'Черновик',        class: 'badge-gray',  icon: Clock },
  pending_approval: { label: 'На подписании',   class: 'badge-amber', icon: Clock },
  approved:         { label: 'Утвержден',       class: 'badge-blue',  icon: CheckCircle2 },
  active:           { label: 'В исполнении',    class: 'badge-violet',icon: Clock },
  partially_paid:   { label: 'Частично оплачен',class: 'badge-amber', icon: Clock },
  fully_paid:       { label: 'Оплачен',         class: 'badge-blue',  icon: CheckCircle2 },
  closed:           { label: 'Закрыт',          class: 'badge-green', icon: CheckCircle2 },
  terminated:       { label: 'Расторгнут',      class: 'badge-red',   icon: AlertCircle },
};

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | 'all'>('all');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsub = subscribePurchaseOrders((data) => {
        setOrders(data);
        setLoading(false);
      });
    }, 10);
    return () => {
      clearTimeout(timer);
      if (unsub) unsub();
    };
  }, []);

  const filteredOrders = orders.filter((o) => {
    const matchSearch = o.poNumber.toLowerCase().includes(search.toLowerCase()) ||
                        o.vendorName.toLowerCase().includes(search.toLowerCase()) ||
                        o.projectName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-brand-400" />
            Заказы и Договора (PO)
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Управление заказами на закупку (PO) и контрактами с поставщиками
          </p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4" /> Создать PO
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по № PO, вендору или проекту..."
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
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-700 mb-2">Нет активных заказов</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
              Список заказов на закупку (PO) пуст или не соответствует фильтрам.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>№ PO</th>
                  <th>Вендор</th>
                  <th>Проект</th>
                  <th>Сумма</th>
                  <th>Аванс</th>
                  <th>Срок Поставки</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const status = STATUS_CONFIG[order.status] ?? { label: order.status, class: 'badge-gray' };
                  const Icon = status.icon || FileText;
                  return (
                    <tr key={order.id} className="cursor-pointer group hover:bg-slate-50">
                      <td>
                        <Link href={`/procurement/orders/${order.id}`} className="font-mono text-brand-400 hover:text-brand-300 text-sm">
                          {order.poNumber}
                        </Link>
                      </td>
                      <td className="max-w-[200px]">
                        <p className="text-sm font-medium text-slate-800 truncate group-hover:text-white transition-colors">
                          {order.vendorName}
                        </p>
                      </td>
                      <td>
                        <p className="text-sm text-slate-700 truncate">{order.projectName}</p>
                      </td>
                      <td>
                        <p className="font-mono text-sm text-slate-800">
                          {new Intl.NumberFormat('ru-RU').format(order.totalAmount)} {order.currency}
                        </p>
                      </td>
                      <td>
                        <p className="text-sm text-slate-700">{order.advancePercent}%</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {new Intl.NumberFormat('ru-RU').format(order.advanceAmount)} {order.currency}
                        </p>
                      </td>
                      <td>
                        <span className={cn('text-xs font-medium', new Date(order.deliveryDate) < new Date() && order.status !== 'closed' ? 'text-red-400' : 'text-slate-500')}>
                          {new Date(order.deliveryDate).toLocaleDateString('ru-RU')}
                        </span>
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
