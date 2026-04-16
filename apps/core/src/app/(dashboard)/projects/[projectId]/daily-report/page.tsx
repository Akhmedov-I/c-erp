'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, CalendarDays, CloudRain, Sun, Cloud, Wind,
  Thermometer, Users, Truck, Package, ShieldCheck, Plus,
  Trash2, Save, Send, ChevronDown, ChevronRight, Clock,
  CheckCircle2, AlertTriangle, Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  DailyWorkEntry, DailyLaborEntry, DailyEquipmentEntry,
  DailyMaterialEntry, DailyHSEEntry, WeatherCondition, EquipmentDailyStatus,
} from '@/types/project-control';

// ─── Helpers ─────────────────────────────────────────────────
const WEATHER_OPTIONS: { value: WeatherCondition; label: string; icon: any; color: string }[] = [
  { value: 'sunny',   label: 'Ясно',     icon: Sun,       color: 'text-amber-500' },
  { value: 'cloudy',  label: 'Облачно',  icon: Cloud,     color: 'text-slate-400' },
  { value: 'rainy',   label: 'Дождь',    icon: CloudRain, color: 'text-blue-400'  },
  { value: 'windy',   label: 'Ветрено',  icon: Wind,      color: 'text-teal-400'  },
  { value: 'stormy',  label: 'Буря',     icon: AlertTriangle, color: 'text-red-400' },
];

const EQUIP_STATUS: { value: EquipmentDailyStatus; label: string; color: string }[] = [
  { value: 'working',     label: 'Работал',    color: 'text-emerald-600' },
  { value: 'idle',        label: 'Простой',    color: 'text-amber-500'   },
  { value: 'breakdown',   label: 'Поломка',    color: 'text-red-500'     },
  { value: 'maintenance', label: 'ТО/Ремонт',  color: 'text-violet-500'  },
];

const DEMO_WBS = [
  { id: 'wbs-01', code: '4.1', name: 'Земляные работы (разработка траншеи)' },
  { id: 'wbs-02', code: '4.2', name: 'Сварочные работы стыков DN400' },
  { id: 'wbs-03', code: '4.3', name: 'Балластировка и засыпка' },
  { id: 'wbs-04', code: '2.1', name: 'Укладка труб DN400' },
];

const DEMO_LABOR: DailyLaborEntry[] = [
  { role: 'Инженер ПТО',      planned: 2, actual: 2, absent: 0 },
  { role: 'Прораб',           planned: 1, actual: 1, absent: 0 },
  { role: 'Сварщик',          planned: 8, actual: 7, absent: 1 },
  { role: 'Машинист (экскаватор)', planned: 2, actual: 2, absent: 0 },
  { role: 'Водитель',         planned: 3, actual: 2, absent: 1 },
  { role: 'Разнорабочий',     planned: 12, actual: 10, absent: 2 },
];

const DEMO_EQUIPMENT: DailyEquipmentEntry[] = [
  { name: 'Экскаватор Komatsu PC300 — рег. 01',  status: 'working',  workingHours: 7.5, idleHours: 0.5, fuelConsumed: 180 },
  { name: 'Экскаватор Komatsu PC300 — рег. 02',  status: 'working',  workingHours: 8.0, idleHours: 0,   fuelConsumed: 190 },
  { name: 'Кран КС-5575 — 50 тн.',               status: 'idle',     workingHours: 0,   idleHours: 8,   fuelConsumed: 20 },
  { name: 'Трубоукладчик Caterpillar 572R',       status: 'working',  workingHours: 6.5, idleHours: 1.5, fuelConsumed: 150 },
  { name: 'Сварочный агрегат ESAB',               status: 'working',  workingHours: 9,   idleHours: 0,   fuelConsumed: 40 },
];

const DEMO_MATERIALS: DailyMaterialEntry[] = [
  { materialName: 'Труба DN400 ГОСТ 8732', unit: 'м', received: 120, consumed: 95, balance: 25 },
  { materialName: 'Электроды МР-3', unit: 'кг', received: 50, consumed: 42, balance: 8 },
  { materialName: 'Дизельное топливо', unit: 'л', received: 2000, consumed: 580, balance: 1420 },
];

const today = new Date().toISOString().split('T')[0];

// ─── Section wrapper ─────────────────────────────────────────
function Section({ title, icon: Icon, children, defaultOpen = true }: {
  title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden p-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-slate-400" />
          <span className="font-semibold text-slate-800">{title}</span>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
      </button>
      {open && <div className="border-t border-slate-50 px-5 pb-5 pt-4">{children}</div>}
    </div>
  );
}

export default function DailyReportPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [date, setDate] = useState(today);
  const [weather, setWeather] = useState<WeatherCondition>('sunny');
  const [temp, setTemp] = useState(18);
  const [siteOk, setSiteOk] = useState(true);

  const [workEntries, setWorkEntries] = useState<Array<Partial<DailyWorkEntry> & { id: string }>>([
    { id: 'w1', wbsItemId: 'wbs-01', wbsCode: '4.1', description: 'Земляные работы (разработка траншеи)', unit: 'м³', plannedQtyToday: 800, actualQtyToday: 720, plannedQtyTomorrow: 850 },
    { id: 'w2', wbsItemId: 'wbs-02', wbsCode: '4.2', description: 'Сварочные работы стыков DN400', unit: 'стык', plannedQtyToday: 4, actualQtyToday: 3, plannedQtyTomorrow: 5 },
  ]);
  const [labor, setLabor] = useState(DEMO_LABOR);
  const [equipment, setEquipment] = useState(DEMO_EQUIPMENT);
  const [materials, setMaterials] = useState(DEMO_MATERIALS);
  const [hse, setHse] = useState<DailyHSEEntry>({
    incidentOccurred: false,
    toolboxTalkConducted: true,
    inspectionConducted: false,
  });
  const [notes, setNotes] = useState('');

  // Stats
  const totalPresent = labor.reduce((s, l) => s + l.actual, 0);
  const totalAbsent  = labor.reduce((s, l) => s + l.absent, 0);
  const workingEquip = equipment.filter(e => e.status === 'working').length;

  function addWorkEntry() {
    setWorkEntries(prev => [
      ...prev,
      { id: `w${Date.now()}`, wbsCode: '', description: '', unit: 'м³', plannedQtyToday: 0, actualQtyToday: 0, plannedQtyTomorrow: 0 }
    ]);
  }

  function updateWork(id: string, field: string, value: any) {
    setWorkEntries(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  }

  function updateLabor(idx: number, field: keyof DailyLaborEntry, value: any) {
    setLabor(prev => prev.map((l, i) => i === idx ? { ...l, [field]: value } : l));
  }

  function updateEquip(idx: number, field: keyof DailyEquipmentEntry, value: any) {
    setEquipment(prev => prev.map((e, i) => i === idx ? { ...e, [field]: value } : e));
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-amber-500" />
            Ежедневный полевой отчет
          </h1>
          <p className="text-slate-400 text-sm mt-1">Газопровод Навои–Бухара · Прораб: Иванов А.В.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost text-sm"><Save className="w-4 h-4" /> Черновик</button>
          <button className="btn-primary"><Send className="w-4 h-4" /> Отправить отчет</button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Работающих', value: totalPresent, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Отсутствует', value: totalAbsent, icon: Users, color: 'text-red-500', bg: 'bg-red-50' },
          { label: 'Техника работает', value: `${workingEquip}/${equipment.length}`, icon: Truck, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={cn('rounded-xl p-4 border flex items-center gap-3', k.bg)}>
              <Icon className={cn('w-5 h-5', k.color)} />
              <div>
                <p className={cn('text-xl font-bold', k.color)}>{k.value}</p>
                <p className="text-xs text-slate-500">{k.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Section 1: Field Conditions */}
      <Section title="Полевые условия" icon={Thermometer}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="text-xs text-slate-500 block mb-1">Дата отчета</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Температура (°C)</label>
            <input
              type="number"
              value={temp}
              onChange={e => setTemp(Number(e.target.value))}
              className="input-field"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Доступ на площадку</label>
            <div className="flex gap-2 mt-1">
              {[true, false].map(v => (
                <button
                  key={String(v)}
                  onClick={() => setSiteOk(v)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm border transition-colors flex-1',
                    siteOk === v
                      ? v ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                           : 'bg-red-50 border-red-300 text-red-700'
                      : 'border-slate-200 text-slate-400 hover:border-slate-300'
                  )}
                >
                  {v ? 'Открыт' : 'Закрыт'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Погода</label>
            <div className="flex gap-1 flex-wrap mt-1">
              {WEATHER_OPTIONS.map(opt => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setWeather(opt.value)}
                    title={opt.label}
                    className={cn(
                      'p-1.5 rounded-lg border transition-colors',
                      weather === opt.value
                        ? 'bg-amber-50 border-amber-300'
                        : 'border-slate-100 hover:border-slate-200'
                    )}
                  >
                    <Icon className={cn('w-4 h-4', opt.color)} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Section>

      {/* Section 2: Work Progress */}
      <Section title="Прогресс работ" icon={Activity}>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th className="w-20">WBS</th>
                <th>Наименование работ</th>
                <th className="w-16 text-right">Ед.изм.</th>
                <th className="w-24 text-right">План сегодня</th>
                <th className="w-24 text-right">Факт сегодня</th>
                <th className="w-24 text-right">Исполнение %</th>
                <th className="w-24 text-right">План завтра</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {workEntries.map(entry => {
                const pct = entry.plannedQtyToday && entry.actualQtyToday
                  ? Math.round((entry.actualQtyToday / entry.plannedQtyToday) * 100)
                  : 0;
                return (
                  <tr key={entry.id}>
                    <td>
                      <select
                        value={entry.wbsItemId}
                        onChange={e => {
                          const wbs = DEMO_WBS.find(w => w.id === e.target.value);
                          updateWork(entry.id!, 'wbsItemId', e.target.value);
                          if (wbs) {
                            updateWork(entry.id!, 'wbsCode', wbs.code);
                            updateWork(entry.id!, 'description', wbs.name);
                          }
                        }}
                        className="input-field text-xs py-1"
                      >
                        {DEMO_WBS.map(w => <option key={w.id} value={w.id}>{w.code}</option>)}
                      </select>
                    </td>
                    <td>
                      <input
                        value={entry.description}
                        onChange={e => updateWork(entry.id!, 'description', e.target.value)}
                        className="input-field text-xs py-1"
                      />
                    </td>
                    <td className="text-right">
                      <input
                        value={entry.unit}
                        onChange={e => updateWork(entry.id!, 'unit', e.target.value)}
                        className="input-field text-xs py-1 w-16 text-right"
                      />
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        value={entry.plannedQtyToday}
                        onChange={e => updateWork(entry.id!, 'plannedQtyToday', Number(e.target.value))}
                        className="input-field text-xs py-1 w-20 text-right"
                      />
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        value={entry.actualQtyToday}
                        onChange={e => updateWork(entry.id!, 'actualQtyToday', Number(e.target.value))}
                        className={cn(
                          'input-field text-xs py-1 w-20 text-right font-semibold',
                          (entry.actualQtyToday ?? 0) >= (entry.plannedQtyToday ?? 0)
                            ? 'text-emerald-700 bg-emerald-50/50 border-emerald-200'
                            : 'text-amber-700 bg-amber-50/50 border-amber-200'
                        )}
                      />
                    </td>
                    <td className="text-right">
                      <span className={cn(
                        'text-xs font-bold font-mono',
                        pct >= 100 ? 'text-emerald-600' : pct >= 80 ? 'text-amber-500' : 'text-red-500'
                      )}>
                        {pct}%
                      </span>
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        value={entry.plannedQtyTomorrow}
                        onChange={e => updateWork(entry.id!, 'plannedQtyTomorrow', Number(e.target.value))}
                        className="input-field text-xs py-1 w-20 text-right"
                      />
                    </td>
                    <td>
                      <button
                        onClick={() => setWorkEntries(prev => prev.filter(e => e.id !== entry.id))}
                        className="p-1 text-slate-300 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button onClick={addWorkEntry} className="btn-ghost text-xs mt-3">
          <Plus className="w-3 h-3" /> Добавить строку
        </button>
      </Section>

      {/* Section 3: Labor */}
      <Section title="Состав персонала" icon={Users}>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>Должность / Профессия</th>
                <th className="text-center w-24">По плану</th>
                <th className="text-center w-24">Явка (факт)</th>
                <th className="text-center w-24">Отсутствие</th>
                <th className="text-center w-24">Явка %</th>
              </tr>
            </thead>
            <tbody>
              {labor.map((l, idx) => {
                const pct = l.planned > 0 ? Math.round((l.actual / l.planned) * 100) : 100;
                return (
                  <tr key={l.role}>
                    <td className="font-medium text-slate-700">{l.role}</td>
                    <td className="text-center">
                      <input type="number" value={l.planned} onChange={e => updateLabor(idx, 'planned', Number(e.target.value))} className="input-field text-center py-1 w-16 mx-auto" />
                    </td>
                    <td className="text-center">
                      <input type="number" value={l.actual} onChange={e => {
                        updateLabor(idx, 'actual', Number(e.target.value));
                        updateLabor(idx, 'absent', l.planned - Number(e.target.value));
                      }} className="input-field text-center py-1 w-16 mx-auto font-semibold" />
                    </td>
                    <td className="text-center">
                      <span className={cn('font-mono text-sm', l.absent > 0 ? 'text-red-500' : 'text-slate-400')}>
                        {l.absent}
                      </span>
                    </td>
                    <td className="text-center">
                      <span className={cn('text-xs font-bold font-mono', pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-amber-500' : 'text-red-500')}>
                        {pct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
              {/* Totals */}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                <td>ИТОГО</td>
                <td className="text-center">{labor.reduce((s, l) => s + l.planned, 0)}</td>
                <td className="text-center text-emerald-600">{totalPresent}</td>
                <td className="text-center text-red-500">{totalAbsent}</td>
                <td className="text-center">
                  {labor.reduce((s, l) => s + l.planned, 0) > 0
                    ? `${Math.round(totalPresent / labor.reduce((s, l) => s + l.planned, 0) * 100)}%`
                    : '—'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* Section 4: Equipment */}
      <Section title="Техника и механизмы" icon={Truck}>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>Наименование техники</th>
                <th className="w-32">Статус</th>
                <th className="text-right w-24">Раб. часы</th>
                <th className="text-right w-24">Простой ч.</th>
                <th className="text-right w-28">Топливо (л)</th>
              </tr>
            </thead>
            <tbody>
              {equipment.map((eq, idx) => {
                const status = EQUIP_STATUS.find(s => s.value === eq.status)!;
                return (
                  <tr key={eq.name}>
                    <td className="text-sm text-slate-700">{eq.name}</td>
                    <td>
                      <select
                        value={eq.status}
                        onChange={e => updateEquip(idx, 'status', e.target.value)}
                        className={cn('input-field text-xs py-1', status.color)}
                      >
                        {EQUIP_STATUS.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="text-right">
                      <input type="number" step="0.5" value={eq.workingHours} onChange={e => updateEquip(idx, 'workingHours', Number(e.target.value))} className="input-field text-right text-xs py-1 w-20 ml-auto" />
                    </td>
                    <td className="text-right">
                      <input type="number" step="0.5" value={eq.idleHours} onChange={e => updateEquip(idx, 'idleHours', Number(e.target.value))} className="input-field text-right text-xs py-1 w-20 ml-auto" />
                    </td>
                    <td className="text-right">
                      <input type="number" value={eq.fuelConsumed} onChange={e => updateEquip(idx, 'fuelConsumed', Number(e.target.value))} className="input-field text-right text-xs py-1 w-24 ml-auto" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Section 5: Materials */}
      <Section title="Материалы и ТМЦ" icon={Package} defaultOpen={false}>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>Наименование материала</th>
                <th className="text-right w-20">Ед.изм.</th>
                <th className="text-right w-24">Получено</th>
                <th className="text-right w-24">Израсходовано</th>
                <th className="text-right w-24">Остаток</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((m, idx) => (
                <tr key={m.materialName}>
                  <td>{m.materialName}</td>
                  <td className="text-right text-slate-400">{m.unit}</td>
                  <td className="text-right font-mono text-blue-600">{m.received}</td>
                  <td className="text-right font-mono text-slate-700">{m.consumed}</td>
                  <td className="text-right font-mono font-semibold text-emerald-600">{m.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Section 6: HSE */}
      <Section title="HSE / Охрана труда" icon={ShieldCheck} defaultOpen={false}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'toolboxTalkConducted', label: 'Инструктаж проведен', goodValue: true },
            { key: 'inspectionConducted',  label: 'Проверка площадки проведена', goodValue: true },
            { key: 'incidentOccurred',     label: 'Инцидент/несчастный случай', goodValue: false },
          ].map(item => {
            const value = hse[item.key as keyof DailyHSEEntry] as boolean;
            const isGood = value === item.goodValue;
            return (
              <button
                key={item.key}
                onClick={() => setHse(prev => ({ ...prev, [item.key]: !value }))}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all',
                  value
                    ? isGood ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                             : 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-slate-50 border-slate-100 text-slate-400'
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  {value ? (isGood ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />) : <div className="w-4 h-4 rounded border-2 border-slate-200" />}
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
                <p className="text-xs opacity-60">{value ? (isGood ? 'Выполнено ✓' : 'Зафиксировано!') : 'Нажмите для отметки'}</p>
              </button>
            );
          })}
        </div>
        {hse.incidentOccurred && (
          <div className="mt-3">
            <label className="text-xs text-red-500 mb-1 block font-semibold">Описание инцидента *</label>
            <textarea
              value={hse.incidentDescription ?? ''}
              onChange={e => setHse(prev => ({ ...prev, incidentDescription: e.target.value }))}
              rows={3}
              placeholder="Опишите обстоятельства инцидента..."
              className="input-field resize-none border-red-200 focus:border-red-400"
            />
          </div>
        )}
      </Section>

      {/* Notes */}
      <div className="card">
        <label className="text-sm font-semibold text-slate-700 block mb-2">Общие примечания и комментарии</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={3}
          placeholder="Проблемы дня, решения, запросы к руководству..."
          className="input-field resize-none"
        />
      </div>

      {/* Submit bar */}
      <div className="flex justify-end gap-3">
        <button className="btn-ghost"><Save className="w-4 h-4" /> Сохранить черновик</button>
        <button className="btn-primary px-6">
          <Send className="w-4 h-4" /> Отправить отчет за {new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
        </button>
      </div>
    </div>
  );
}
