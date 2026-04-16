'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Plus, Trash2, Building2 } from 'lucide-react';
import Link from 'next/link';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Vendor, ProcurementType, VendorBankAccount } from '@/types/procurement';

export default function NewVendorPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    legalName: '',
    tradeName: '',
    inn: '',
    registrationCountry: 'UZ',
    isImporter: false,
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    categories: [] as ProcurementType[]
  });

  const [bankAccounts, setBankAccounts] = useState<Partial<VendorBankAccount>[]>([
    { bankName: '', accountNumber: '', currency: 'UZS' }
  ]);

  const addBankAccount = () => {
    setBankAccounts([...bankAccounts, { bankName: '', accountNumber: '', currency: 'UZS' }]);
  };

  const removeBankAccount = (index: number) => {
    setBankAccounts(bankAccounts.filter((_, i) => i !== index));
  };

  const handleCategoryToggle = (cat: ProcurementType) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.includes(cat) 
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (formData.categories.length === 0) {
        throw new Error('Выберите хотя бы одну категорию поставщика');
      }

      const completedBanks: VendorBankAccount[] = bankAccounts.map((b, i) => {
        if (!b.bankName || !b.accountNumber || !b.currency) {
          throw new Error(`Заполните все данные для банковского счета ${i + 1}`);
        }
        return b as VendorBankAccount;
      });

      const newVendor: Omit<Vendor, 'id'> = {
        legalName: formData.legalName,
        tradeName: formData.tradeName,
        inn: formData.inn,
        registrationCountry: formData.registrationCountry,
        isImporter: formData.isImporter,
        status: 'pending_prequalification',
        categories: formData.categories,
        contactPerson: formData.contactPerson,
        contactEmail: formData.contactEmail,
        contactPhone: formData.contactPhone,
        address: formData.address,
        bankAccounts: completedBanks,
        prequalificationDocuments: [],
        score: {
          qualityScore: 0,
          deliveryScore: 0,
          priceScore: 0,
          totalScore: 0,
          totalOrders: 0,
          onTimeDeliveries: 0,
          ncrs: 0,
          lastUpdated: new Date().toISOString()
        },
        isApproved: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'vendors'), {
        ...newVendor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      router.push('/procurement/vendors');
    } catch (err: any) {
      console.error('Error creating vendor:', err);
      setError(err.message || 'Ошибка регистрации поставщика');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/procurement/vendors" className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500 hover:text-slate-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Регистрация Поставщика
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Добавление нового поставщика в реестр
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm shadow-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Company Details */}
        <div className="card space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Building2 className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-semibold text-slate-800">
              Данные Компании
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Юридическое название *</label>
              <input 
                required 
                type="text" 
                className="input-field w-full" 
                placeholder="OOO Пример Логистик"
                value={formData.legalName}
                onChange={e => setFormData({...formData, legalName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Торговая марка (Бренд)</label>
              <input 
                type="text" 
                className="input-field w-full"
                placeholder="ExLogistics"
                value={formData.tradeName}
                onChange={e => setFormData({...formData, tradeName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">ИНН / STIR *</label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="123456789"
                value={formData.inn}
                onChange={e => setFormData({...formData, inn: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Страна регистрации *</label>
              <select 
                className="input-field w-full"
                value={formData.registrationCountry}
                onChange={e => setFormData({...formData, registrationCountry: e.target.value})}
              >
                <option value="UZ">Узбекистан (UZ)</option>
                <option value="RU">Россия (RU)</option>
                <option value="KZ">Казахстан (KZ)</option>
                <option value="CN">Китай (CN)</option>
                <option value="TR">Турция (TR)</option>
                <option value="DE">Германия (DE)</option>
                <option value="US">США (US)</option>
              </select>
            </div>

            <div className="space-y-2 flex flex-col justify-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                  checked={formData.isImporter}
                  onChange={e => setFormData({...formData, isImporter: e.target.checked})}
                />
                <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                  Иностранный поставщик (Импорт)
                </span>
              </label>
            </div>

            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Юридический адрес *</label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="100000, г. Ташкент, ул. Примерная, 1"
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
              />
            </div>
            
            <div className="space-y-3 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Категории поставок *</label>
              <div className="flex flex-wrap gap-3">
                {[
                  { id: 'goods', label: 'Товары / МТР' },
                  { id: 'services', label: 'Услуги' },
                  { id: 'equipment', label: 'Оборудование' },
                  { id: 'works', label: 'Работы' }
                ].map(cat => (
                  <label key={cat.id} className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                      checked={formData.categories.includes(cat.id as ProcurementType)}
                      onChange={() => handleCategoryToggle(cat.id as ProcurementType)}
                    />
                    <span className="text-sm text-slate-700">{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="card space-y-6">
          <h2 className="text-lg font-semibold text-slate-800 border-b border-slate-100 pb-4">
            Контактные Данные
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Контактное лицо (ФИО) *</label>
              <input 
                required 
                type="text" 
                className="input-field w-full"
                placeholder="Иванов Иван Иванович"
                value={formData.contactPerson}
                onChange={e => setFormData({...formData, contactPerson: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Email *</label>
              <input 
                required 
                type="email" 
                className="input-field w-full"
                placeholder="vendor@example.com"
                value={formData.contactEmail}
                onChange={e => setFormData({...formData, contactEmail: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Телефон *</label>
              <input 
                required 
                type="tel" 
                className="input-field w-full"
                placeholder="+998 90 123 45 67"
                value={formData.contactPhone}
                onChange={e => setFormData({...formData, contactPhone: e.target.value})}
              />
            </div>
          </div>
        </div>

        {/* Bank Accounts */}
        <div className="card space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-800">
              Банковские реквизиты
            </h2>
            <button type="button" onClick={addBankAccount} className="btn-secondary py-1.5 px-3 text-sm">
              <Plus className="w-4 h-4 mr-1" /> Добавить счет
            </button>
          </div>

          <div className="space-y-4">
            {bankAccounts.map((account, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 items-start bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="col-span-12 md:col-span-5 space-y-1">
                  <label className="text-xs font-medium text-slate-500">Банк *</label>
                  <input 
                    required 
                    type="text" 
                    className="input-field w-full text-sm"
                    placeholder="Наименование банка"
                    value={account.bankName}
                    onChange={(e) => {
                      const newArr = [...bankAccounts];
                      newArr[index].bankName = e.target.value;
                      setBankAccounts(newArr);
                    }}
                  />
                </div>
                <div className="col-span-8 md:col-span-4 space-y-1">
                  <label className="text-xs font-medium text-slate-500">Расчетный счет *</label>
                  <input 
                    required 
                    type="text" 
                    className="input-field w-full text-sm"
                    placeholder="2020..."
                    value={account.accountNumber}
                    onChange={(e) => {
                      const newArr = [...bankAccounts];
                      newArr[index].accountNumber = e.target.value;
                      setBankAccounts(newArr);
                    }}
                  />
                </div>
                <div className="col-span-4 md:col-span-2 space-y-1">
                  <label className="text-xs font-medium text-slate-500">Валюта *</label>
                  <select 
                    required 
                    className="input-field w-full text-sm"
                    value={account.currency}
                    onChange={(e) => {
                      const newArr = [...bankAccounts];
                      newArr[index].currency = e.target.value as any;
                      setBankAccounts(newArr);
                    }}
                  >
                    <option value="UZS">UZS</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
                <div className="col-span-12 md:col-span-1 flex justify-end items-center pt-6">
                  <button 
                    type="button" 
                    onClick={() => removeBankAccount(index)}
                    disabled={bankAccounts.length === 1}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4 shadow-none bg-transparent">
          <Link href="/procurement/vendors" className="btn-ghost">
            Отмена
          </Link>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Зарегистрировать Поставщика
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
