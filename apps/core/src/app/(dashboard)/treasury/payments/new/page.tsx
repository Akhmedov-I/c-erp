'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft, ChevronRight, Check, Loader2, AlertCircle,
  Landmark, Link2, DollarSign, Calendar,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPaymentRequest, generatePRQNumber } from '@/lib/db/treasury';
import { generateApprovalSteps } from '@/lib/approvalEngine';
import ApprovalFlow from '@/components/procurement/ApprovalFlow';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

// ─── Mock linked POs ───────────────────────────────────────
const MOCK_POS = [
  { id: 'po_1', poNumber: 'PO-2025-021', title: 'Запорная арматура PN40', vendor: 'Turbo Equipment GmbH', total: 112_300_000, currency: 'UZS', remainingToPay: 78_610_000 },
  { id: 'po_2', poNumber: 'PO-2025-020', title: 'Монтаж металлоконструкций', vendor: 'ООО СтальТрубМонтаж', total: 520_000_000, currency: 'UZS', remainingToPay: 260_000_000 },
  { id: 'po_3', poNumber: 'PO-2025-019', title: 'Трубы Ду400', vendor: 'ООО МеталлСнаб', total: 284_000_000, currency: 'UZS', remainingToPay: 198_800_000 },
];

const MOCK_PROJECTS = [
  { id: 'proj_1', name: 'Газопровод Навои–Бухара' },
  { id: 'proj_2', name: 'КС Мубарек (расширение)' },
  { id: 'proj_3', name: 'Водопровод Каракалпакстан' },
];

const MOCK_ACCOUNTS = [
  { id: 'acc1', name: 'Основной счёт UZS (Asaka Bank)', currency: 'UZS', balance: 4_820_000_000 },
  { id: 'acc2', name: 'Валютный счёт USD (Asaka Bank)', currency: 'USD', balance: 142_500 },
  { id: 'acc4', name: 'Проектный счёт — Газопровод (NBU)', currency: 'UZS', balance: 1_240_000_000 },
];

const PAYMENT_TYPES = [
  { value: 'advance',   label: 'Аванс',           desc: '30–70% предоплата поставщику' },
  { value: 'milestone', label: 'Оплата по акту',  desc: 'После подписания АВР/Ф2/Ф3' },
  { value: 'final',     label: 'Финальный расчёт',desc: 'Закрывающий платёж по контракту' },
  { value: 'salary',    label: 'Зарплата',        desc: 'Выплата заработной платы' },
  { value: 'tax',       label: 'Налоги',          desc: 'НДС, НДФЛ, ЕСП и др.' },
  { value: 'overhead',  label: 'Накладные',       desc: 'Аренда, связь, офисные расходы' },
];

const STEPS = ['Связь с документами', 'Сумма и счёт', 'Детали', 'Согласование'];

interface FormState {
  paymentType: string;
  linkedPOId: string;
  vendorName: string;
  bankName: string;
  accountNumber: string;
  tin: string;
  projectId: string;
  fromAccountId: string;
  currency: 'UZS' | 'USD' | 'EUR';
  amount: number;
  vatRate: number;
  vatAmount: number;
  paymentDate: string;
  purpose: string;
  notes: string;
}

export default function NewPaymentPage() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<FormState>({
    paymentType: 'advance',
    linkedPOId: '',
    vendorName: '',
    bankName: '',
    accountNumber: '',
    tin: '',
    projectId: '',
    fromAccountId: 'acc1',
    currency: 'UZS',
    amount: 0,
    vatRate: 12,
    vatAmount: 0,
    paymentDate: '',
    purpose: '',
    notes: '',
  });

  const totalWithVat = form.amount + form.vatAmount;
  const approvalSteps = generateApprovalSteps(totalWithVat, 'payment');
  const selectedPO = MOCK_POS.find(p => p.id === form.linkedPOId);
  const selectedAccount = MOCK_ACCOUNTS.find(a => a.id === form.fromAccountId);

  const set = (k: keyof FormState, v: any) => setForm(p => ({ ...p, [k]: v }));

  // Auto-fill from linked PO
  const handlePOSelect = (poId: string) => {
    const po = MOCK_POS.find(p => p.id === poId);
    if (po) {
      set('linkedPOId', poId);
      set('vendorName', po.vendor);
      set('currency', po.currency as any);
    } else {
      set('linkedPOId', '');
    }
  };

  // Auto-calc VAT
  const handleAmountChange = (amount: number) => {
    set('amount', amount);
    set('vatAmount', Math.round(amount * (form.vatRate / 100)));
  };

  const isValid = () => {
    if (step === 0) return !!form.paymentType && !!form.vendorName;
    if (step === 1) return form.amount > 0 && !!form.fromAccountId;
    if (step === 2) return !!form.projectId && !!form.paymentDate && !!form.purpose;
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const prqNumber = await generatePRQNumber();
      const project = MOCK_PROJECTS.find(p => p.id === form.projectId);
      const account = MOCK_ACCOUNTS.find(a => a.id === form.fromAccountId);

      await createPaymentRequest({
        prqNumber,
        title: `${PAYMENT_TYPES.find(t => t.value === form.paymentType)?.label} — ${form.vendorName}`,
        paymentType: form.paymentType as any,
        linkedPOId: form.linkedPOId || undefined,
        linkedPONumber: selectedPO?.poNumber,
        vendorId: undefined,
        vendorName: form.vendorName,
        bankDetails: {
          bankName: form.bankName,
          accountNumber: form.accountNumber,
          tin: form.tin || undefined,
        },
        currency: form.currency,
        amount: form.amount,
        vatAmount: form.vatAmount || undefined,
        vatRate: form.vatRate || undefined,
        fromAccountId: form.fromAccountId,
        fromAccountName: account?.name ?? '',
        projectId: form.projectId,
        projectName: project?.name ?? '',
        paymentDate: form.paymentDate,
        purpose: form.purpose,
        notes: form.notes || undefined,
        status: 'pending_approval',
        approvalWorkflow: approvalSteps,
        currentApprovalStep: 0,
        attachments: [],
        requesterId: profile?.uid ?? '',
        requesterName: profile?.displayName ?? '',
      });

      toast.success(`${prqNumber} создано и отправлено на согласование`);
      router.push('/treasury/payments');
    } catch (err) {
      toast.error('Ошибка создания платёжного поручения');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="btn-ghost">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Новое платёжное поручение</h1>
          <p className="text-xs text-slate-400 mt-0.5">Запрос на оплату поставщику или сотрудникам</p>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all',
                i < step  ? 'bg-brand-600 border-brand-600 text-white' :
                i === step ? 'bg-white border-brand-500 text-brand-400' :
                'bg-white border-slate-200 text-slate-600'
              )}>
                {i < step ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </div>
              <p className={cn('text-[10px] mt-1 whitespace-nowrap', i === step ? 'text-brand-400' : 'text-slate-600')}>{s}</p>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn('h-0.5 flex-1 mx-2 mt-[-12px]', i < step ? 'bg-brand-600' : 'bg-slate-100')} />
            )}
          </div>
        ))}
      </div>

      <div className="card space-y-5">
        {/* Step 0 — Link & type */}
        {step === 0 && (
          <div className="space-y-5">
            <p className="section-title">Тип платежа и связанный документ</p>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Тип платежа *</label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => set('paymentType', t.value)}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all hover:border-brand-500/50',
                      form.paymentType === t.value ? 'border-brand-500 bg-brand-500/10' : 'border-slate-200 bg-white'
                    )}
                  >
                    <p className={cn('text-sm font-semibold', form.paymentType === t.value ? 'text-brand-300' : 'text-slate-700')}>
                      {t.label}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Link to PO */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" /> Связать с заказом (PO) — необязательно
              </label>
              <select value={form.linkedPOId} onChange={(e) => handlePOSelect(e.target.value)} className="input">
                <option value="">Без привязки к PO</option>
                {MOCK_POS.map(po => (
                  <option key={po.id} value={po.id}>
                    {po.poNumber} — {po.title} ({po.vendor})
                  </option>
                ))}
              </select>
              {selectedPO && (
                <div className="glass p-3 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-slate-400">Сумма PO:</span><span className="font-mono text-slate-800">{(selectedPO.total / 1_000_000).toFixed(1)}M {selectedPO.currency}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Остаток к оплате:</span><span className="font-mono text-emerald-400">{(selectedPO.remainingToPay / 1_000_000).toFixed(1)}M</span></div>
                </div>
              )}
            </div>

            {/* Vendor */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Получатель (наименование) *</label>
              <input value={form.vendorName} onChange={(e) => set('vendorName', e.target.value)} placeholder="ООО «Название» или ФИО..." className="input" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Банк получателя</label>
                <input value={form.bankName} onChange={(e) => set('bankName', e.target.value)} placeholder="Asaka Bank..." className="input" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Расчётный счёт</label>
                <input value={form.accountNumber} onChange={(e) => set('accountNumber', e.target.value)} placeholder="20208000205..." className="input font-mono" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">ИНН получателя</label>
                <input value={form.tin} onChange={(e) => set('tin', e.target.value)} placeholder="301234567" className="input font-mono" />
              </div>
            </div>
          </div>
        )}

        {/* Step 1 — Amount */}
        {step === 1 && (
          <div className="space-y-5">
            <p className="section-title">Сумма и источник средств</p>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Сумма (без НДС) *</label>
                <input
                  type="number" min="0"
                  value={form.amount || ''}
                  onChange={(e) => handleAmountChange(Number(e.target.value))}
                  placeholder="0"
                  className="input text-right font-mono text-lg"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Валюта</label>
                <select value={form.currency} onChange={(e) => set('currency', e.target.value)} className="input">
                  <option value="UZS">UZS</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Ставка НДС (%)</label>
                <select value={form.vatRate} onChange={(e) => { const r = Number(e.target.value); set('vatRate', r); set('vatAmount', Math.round(form.amount * r / 100)); }} className="input">
                  <option value={0}>0% (без НДС)</option>
                  <option value={12}>12% (стандарт)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">НДС</label>
                <p className="input flex items-center font-mono text-slate-700 bg-white cursor-not-allowed">
                  {form.vatAmount.toLocaleString('ru-RU')}
                </p>
              </div>
            </div>

            <div className="glass p-4 rounded-xl flex justify-between items-center">
              <span className="text-slate-400 text-sm">ИТОГО к оплате:</span>
              <span className="text-2xl font-bold font-mono text-slate-900">
                {totalWithVat > 0
                  ? totalWithVat >= 1_000_000
                    ? `${(totalWithVat / 1_000_000).toFixed(2)}M ${form.currency}`
                    : `${totalWithVat.toLocaleString()} ${form.currency}`
                  : '—'}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Списать со счёта *</label>
              <select value={form.fromAccountId} onChange={(e) => set('fromAccountId', e.target.value)} className="input">
                {MOCK_ACCOUNTS.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name} — {a.currency === 'USD' ? `$${a.balance.toLocaleString()}` : `${(a.balance / 1_000_000).toFixed(0)}M`} доступно
                  </option>
                ))}
              </select>
              {selectedAccount && totalWithVat > 0 && totalWithVat > selectedAccount.balance && (
                <div className="flex items-center gap-2 text-xs text-red-400 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Недостаточно средств на счёте
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2 — Details */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="section-title">Детали платежа</p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Проект *</label>
              <select value={form.projectId} onChange={(e) => set('projectId', e.target.value)} className="input">
                <option value="">Выберите проект...</option>
                {MOCK_PROJECTS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Плановая дата оплаты *</label>
              <input type="date" value={form.paymentDate} onChange={(e) => set('paymentDate', e.target.value)} className="input" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Назначение платежа (для платёжки) *</label>
              <textarea
                rows={2} value={form.purpose}
                onChange={(e) => set('purpose', e.target.value)}
                placeholder="Оплата за поставку труб согласно Договору №__ от __.__.2025, счёт-фактура №..."
                className="input resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Примечание</label>
              <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Дополнительные комментарии..." className="input resize-none" />
            </div>
          </div>
        )}

        {/* Step 3 — Preview */}
        {step === 3 && (
          <div className="space-y-5">
            <p className="section-title">Предпросмотр и подача</p>
            <div className="glass p-4 rounded-xl space-y-2 text-sm">
              {[
                ['Тип', PAYMENT_TYPES.find(t => t.value === form.paymentType)?.label],
                ['Получатель', form.vendorName],
                ['Сумма', `${totalWithVat >= 1_000_000 ? (totalWithVat / 1_000_000).toFixed(2) + 'M' : totalWithVat.toLocaleString()} ${form.currency}`],
                ['VAT', `${form.vatAmount.toLocaleString()} ${form.currency} (${form.vatRate}%)`],
                ['Счёт списания', selectedAccount?.name],
                ['Проект', MOCK_PROJECTS.find(p => p.id === form.projectId)?.name],
                ['Дата оплаты', form.paymentDate],
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between">
                  <span className="text-slate-400">{k}:</span>
                  <span className="font-medium text-slate-800 text-right max-w-[220px] truncate">{v as string}</span>
                </div>
              ))}
            </div>
            <div className="glass p-4 rounded-xl">
              <p className="text-xs text-slate-400 mb-3">Маршрут согласования (сумма {(totalWithVat / 1_000_000).toFixed(1)}M {form.currency}):</p>
              <ApprovalFlow steps={approvalSteps} currentStepIndex={0} />
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0} className="btn-secondary disabled:opacity-30">
          <ChevronLeft className="w-4 h-4" /> Назад
        </button>
        {step < STEPS.length - 1 ? (
          <button onClick={() => setStep(s => s + 1)} disabled={!isValid()} className="btn-primary disabled:opacity-30">
            Далее <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={handleSubmit} disabled={submitting} className="btn-primary">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Отправить на согласование
          </button>
        )}
      </div>
    </div>
  );
}
