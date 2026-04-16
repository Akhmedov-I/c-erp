'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRight, Check, Building2, Users, BarChart3, FileCheck,
  MapPin, Calendar, DollarSign, User, Briefcase, AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Step = 1 | 2 | 3 | 4;

interface ProjectDraft {
  code: string;
  name: string;
  customerName: string;
  contractValue: string;
  currency: 'USD' | 'EUR' | 'RUB' | 'UZS';
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  pmName: string;
  cfoName: string;
  siteManagerName: string;
  chiefEngineerName: string;
  budgetTemplate: 'blank' | 'pipeline' | 'construction' | 'service';
  budgetByLot: Record<string, string>;
}

const CURRENCIES = ['USD', 'EUR', 'RUB', 'UZS'] as const;

const STEPS = [
  { id: 1 as Step, label: 'Общие сведения', icon: Building2 },
  { id: 2 as Step, label: 'Команда',         icon: Users      },
  { id: 3 as Step, label: 'Бюджет',          icon: BarChart3  },
  { id: 4 as Step, label: 'Подтверждение',   icon: FileCheck  },
];

const BUDGET_TEMPLATES = [
  { id: 'blank'        as const, label: 'Чистый', desc: 'Без предзаполненных статей — начать с нуля' },
  { id: 'pipeline'     as const, label: 'Трубопровод', desc: 'ПД, ТМЦ (трубы, арматура), СМР, USL, ADM' },
  { id: 'construction' as const, label: 'Строительство', desc: 'Гражданское строительство, монтаж' },
  { id: 'service'      as const, label: 'Услуги', desc: 'Сервисный подряд без крупных материалов' },
];

const LOT_LABELS = {
  PD: 'ПД — Проектная документация',
  TMC: 'ТМЦ — Материалы и оборудование',
  USL: 'УСЛ — Услуги и аренда',
  SMR: 'СМР — Строительно-монтажные работы',
  ADM: 'АДМ — Административные расходы',
};

function generateCode(): string {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 999) + 1).padStart(3, '0');
  return `PRJ-${year}-${seq}`;
}

function StepIndicator({ currentStep }: { currentStep: Step }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = currentStep > step.id;
        const active = currentStep === step.id;
        return (
          <div key={step.id} className="flex items-center">
            <div className={cn(
              'flex items-center justify-center w-9 h-9 rounded-full border-2 transition-all',
              done ? 'bg-brand-500 border-brand-500 text-white' :
              active ? 'border-brand-500 text-brand-500 bg-brand-50' :
              'border-slate-200 text-slate-300 bg-white'
            )}>
              {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
            </div>
            <div className={cn('ml-2 mr-4 hidden sm:block', active ? 'text-brand-600 font-semibold' : done ? 'text-slate-500' : 'text-slate-300', 'text-sm')}>
              {step.label}
            </div>
            {idx < STEPS.length - 1 && (
              <div className={cn('w-8 h-px mr-2', currentStep > step.id ? 'bg-brand-400' : 'bg-slate-100')} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function NewProjectPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<ProjectDraft>({
    code: generateCode(),
    name: '', customerName: '', contractValue: '', currency: 'USD',
    startDate: '', endDate: '', location: '', description: '',
    pmName: '', cfoName: '', siteManagerName: '', chiefEngineerName: '',
    budgetTemplate: 'blank',
    budgetByLot: { PD: '', TMC: '', USL: '', SMR: '', ADM: '' },
  });
  const [creating, setCreating] = useState(false);

  function set(field: keyof ProjectDraft, value: any) {
    setDraft(prev => ({ ...prev, [field]: value }));
  }
  function setLot(lot: string, value: string) {
    setDraft(prev => ({ ...prev, budgetByLot: { ...prev.budgetByLot, [lot]: value } }));
  }

  function isStep1Valid() { return draft.name.trim() && draft.customerName.trim() && draft.startDate && draft.endDate; }
  function isStep2Valid() { return draft.pmName.trim(); }

  function handleCreate() {
    setCreating(true);
    // In a real app: save to Firestore here
    setTimeout(() => {
      setCreating(false);
      // Navigate to the new project budget page using a generated id
      const newId = `prj-${Math.random().toString(36).slice(2, 9)}`;
      router.push(`/projects/${newId}/budget`);
    }, 1200);
  }

  const totalLot = Object.values(draft.budgetByLot).reduce((s, v) => s + (Number(v) || 0), 0);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Все проекты
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Новый проект</h1>
        <p className="text-slate-400 text-sm mt-1">Заполните данные для создания проекта в системе</p>
      </div>

      <StepIndicator currentStep={step} />

      {/* ═══ Step 1: General Info ══════════════════════════════════════════ */}
      {step === 1 && (
        <div className="card space-y-5">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-400" /> Общие сведения о проекте
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">Код проекта</label>
              <input className="input-field font-mono" value={draft.code} onChange={e => set('code', e.target.value)} />
            </div>
            <div>
              <label className="label-field">Валюта контракта</label>
              <select className="input-field" value={draft.currency} onChange={e => set('currency', e.target.value)}>
                {CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Наименование проекта *</label>
            <input className="input-field" value={draft.name} onChange={e => set('name', e.target.value)}
              placeholder="Строительство газопровода Навои–Бухара DN400 L=182 км" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">Заказчик *</label>
              <input className="input-field" value={draft.customerName} onChange={e => set('customerName', e.target.value)}
                placeholder="АО «Узтрансгаз»" />
            </div>
            <div>
              <label className="label-field flex items-center gap-1">
                <DollarSign className="w-3 h-3" /> Сумма контракта
              </label>
              <input type="number" className="input-field" value={draft.contractValue} onChange={e => set('contractValue', e.target.value)}
                placeholder="12400000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Дата начала *
              </label>
              <input type="date" className="input-field" value={draft.startDate} onChange={e => set('startDate', e.target.value)} />
            </div>
            <div>
              <label className="label-field flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Дата окончания *
              </label>
              <input type="date" className="input-field" value={draft.endDate} onChange={e => set('endDate', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label-field flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Местоположение
            </label>
            <input className="input-field" value={draft.location} onChange={e => set('location', e.target.value)}
              placeholder="Навоийская обл. — Бухарская обл., Узбекистан" />
          </div>
          <div>
            <label className="label-field">Описание проекта</label>
            <textarea className="input-field resize-none" rows={3} value={draft.description} onChange={e => set('description', e.target.value)}
              placeholder="Краткое описание объекта, технические характеристики, особенности реализации" />
          </div>
        </div>
      )}

      {/* ═══ Step 2: Team ══════════════════════════════════════════════════ */}
      {step === 2 && (
        <div className="card space-y-5">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-400" /> Команда проекта
          </h2>
          <p className="text-sm text-slate-400">Назначьте ответственных лиц. Как минимум укажите руководителя проекта.</p>
          {[
            { field: 'pmName' as keyof ProjectDraft, label: 'Руководитель проекта (PM) *', icon: Briefcase, placeholder: 'Иванов Александр Викторович' },
            { field: 'cfoName' as keyof ProjectDraft, label: 'Финансовый менеджер (CFO)', icon: DollarSign, placeholder: 'Петрова Мария Сергеевна' },
            { field: 'siteManagerName' as keyof ProjectDraft, label: 'Производитель работ (Прораб)', icon: User, placeholder: 'Кузнецов Дмитрий Иванович' },
            { field: 'chiefEngineerName' as keyof ProjectDraft, label: 'Главный инженер', icon: Briefcase, placeholder: 'Юсупов Бахром Камолович' },
          ].map(({ field, label, icon: Icon, placeholder }) => (
            <div key={field}>
              <label className="label-field flex items-center gap-1">
                <Icon className="w-3 h-3" /> {label}
              </label>
              <input className="input-field" value={String(draft[field])} onChange={e => set(field, e.target.value)} placeholder={placeholder} />
            </div>
          ))}
        </div>
      )}

      {/* ═══ Step 3: Budget ══════════════════════════════════════════════ */}
      {step === 3 && (
        <div className="card space-y-5">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-400" /> Первоначальный бюджет
          </h2>
          <div>
            <label className="label-field mb-2">Шаблон бюджета</label>
            <div className="grid grid-cols-2 gap-3">
              {BUDGET_TEMPLATES.map(t => (
                <button key={t.id}
                  onClick={() => set('budgetTemplate', t.id)}
                  className={cn('p-4 rounded-xl border-2 text-left transition-all',
                    draft.budgetTemplate === t.id
                      ? 'border-brand-400 bg-brand-50'
                      : 'border-slate-100 hover:border-slate-200 bg-white'
                  )}>
                  <p className={cn('font-semibold text-sm', draft.budgetTemplate === t.id ? 'text-brand-700' : 'text-slate-700')}>{t.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t pt-4">
            <label className="label-field mb-3">Распределение бюджета по группам (ЛОТ)</label>
            <div className="space-y-3">
              {Object.entries(LOT_LABELS).map(([lot, label]) => (
                <div key={lot} className="flex items-center gap-3">
                  <span className={cn('font-mono text-xs font-bold w-10 text-right',
                    lot === 'SMR' ? 'text-orange-600' : lot === 'TMC' ? 'text-blue-600' : 'text-slate-400'
                  )}>{lot}</span>
                  <span className="text-sm text-slate-600 flex-1">{label.split('—')[1]?.trim()}</span>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-sm font-mono">{draft.currency}</span>
                    <input
                      type="number"
                      value={draft.budgetByLot[lot] ?? ''}
                      onChange={e => setLot(lot, e.target.value)}
                      placeholder="0"
                      className="input-field pl-12 text-right font-mono w-44"
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between border-t pt-3 mt-2">
                <span className="text-sm font-bold text-slate-700">ИТОГО</span>
                <span className="font-mono font-bold text-brand-700 text-lg">
                  {draft.currency} {new Intl.NumberFormat('ru-RU').format(totalLot)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Step 4: Confirm ══════════════════════════════════════════════ */}
      {step === 4 && (
        <div className="card space-y-5">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brand-400" /> Проверьте данные проекта
          </h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              { label: 'Код проекта', value: draft.code },
              { label: 'Наименование', value: draft.name || '—' },
              { label: 'Заказчик', value: draft.customerName || '—' },
              { label: 'Сумма контракта', value: draft.contractValue ? `${draft.currency} ${new Intl.NumberFormat('ru-RU').format(Number(draft.contractValue))}` : '—' },
              { label: 'Сроки', value: draft.startDate && draft.endDate ? `${new Date(draft.startDate).toLocaleDateString('ru-RU')} — ${new Date(draft.endDate).toLocaleDateString('ru-RU')}` : '—' },
              { label: 'Местоположение', value: draft.location || '—' },
              { label: 'PM', value: draft.pmName || '—' },
              { label: 'CFO', value: draft.cfoName || '—' },
              { label: 'Прораб', value: draft.siteManagerName || '—' },
              { label: 'Гл. инженер', value: draft.chiefEngineerName || '—' },
              { label: 'Шаблон бюджета', value: BUDGET_TEMPLATES.find(t => t.id === draft.budgetTemplate)?.label ?? '—' },
              { label: 'Общий бюджет', value: totalLot > 0 ? `${draft.currency} ${new Intl.NumberFormat('ru-RU').format(totalLot)}` : 'Не указан' },
            ].map(item => (
              <div key={item.label} className="flex gap-2">
                <span className="text-slate-400 text-xs min-w-[120px]">{item.label}:</span>
                <span className="text-slate-700 font-medium text-xs">{item.value}</span>
              </div>
            ))}
          </div>
          {!isStep1Valid() && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              Не все обязательные поля заполнены. Вернитесь на шаг 1.
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setStep(s => Math.max(1, s - 1) as Step)}
          disabled={step === 1}
          className={cn('btn-ghost', step === 1 && 'opacity-30 cursor-not-allowed')}>
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        {step < 4 ? (
          <button
            onClick={() => setStep(s => Math.min(4, s + 1) as Step)}
            disabled={(step === 1 && !isStep1Valid()) || (step === 2 && !isStep2Valid())}
            className={cn('btn-primary', ((step === 1 && !isStep1Valid()) || (step === 2 && !isStep2Valid())) && 'opacity-50')}>
            Далее <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleCreate}
            disabled={!isStep1Valid() || creating}
            className="btn-primary px-6">
            {creating ? (
              <span className="flex items-center gap-2 animate-pulse"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Создаём...</span>
            ) : (
              <><Check className="w-4 h-4" /> Создать проект</>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
