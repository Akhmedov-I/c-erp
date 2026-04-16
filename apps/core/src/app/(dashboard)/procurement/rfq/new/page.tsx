'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft, Send, Calendar, MapPin, FileText,
  Building2, Plus, Trash2, Loader2, Search, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createRFQ, generateDocNumber } from '@/lib/db/procurement';
import toast from 'react-hot-toast';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Vendor } from '@/types/procurement';

interface VendorEntry {
  id: string;
  vendorId: string;
  vendorName: string;
}

export default function NewRFQPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Header
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lotId, setLotId] = useState('');
  const [prId, setPrId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [submissionDeadline, setSubmissionDeadline] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [warranty, setWarranty] = useState('');

  // Vendor selection
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<VendorEntry[]>([]);
  const [vendorSearch, setVendorSearch] = useState('');
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);

  // Load vendors from Firestore
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'vendors'), where('status', '==', 'approved'), limit(100)),
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Vendor));
        setVendors(data);
      },
      () => setVendors([])
    );
    return unsub;
  }, []);

  const filteredVendors = vendors.filter((v) =>
    (v.legalName.toLowerCase().includes(vendorSearch.toLowerCase()) ||
    v.inn.includes(vendorSearch)) &&
    !selectedVendors.some((sv) => sv.vendorId === v.id)
  );

  const addVendor = (v: Vendor) => {
    setSelectedVendors((prev) => [
      ...prev,
      { id: crypto.randomUUID(), vendorId: v.id, vendorName: v.legalName },
    ]);
    setVendorSearch('');
    setShowVendorDropdown(false);
  };

  const removeVendor = (id: string) => {
    setSelectedVendors((prev) => prev.filter((v) => v.id !== id));
  };

  const handleSave = async () => {
    if (!title.trim()) { toast.error('Укажите название тендера'); return; }
    if (!submissionDeadline) { toast.error('Укажите срок подачи'); return; }
    if (selectedVendors.length === 0) { toast.error('Выберите хотя бы одного поставщика'); return; }

    setSaving(true);
    try {
      const rfqNumber = await generateDocNumber('RFQ');
      await createRFQ({
        rfqNumber,
        lotId,
        prId,
        projectId,
        title,
        description,
        submissionDeadline,
        deliveryDate,
        deliveryAddress,
        paymentTerms,
        warranty: warranty || undefined,
        vendorResponses: selectedVendors.map((v) => ({
          vendorId: v.vendorId,
          vendorName: v.vendorName,
          sentAt: new Date().toISOString(),
        })),
        status: 'sent',
        createdBy: 'admin',
      });
      toast.success(`RFQ ${rfqNumber} создан и разослан ${selectedVendors.length} поставщикам`);
      router.push('/procurement/rfq');
    } catch (err) {
      console.error(err);
      toast.error('Ошибка при создании RFQ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="btn-ghost shrink-0">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-6 h-6 text-blue-400" />
            Новый запрос КП (RFQ)
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Создание и рассылка запроса коммерческих предложений
          </p>
        </div>
      </div>

      {/* General info */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" /> Общая информация
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-sm text-slate-600 mb-1 block">Название тендера *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Закупка трубной продукции для объекта..."
              className="input-field w-full"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-slate-600 mb-1 block">Описание / Техническое задание</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Подробное описание требований к товарам/работам/услугам..."
              className="input-field w-full resize-none"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Связанная заявка (PR ID)</label>
            <input
              type="text"
              value={prId}
              onChange={(e) => setPrId(e.target.value)}
              placeholder="PR-2025-0001"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Лот (LOT ID)</label>
            <input
              type="text"
              value={lotId}
              onChange={(e) => setLotId(e.target.value)}
              placeholder="LOT-2025-0001"
              className="input-field w-full"
            />
          </div>
        </div>
      </div>

      {/* Terms */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" /> Сроки и условия
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Срок подачи КП *</label>
            <input
              type="datetime-local"
              value={submissionDeadline}
              onChange={(e) => setSubmissionDeadline(e.target.value)}
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Требуемая дата поставки</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600 mb-1 block">Гарантия</label>
            <input
              type="text"
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
              placeholder="12 месяцев"
              className="input-field w-full"
            />
          </div>
          <div className="md:col-span-2">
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
            <label className="text-sm text-slate-600 mb-1 block">Условия оплаты</label>
            <input
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="30 дней, аванс 30%"
              className="input-field w-full"
            />
          </div>
        </div>
      </div>

      {/* Vendors */}
      <div className="card space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" /> Поставщики для рассылки *
        </p>

        {/* Search vendors */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={vendorSearch}
            onChange={(e) => {
              setVendorSearch(e.target.value);
              setShowVendorDropdown(true);
            }}
            onFocus={() => setShowVendorDropdown(true)}
            placeholder="Поиск по вендор-листу (название или ИНН)..."
            className="input-field pl-9 w-full"
          />

          {/* Dropdown */}
          {showVendorDropdown && vendorSearch && (
            <div className="absolute z-20 top-full mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {filteredVendors.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-400">Нет совпадений</div>
              ) : (
                filteredVendors.slice(0, 10).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => addVendor(v)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800">{v.legalName}</p>
                      <p className="text-xs text-slate-400">ИНН: {v.inn}</p>
                    </div>
                    <Plus className="w-4 h-4 text-brand-400" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Selected vendors */}
        {selectedVendors.length > 0 && (
          <div className="space-y-2">
            {selectedVendors.map((v, idx) => (
              <div key={v.id} className="flex items-center justify-between px-4 py-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-brand-500/10 text-brand-500 text-xs flex items-center justify-center font-semibold">{idx + 1}</span>
                  <span className="text-sm text-slate-800">{v.vendorName}</span>
                </div>
                <button
                  onClick={() => removeVendor(v.id)}
                  className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <p className="text-xs text-slate-400">Выбрано поставщиков: {selectedVendors.length}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="btn-secondary">
          Отмена
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Создать и разослать RFQ
        </button>
      </div>
    </div>
  );
}
