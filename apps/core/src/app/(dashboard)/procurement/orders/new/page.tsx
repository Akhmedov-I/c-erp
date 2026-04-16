'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, FileText, Building2, Calendar, CreditCard,
  Package, ShieldCheck, Plus, Trash2, Loader2, Save,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPurchaseOrder, generateDocNumber } from '@/lib/db/procurement';
import { generateApprovalSteps } from '@/lib/approvalEngine';
import toast from 'react-hot-toast';
import type { PurchaseOrder, ProposalLineItem, ProcurementType } from '@/types/procurement';

interface LineItemRow {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: 'UZS' | 'USD' | 'EUR';
}

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Header fields
  const [vendorName, setVendorName] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [prId, setPrId] = useState('');
  const [lotId, setLotId] = useState('');
  const [procurementType, setProcurementType] = useState<ProcurementType>('goods');
  const [currency, setCurrency] = useState<'UZS' | 'USD' | 'EUR'>('UZS');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [advancePercent, setAdvancePercent] = useState(0);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [contractNumber, setContractNumber] = useState('');
  const [isService, setIsService] = useState(false);
  const [statementOfWork, setStatementOfWork] = useState('');
  const [completionDate, setCompletionDate] = useState('');

  // Line items
  const [lineItems, setLineItems] = useState<LineItemRow[]>([
    { id: crypto.randomUUID(), description: '', unit: 'шт', quantity: 1, unitPrice: 0, totalPrice: 0, currency: 'UZS' },
  ]);

  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), description: '', unit: 'шт', quantity: 1, unitPrice: 0, totalPrice: 0, currency: currency },
    ]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((li) => li.id !== id));
  };

  const updateLineItem = (id: string, field: keyof LineItemRow, value: any) => {
    setLineItems((prev) =>
      prev.map((li) => {
        if (li.id !== id) return li;
        const updated = { ...li, [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
          updated.totalPrice = updated.quantity * updated.unitPrice;
        }
        return updated;
      })
    );
  };

  const totalAmount = lineItems.reduce((sum, li) => sum + li.totalPrice, 0);
  const advanceAmount = totalAmount * (advancePercent / 100);

  const handleSave = async () => {
    if (!vendorName.trim() || !projectName.trim()) {
      toast.error('Укажите поставщика и проект');
      return;
    }
    if (lineItems.some((li) => !li.description.trim())) {
      toast.error('Заполните все позиции');
      return;
    }

    setSaving(true);
    try {
      const poNumber = await generateDocNumber('PO');
      const approvalWorkflow = await generateApprovalSteps(totalAmount, 'contract');

      const poData: Omit<PurchaseOrder, 'id' | 'createdAt' | 'updatedAt'> = {
        poNumber,
        contractNumber: contractNumber || undefined,
        prId,
        lotId,
        projectId,
        projectName,
        vendorId,
        vendorName,
        procurementType,
        lineItems: lineItems.map((li) => ({
          lineItemId: li.id,
          description: li.description,
          unit: li.unit,
          quantityOffered: li.quantity,
          unitPrice: li.unitPrice,
          totalPrice: li.totalPrice,
          currency: li.currency,
        })),
        totalAmount,
        currency,
        paymentTerms,
        advancePercent,
        advanceAmount,
        deliveryAddress,
        deliveryDate,
        warrantyMonths,
        milestones: [],
        approvalWorkflow,
        status: approvalWorkflow.length > 0 ? 'pending_approval' : 'draft',
        isService,
        statementOfWork: isService ? statementOfWork : undefined,
        completionDate: isService ? completionDate : undefined,
        attachments: [],
      };

      await createPurchaseOrder(poData);
      toast.success(`Заказ ${poNumber} создан`);
      router.push('/procurement/orders');
    } catch (err) {
      console.error(err);
      toast.error('Ошибка при создании заказа');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="btn-ghost shrink-0">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-brand-400" />
            Новый заказ (PO / Договор)
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Создание заказа на закупку с маршрутом согласования
          </p>
        </div>
      </div>

      {/* Vendor & Project */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" /> Контрагент и проект
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Поставщик / Подрядчик *</label>
            <input
              type="text"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="Наименование вендора"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">ИНН / ID вендора</label>
            <input
              type="text"
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              placeholder="ИНН или внутренний ID"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Проект *</label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Название проекта"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Тип закупки</label>
            <select
              value={procurementType}
              onChange={(e) => {
                setProcurementType(e.target.value as ProcurementType);
                setIsService(e.target.value === 'services' || e.target.value === 'works');
              }}
              className="input-field w-full"
            >
              <option value="goods">Товары / МТР</option>
              <option value="equipment">Оборудование</option>
              <option value="services">Услуги / Субподряд</option>
              <option value="works">Строительные работы</option>
            </select>
          </div>
        </div>
      </div>

      {/* Financial terms */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5" /> Финансовые условия
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Валюта</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as any)}
              className="input-field w-full"
            >
              <option value="UZS">UZS — Сум</option>
              <option value="USD">USD — Доллар</option>
              <option value="EUR">EUR — Евро</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Условия оплаты</label>
            <input
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="30 дней после поставки"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Аванс (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={advancePercent}
              onChange={(e) => setAdvancePercent(Number(e.target.value))}
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">№ Договора</label>
            <input
              type="text"
              value={contractNumber}
              onChange={(e) => setContractNumber(e.target.value)}
              placeholder="ДГ-2025-001"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Гарантия (мес.)</label>
            <input
              type="number"
              min={0}
              value={warrantyMonths}
              onChange={(e) => setWarrantyMonths(Number(e.target.value))}
              className="input-field w-full"
            />
          </div>
        </div>
      </div>

      {/* Delivery */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5" /> Сроки и адрес
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Адрес доставки</label>
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Объект, город, адрес"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Дата поставки</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="input-field w-full"
            />
          </div>
        </div>

        {isService && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label className="text-sm text-slate-600 mb-1 block">Дата завершения работ</label>
              <input
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="input-field w-full"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm text-slate-600 mb-1 block">Техническое задание (ТЗ)</label>
              <textarea
                rows={3}
                value={statementOfWork}
                onChange={(e) => setStatementOfWork(e.target.value)}
                placeholder="Краткое описание объёма работ..."
                className="input-field w-full resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Line Items */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Спецификация
          </p>
          <button onClick={addLineItem} className="btn-ghost text-xs">
            <Plus className="w-3.5 h-3.5" /> Добавить позицию
          </button>
        </div>

        <div className="space-y-3">
          {lineItems.map((li, idx) => (
            <div key={li.id} className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-4">
                {idx === 0 && <label className="text-[10px] text-slate-400 uppercase mb-1 block">Наименование</label>}
                <input
                  type="text"
                  value={li.description}
                  onChange={(e) => updateLineItem(li.id, 'description', e.target.value)}
                  placeholder="Описание позиции"
                  className="input-field w-full text-sm"
                />
              </div>
              <div className="col-span-1">
                {idx === 0 && <label className="text-[10px] text-slate-400 uppercase mb-1 block">Ед.</label>}
                <input
                  type="text"
                  value={li.unit}
                  onChange={(e) => updateLineItem(li.id, 'unit', e.target.value)}
                  className="input-field w-full text-sm text-center"
                />
              </div>
              <div className="col-span-2">
                {idx === 0 && <label className="text-[10px] text-slate-400 uppercase mb-1 block">Кол-во</label>}
                <input
                  type="number"
                  min={1}
                  value={li.quantity}
                  onChange={(e) => updateLineItem(li.id, 'quantity', Number(e.target.value))}
                  className="input-field w-full text-sm text-right"
                />
              </div>
              <div className="col-span-2">
                {idx === 0 && <label className="text-[10px] text-slate-400 uppercase mb-1 block">Цена ед.</label>}
                <input
                  type="number"
                  min={0}
                  value={li.unitPrice}
                  onChange={(e) => updateLineItem(li.id, 'unitPrice', Number(e.target.value))}
                  className="input-field w-full text-sm text-right"
                />
              </div>
              <div className="col-span-2">
                {idx === 0 && <label className="text-[10px] text-slate-400 uppercase mb-1 block">Сумма</label>}
                <div className="input-field w-full text-sm text-right bg-slate-50 text-slate-700 font-mono">
                  {li.totalPrice.toLocaleString('ru-RU')}
                </div>
              </div>
              <div className="col-span-1 flex justify-center">
                {idx === 0 && <label className="text-[10px] text-transparent mb-1 block">X</label>}
                <button
                  onClick={() => removeLineItem(li.id)}
                  className="btn-ghost text-slate-400 hover:text-red-400 p-1.5"
                  disabled={lineItems.length <= 1}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-slate-200 pt-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Итого:</span>
            <span className="font-mono font-bold text-lg text-slate-900">
              {totalAmount.toLocaleString('ru-RU')} {currency}
            </span>
          </div>
          {advancePercent > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Аванс ({advancePercent}%):</span>
              <span className="font-mono text-slate-700">
                {advanceAmount.toLocaleString('ru-RU')} {currency}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Link href="/procurement/orders" className="btn-secondary">
          Отмена
        </Link>
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Создать заказ и отправить на согласование
          </button>
        </div>
      </div>
    </div>
  );
}
