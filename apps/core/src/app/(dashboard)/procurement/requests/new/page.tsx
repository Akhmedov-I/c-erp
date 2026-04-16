'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, FileText, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { UomSelect } from '@/components/ui/UomSelect';
import { createPurchaseRequest } from '@/lib/db/procurement';
import { useAuthStore } from '@/store/authStore';
import type { ProcurementType, PRLineItem } from '@/types/procurement';

export default function NewPRPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    procurementType: 'goods' as ProcurementType,
    projectName: '',
    departmentName: '',
    requiredDate: '',
    deliveryAddress: '',
    justification: '',
    priority: 'medium' as const,
  });

  const [lineItems, setLineItems] = useState<Partial<PRLineItem>[]>([
    { description: '', unit: 'шт', quantity: 1, estimatedUnitPrice: 0, technicalSpec: '' },
  ]);

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', unit: 'шт', quantity: 1, estimatedUnitPrice: 0, technicalSpec: '' }]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineItem = (index: number, field: keyof PRLineItem, value: any) => {
    const newItems = [...lineItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setLineItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!user) throw new Error('Пользователь не авторизован');
      if (lineItems.length === 0) throw new Error('Добавьте хотя бы одну позицию');

      const completedLineItems: PRLineItem[] = lineItems.map((item, i) => {
        if (!item.description || !item.quantity) {
          throw new Error(`Заполните все обязательные поля для позиции ${i + 1}`);
        }
        return {
          id: `line-${Date.now()}-${i}`,
          description: item.description,
          unit: item.unit || 'шт',
          quantity: Number(item.quantity),
          estimatedUnitPrice: 0,
          estimatedTotalPrice: 0,
          technicalSpec: item.technicalSpec || '',
        };
      });

      const totalAmount = 0;

      await createPurchaseRequest({
        prNumber: `PR-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
        title: formData.title,
        procurementType: formData.procurementType,
        projectId: 'proj-demo-1', // Mock project ID
        projectName: formData.projectName,
        departmentId: 'dept-demo-1', // Mock department ID
        departmentName: formData.departmentName,
        requesterId: user.uid,
        requesterName: user.email || 'Unknown User',
        requiredDate: new Date(formData.requiredDate).toISOString(),
        deliveryAddress: formData.deliveryAddress,
        lineItems: completedLineItems,
        estimatedTotal: totalAmount,
        justification: formData.justification,
        priority: formData.priority,
        status: 'draft',
        approvalWorkflow: [],
        currentApprovalStep: 0,
        lots: [],
        attachments: []
      });

      router.push('/procurement/requests');
    } catch (err: any) {
      console.error('Error creating PR:', err);
      setError(err.message || 'Ошибка создания заявки');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/procurement/requests" className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Новая заявка на закупку
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Заполните данные для инициации процесса закупки
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Info */}
        <div className="card space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">
              Общая информация
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ROW 1 */}
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-500">Наименование закупки <span className="text-red-500">*</span></label>
              <input 
                required 
                type="text" 
                className="input-field w-full text-lg font-medium" 
                placeholder="Например: Закупка серверного оборудования для ЦОД"
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>

            {/* ROW 2 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Отдел инициатор <span className="text-red-500">*</span></label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="Название отдела"
                value={formData.departmentName}
                onChange={e => setFormData({...formData, departmentName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Проект / Направление <span className="text-red-500">*</span></label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="Название проекта"
                value={formData.projectName}
                onChange={e => setFormData({...formData, projectName: e.target.value})}
              />
            </div>

            {/* ROW 3 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Тип закупки <span className="text-red-500">*</span></label>
              <select 
                className="input-field w-full"
                value={formData.procurementType}
                onChange={e => setFormData({...formData, procurementType: e.target.value as ProcurementType})}
              >
                <option value="goods">Товары / МТР</option>
                <option value="services">Услуги</option>
                <option value="equipment">Оборудование</option>
                <option value="works">Работы</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Приоритет <span className="text-red-500">*</span></label>
              <select 
                className="input-field w-full"
                value={formData.priority}
                onChange={e => setFormData({...formData, priority: e.target.value as any})}
              >
                <option value="low">Низкий (Плановый)</option>
                <option value="medium">Средний</option>
                <option value="high">Высокий (Срочный)</option>
                <option value="critical">Критичный (Аварийный)</option>
              </select>
            </div>

            {/* ROW 4 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Требуемая дата на объекте <span className="text-red-500">*</span></label>
              <input 
                required 
                type="date" 
                className="input-field w-full"
                value={formData.requiredDate}
                onChange={e => setFormData({...formData, requiredDate: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-500">Адрес поставки / оказания услуг <span className="text-red-500">*</span></label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="Укажите точный адрес"
                value={formData.deliveryAddress}
                onChange={e => setFormData({...formData, deliveryAddress: e.target.value})}
              />
            </div>

            {/* ROW 5 */}
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-500">Обоснование закупки <span className="text-red-500">*</span></label>
              <textarea 
                required 
                className="input-field w-full rounded-xl min-h-[100px] py-3 resize-y"
                placeholder="Подробно укажите цель закупки, для чего она необходима, к каким последствиям приведет задержка и т.д."
                value={formData.justification}
                onChange={e => setFormData({...formData, justification: e.target.value})}
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="card space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
                <FileText className="w-4 h-4 text-green-600" />
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Спецификация (Позиции)</h2>
            </div>
            <button type="button" onClick={addLineItem} className="btn-secondary py-1.5 px-3 text-sm">
              <Plus className="w-4 h-4 mr-1" /> Добавить позицию
            </button>
          </div>

          <div className="space-y-3">
            {lineItems.map((item, index) => (
              <div
                key={index}
                className="flex items-end gap-3 bg-white px-5 py-5 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-200 transition-colors group"
              >
                {/* Number badge */}
                <div className="flex-shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-xs font-bold mb-0.5">
                  {index + 1}
                </div>

                {/* Fields — single balanced row */}
                <div className="flex-grow grid grid-cols-12 gap-3">

                  {/* Наименование — 4/12 */}
                  <div className="col-span-4 space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Наименование <span className="text-red-400">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="Название товара, артикул..."
                      value={item.description}
                      onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                    />
                  </div>

                  {/* Тех. характеристики — 4/12 */}
                  <div className="col-span-4 space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Тех. характеристики
                    </label>
                    <input
                      type="text"
                      className="input-field w-full text-sm"
                      placeholder="ГОСТ, ТУ, марка, размер..."
                      value={item.technicalSpec || ''}
                      onChange={(e) => updateLineItem(index, 'technicalSpec', e.target.value)}
                    />
                  </div>

                  {/* Количество — 2/12 */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Кол-во <span className="text-red-400">*</span>
                    </label>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      className="input-field w-full text-sm"
                      placeholder="1"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                    />
                  </div>

                  {/* Ед. изм. — 2/12 */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Ед. изм. <span className="text-red-400">*</span>
                    </label>
                    <UomSelect
                      required
                      value={item.unit || ''}
                      onChange={(val: string) => updateLineItem(index, 'unit', val)}
                      placeholder="шт"
                    />
                  </div>

                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={() => removeLineItem(index)}
                  disabled={lineItems.length === 1}
                  className="flex-shrink-0 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-300 mb-0.5"
                  title="Удалить позицию"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4 pt-4">
          <Link href="/procurement/requests" className="btn-ghost">
            Отмена
          </Link>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Создать Заявку
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
