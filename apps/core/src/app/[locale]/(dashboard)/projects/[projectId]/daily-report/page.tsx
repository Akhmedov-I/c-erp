'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, CalendarDays, CloudRain, Sun, Cloud, Wind,
  Thermometer, Users, Truck, Package, ShieldCheck, Plus,
  Trash2, Save, Send, CheckCircle2, AlertTriangle, Activity,
  ChevronDown, ChevronRight, Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProject, DailyReport, DailyEquipmentEntry, DailyWorkEntry, DailyLaborEntry, DailyMaterialEntry, DailyHSEEntry } from '@/contexts/ProjectContext';

type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'windy' | 'stormy';
type EquipStatus = 'working' | 'idle' | 'breakdown' | 'maintenance';

const WEATHER_OPTIONS = [
  { value: 'sunny' as WeatherType, label: 'Ясно', icon: Sun, color: 'text-amber-500' },
  { value: 'cloudy' as WeatherType, label: 'Облачно', icon: Cloud, color: 'text-slate-400' },
  { value: 'rainy' as WeatherType, label: 'Дождь', icon: CloudRain, color: 'text-blue-400' },
  { value: 'windy' as WeatherType, label: 'Ветрено', icon: Wind, color: 'text-teal-400' },
  { value: 'stormy' as WeatherType, label: 'Буря', icon: AlertTriangle, color: 'text-red-400' },
];

const EQUIP_STATUS: { value: EquipStatus; label: string; color: string }[] = [
  { value: 'working', label: 'Работал', color: 'text-emerald-600' },
  { value: 'idle', label: 'Простой', color: 'text-amber-500' },
  { value: 'breakdown', label: 'Поломка', color: 'text-red-500' },
  { value: 'maintenance', label: 'ТО/Ремонт', color: 'text-violet-500' },
];

const DEFAULT_LABOR: DailyLaborEntry[] = [
  { role: 'Инженер ПТО', planned: 2, actual: 2 },
  { role: 'Прораб', planned: 1, actual: 1 },
  { role: 'Сварщик', planned: 8, actual: 7 },
  { role: 'Машинист', planned: 2, actual: 2 },
  { role: 'Водитель', planned: 3, actual: 3 },
  { role: 'Разнорабочий', planned: 12, actual: 10 },
];

function genId() { return Math.random().toString(36).slice(2, 9); }

function Section({ title, icon: Icon, children, defaultOpen = true, badge }: {
  title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean; badge?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden p-0">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-slate-400" />
          <span className="font-semibold text-slate-800">{title}</span>
          {badge && <span className="badge badge-gray text-[10px]">{badge}</span>}
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
      </button>
      {open && <div className="border-t border-slate-50 px-5 pb-5 pt-4">{children}</div>}
    </div>
  );
}

export default function DailyReportPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { project, budgetItems, dailyReports, addDailyReport, updateDailyReport, submitDailyReport } = useProject();

  // Which report are we viewing/editing?
  const [activeReportId, setActiveReportId] = useState<string | 'new'>(() => {
    const drafts = dailyReports.filter(r => r.status === 'draft');
    return drafts.length > 0 ? drafts[drafts.length - 1].id : 'new';
  });

  // Local form state for new report
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [temp, setTemp] = useState(18);
  const [siteOk, setSiteOk] = useState(true);
  const [workEntries, setWorkEntries] = useState<Array<Partial<DailyWorkEntry> & { id: string }>>([]);
  const [labor, setLabor] = useState<DailyLaborEntry[]>(DEFAULT_LABOR);
  const [equipment, setEquipment] = useState<DailyEquipmentEntry[]>([
    { id: genId(), name: '', regNumber: '', status: 'working', workingHours: 8, idleHours: 0, fuelConsumed: 0, notes: '' },
  ]);
  const [materials, setMaterials] = useState<DailyMaterialEntry[]>([]);
  const [hse, setHse] = useState<DailyHSEEntry>({ toolboxTalkConducted: false, inspectionConducted: false, incidentOccurred: false });
  const [notes, setNotes] = useState('');

  // Filter budget items for WBS dropdown
  const leafItems = useMemo(() => budgetItems.filter(i => i.level === 2), [budgetItems]);
  const lotCodes = useMemo(() => [...new Set(leafItems.map(i => i.lotCode))], [leafItems]);

  const [selectedLot, setSelectedLot] = useState('');

  function addWorkEntry() {
    setWorkEntries(prev => [...prev, {
      id: genId(), budgetItemId: '', lotCode: undefined, itemCode: '', description: '', unit: 'м³', plannedQty: 0, actualQty: 0, plannedTomorrow: 0,
    }]);
  }

  function updateWork(id: string, field: string, value: any) {
    setWorkEntries(prev => prev.map(e => {
      if (e.id !== id) return e;
      if (field === 'budgetItemId') {
        const item = leafItems.find(i => i.id === value);
        return item
          ? { ...e, budgetItemId: value, lotCode: item.lotCode, itemCode: item.itemCode, description: item.name, unit: item.unit }
          : { ...e, [field]: value };
      }
      return { ...e, [field]: value };
    }));
  }

  function updateEquip(id: string, field: keyof DailyEquipmentEntry, value: any) {
    setEquipment(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  }

  function addEquip() {
    setEquipment(prev => [...prev, { id: genId(), name: '', regNumber: '', status: 'working', workingHours: 8, idleHours: 0, fuelConsumed: 0, notes: '' }]);
  }

  function removeEquip(id: string) {
    setEquipment(prev => prev.filter(e => e.id !== id));
  }

  function addMaterial() {
    setMaterials(prev => [...prev, { id: genId(), materialName: '', unit: 'шт.', received: 0, consumed: 0, balance: 0 }]);
  }

  function updateMaterial(id: string, field: string, value: any) {
    setMaterials(prev => prev.map(m => {
      if (m.id !== id) return m;
      const updated = { ...m, [field]: value };
      if (field === 'received' || field === 'consumed') {
        updated.balance = updated.received - updated.consumed;
      }
      return updated;
    }));
  }

  function updateLabor(idx: number, field: keyof DailyLaborEntry, value: any) {
    setLabor(prev => prev.map((l, i) => {
      if (i !== idx) return l;
      const updated = { ...l, [field]: value };
      return updated;
    }));
  }

  function handleSave(submit = false) {
    const report: Omit<DailyReport, 'id' | 'reportNumber'> = {
      projectId: projectId ?? 'prj-001',
      date, weather, temperature: temp, siteAccessible: siteOk,
      workEntries: workEntries.map(e => ({
        budgetItemId: e.budgetItemId ?? '',
        lotCode: e.lotCode ?? 'SMR',
        itemCode: e.itemCode ?? '',
        description: e.description ?? '',
        unit: e.unit ?? '',
        plannedQty: e.plannedQty ?? 0,
        actualQty: e.actualQty ?? 0,
        plannedTomorrow: e.plannedTomorrow ?? 0,
      })),
      laborEntries: labor,
      equipmentEntries: equipment,
      materialEntries: materials,
      hse, notes,
      status: submit ? 'submitted' : 'draft',
      submittedAt: submit ? new Date().toISOString() : undefined,
    };
    addDailyReport(report);
  }

  const isSubmitted = activeReportId !== 'new'
    ? dailyReports.find(r => r.id === activeReportId)?.status === 'submitted'
    : false;

  const viewedReport = activeReportId !== 'new'
    ? dailyReports.find(r => r.id === activeReportId)
    : null;

  const totalPresent = labor.reduce((s, l) => s + l.actual, 0);
  const totalAbsent = labor.reduce((s, l) => s + (l.planned - l.actual), 0);
  const workingEquip = equipment.filter(e => e.status === 'working').length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-amber-500" /> Ежедневный полевой отчет
          </h1>
          <p className="text-slate-400 text-sm mt-1">{project?.name} · Прораб: {project?.siteManagerName}</p>
        </div>
        <div className="flex flex-col gap-2 items-end">
          {/* Report history navigation */}
          <div className="flex gap-1 flex-wrap">
            {dailyReports.map(r => (
              <button key={r.id}
                onClick={() => setActiveReportId(r.id)}
                className={cn('px-2 py-1 text-[11px] rounded border transition-colors',
                  activeReportId === r.id
                    ? 'bg-amber-100 border-amber-300 text-amber-700 font-bold'
                    : r.status === 'submitted'
                    ? 'border-emerald-100 text-emerald-500 hover:border-emerald-200 bg-emerald-50'
                    : 'border-slate-100 text-slate-400 hover:border-slate-200'
                )}>
                P{String(r.reportNumber).padStart(2, '0')}
              </button>
            ))}
            <button
              onClick={() => setActiveReportId('new')}
              className={cn('px-2 py-1 text-[11px] rounded border transition-colors flex items-center gap-0.5',
                activeReportId === 'new'
                  ? 'bg-brand-100 border-brand-300 text-brand-700 font-bold'
                  : 'border-dashed border-slate-200 text-slate-400 hover:border-brand-300 hover:text-brand-500'
              )}>
              <Plus className="w-2.5 h-2.5" /> Новый
            </button>
          </div>
          {activeReportId === 'new' && (
            <div className="flex gap-2">
              <button onClick={() => handleSave(false)} className="btn-ghost text-sm"><Save className="w-4 h-4" /> Черновик</button>
              <button onClick={() => handleSave(true)} className="btn-primary"><Send className="w-4 h-4" /> Отправить</button>
            </div>
          )}
        </div>
      </div>

      {/* Viewing a submitted report */}
      {viewedReport && (
        <div className={cn('rounded-2xl border-2 p-5', viewedReport.status === 'submitted' ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50')}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {viewedReport.status === 'submitted'
                ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                : <Clock className="w-5 h-5 text-amber-500" />}
              <h3 className="font-semibold text-slate-800">
                Отчет P{String(viewedReport.reportNumber).padStart(2, '0')} — {new Date(viewedReport.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
              </h3>
              <span className={cn('badge', viewedReport.status === 'submitted' ? 'badge-green' : 'badge-amber')}>
                {viewedReport.status === 'submitted' ? 'Утверждён' : 'Черновик'}
              </span>
            </div>
          </div>
          {/* Summary of viewed report */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div><span className="text-slate-500">Погода:</span> <span className="font-medium">{WEATHER_OPTIONS.find(w => w.value === viewedReport.weather)?.label}</span>, {viewedReport.temperature}°C</div>
            <div><span className="text-slate-500">Персонал:</span> <span className="font-medium">{viewedReport.laborEntries.reduce((s, l) => s + l.actual, 0)} чел.</span></div>
            <div><span className="text-slate-500">Работ:</span> <span className="font-medium">{viewedReport.workEntries.length} позиций</span></div>
            <div><span className="text-slate-500">Техника:</span> <span className="font-medium">{viewedReport.equipmentEntries.filter(e => e.status === 'working').length}/{viewedReport.equipmentEntries.length} ед.</span></div>
          </div>
          {viewedReport.workEntries.length > 0 && (
            <div className="mt-3 space-y-1">
              {viewedReport.workEntries.map((w, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="font-mono text-slate-400 text-[10px]">{w.itemCode}</span>
                  <span className="text-slate-700">{w.description}</span>
                  <span className="ml-auto text-slate-500">{w.actualQty}/{w.plannedQty} {w.unit}</span>
                  <span className={cn('font-bold text-xs', w.actualQty >= w.plannedQty ? 'text-emerald-600' : 'text-amber-500')}>
                    {w.plannedQty > 0 ? Math.round((w.actualQty / w.plannedQty) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>
          )}
          {viewedReport.status === 'draft' && (
            <button onClick={() => submitDailyReport(viewedReport.id)} className="btn-primary mt-3"><Send className="w-4 h-4" /> Утвердить этот отчет</button>
          )}
        </div>
      )}

      {/* New report form */}
      {activeReportId === 'new' && (
        <>
          {/* Summary bar */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Работающих', value: totalPresent, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Отсутствует', value: totalAbsent, icon: Users, color: 'text-red-500', bg: 'bg-red-50' },
              { label: 'Техника', value: `${workingEquip}/${equipment.length}`, icon: Truck, color: 'text-blue-600', bg: 'bg-blue-50' },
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

          {/* Field Conditions */}
          <Section title="Полевые условия" icon={Thermometer}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="label-field">Дата отчета</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-field">Температура (°C)</label>
                <input type="number" value={temp} onChange={e => setTemp(Number(e.target.value))} className="input-field" />
              </div>
              <div>
                <label className="label-field">Доступ на площадку</label>
                <div className="flex gap-2 mt-1">
                  {[true, false].map(v => (
                    <button key={String(v)} onClick={() => setSiteOk(v)}
                      className={cn('px-3 py-1.5 rounded-lg text-sm border transition-colors flex-1',
                        siteOk === v
                          ? v ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-red-50 border-red-300 text-red-700'
                          : 'border-slate-200 text-slate-400 hover:border-slate-300'
                      )}>
                      {v ? 'Открыт' : 'Закрыт'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label-field">Погодные условия</label>
                <div className="flex gap-1 flex-wrap mt-1">
                  {WEATHER_OPTIONS.map(opt => {
                    const Icon = opt.icon;
                    return (
                      <button key={opt.value} onClick={() => setWeather(opt.value)} title={opt.label}
                        className={cn('p-1.5 rounded-lg border transition-colors',
                          weather === opt.value ? 'bg-amber-50 border-amber-300' : 'border-slate-100 hover:border-slate-200'
                        )}>
                        <Icon className={cn('w-4 h-4', opt.color)} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Section>

          {/* Work Progress */}
          <Section title="Прогресс работ" icon={Activity} badge={`${workEntries.length} позиций`}>
            <div className="mb-3 flex items-center gap-3">
              <div>
                <label className="label-field">Фильтр по ЛОТу</label>
                <select className="input-field text-sm" value={selectedLot} onChange={e => setSelectedLot(e.target.value)}>
                  <option value="">Все группы</option>
                  {lotCodes.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-full">
                <thead>
                  <tr>
                    <th className="min-w-[220px]">Статья бюджета</th>
                    <th className="text-right w-16">Ед.изм.</th>
                    <th className="text-right w-24">План сегодня</th>
                    <th className="text-right w-24">Факт сегодня</th>
                    <th className="text-right w-20">Исп. %</th>
                    <th className="text-right w-24">План завтра</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {workEntries.map(entry => {
                    const pct = (entry.plannedQty && entry.actualQty)
                      ? Math.round((entry.actualQty / entry.plannedQty) * 100) : 0;
                    const filteredItems = leafItems.filter(i => !selectedLot || i.lotCode === selectedLot);
                    return (
                      <tr key={entry.id}>
                        <td>
                          <select
                            value={entry.budgetItemId}
                            onChange={e => updateWork(entry.id!, 'budgetItemId', e.target.value)}
                            className="input-field text-xs py-1 w-full"
                          >
                            <option value="">— выберите статью —</option>
                            {filteredItems.map(i => (
                              <option key={i.id} value={i.id}>{i.itemCode} {i.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="text-right text-slate-400 text-xs">{entry.unit}</td>
                        <td className="text-right">
                          <input type="number" className="input-field text-xs py-1 w-20 text-right"
                            value={entry.plannedQty ?? ''} onChange={e => updateWork(entry.id!, 'plannedQty', Number(e.target.value))} />
                        </td>
                        <td className="text-right">
                          <input type="number"
                            className={cn('input-field text-xs py-1 w-20 text-right font-semibold',
                              (entry.actualQty ?? 0) >= (entry.plannedQty ?? 0)
                                ? 'text-emerald-700 bg-emerald-50/50 border-emerald-200'
                                : 'text-amber-700 bg-amber-50/50 border-amber-200'
                            )}
                            value={entry.actualQty ?? ''} onChange={e => updateWork(entry.id!, 'actualQty', Number(e.target.value))} />
                        </td>
                        <td className="text-right">
                          <span className={cn('text-xs font-bold font-mono',
                            pct >= 100 ? 'text-emerald-600' : pct >= 80 ? 'text-amber-500' : 'text-red-500'
                          )}>{pct}%</span>
                        </td>
                        <td className="text-right">
                          <input type="number" className="input-field text-xs py-1 w-20 text-right"
                            value={entry.plannedTomorrow ?? ''} onChange={e => updateWork(entry.id!, 'plannedTomorrow', Number(e.target.value))} />
                        </td>
                        <td>
                          <button onClick={() => setWorkEntries(prev => prev.filter(e => e.id !== entry.id))}
                            className="p-1 text-slate-300 hover:text-red-400 transition-colors">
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

          {/* Labor */}
          <Section title="Состав персонала" icon={Users} badge={`${totalPresent} чел.`}>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Должность / Профессия</th>
                    <th className="text-center w-24">По плану</th>
                    <th className="text-center w-24">Явка факт</th>
                    <th className="text-center w-24">Отсутствие</th>
                    <th className="text-center w-20">Явка %</th>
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
                          <input type="number" value={l.actual} onChange={e => updateLabor(idx, 'actual', Math.min(l.planned, Number(e.target.value)))} className="input-field text-center py-1 w-16 mx-auto font-semibold" />
                        </td>
                        <td className="text-center">
                          <span className={cn('font-mono text-sm', (l.planned - l.actual) > 0 ? 'text-red-500' : 'text-slate-400')}>
                            {l.planned - l.actual}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className={cn('text-xs font-bold font-mono', pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-amber-500' : 'text-red-500')}>{pct}%</span>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold border-t-2">
                    <td>ИТОГО</td>
                    <td className="text-center">{labor.reduce((s, l) => s + l.planned, 0)}</td>
                    <td className="text-center text-emerald-600">{totalPresent}</td>
                    <td className="text-center text-red-500">{totalAbsent}</td>
                    <td className="text-center">
                      {labor.reduce((s, l) => s + l.planned, 0) > 0
                        ? `${Math.round((totalPresent / labor.reduce((s, l) => s + l.planned, 0)) * 100)}%`
                        : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          {/* Equipment */}
          <Section title="Техника и механизмы" icon={Truck} badge={`${workingEquip} работает`}>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Наименование техники</th>
                    <th className="w-28">Рег. номер</th>
                    <th className="w-32">Статус</th>
                    <th className="text-right w-24">Раб. ч.</th>
                    <th className="text-right w-24">Простой ч.</th>
                    <th className="text-right w-24">Топливо (л)</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {equipment.map(eq => {
                    const status = EQUIP_STATUS.find(s => s.value === eq.status)!;
                    return (
                      <tr key={eq.id}>
                        <td>
                          <input className="input-field text-xs py-1 w-full"
                            value={eq.name} onChange={e => updateEquip(eq.id, 'name', e.target.value)}
                            placeholder="Экскаватор Komatsu PC300..." />
                        </td>
                        <td>
                          <input className="input-field text-xs py-1"
                            value={eq.regNumber} onChange={e => updateEquip(eq.id, 'regNumber', e.target.value)}
                            placeholder="01 A 234 BC" />
                        </td>
                        <td>
                          <select value={eq.status} onChange={e => updateEquip(eq.id, 'status', e.target.value as EquipStatus)}
                            className={cn('input-field text-xs py-1', status.color)}>
                            {EQUIP_STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                          </select>
                        </td>
                        <td className="text-right">
                          <input type="number" step="0.5" value={eq.workingHours}
                            onChange={e => updateEquip(eq.id, 'workingHours', Number(e.target.value))}
                            className="input-field text-right text-xs py-1 w-20 ml-auto" />
                        </td>
                        <td className="text-right">
                          <input type="number" step="0.5" value={eq.idleHours}
                            onChange={e => updateEquip(eq.id, 'idleHours', Number(e.target.value))}
                            className="input-field text-right text-xs py-1 w-20 ml-auto" />
                        </td>
                        <td className="text-right">
                          <input type="number" value={eq.fuelConsumed}
                            onChange={e => updateEquip(eq.id, 'fuelConsumed', Number(e.target.value))}
                            className="input-field text-right text-xs py-1 w-20 ml-auto" />
                        </td>
                        <td>
                          <button onClick={() => removeEquip(eq.id)} className="p-1 text-slate-300 hover:text-red-400 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button onClick={addEquip} className="btn-ghost text-xs mt-3"><Plus className="w-3 h-3" /> Добавить технику</button>
          </Section>

          {/* Materials */}
          <Section title="Материалы и ТМЦ" icon={Package} defaultOpen={false} badge={`${materials.length} позиций`}>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Наименование материала</th>
                    <th className="w-20 text-right">Ед.изм.</th>
                    <th className="w-24 text-right">Получено</th>
                    <th className="w-24 text-right">Израсходовано</th>
                    <th className="w-24 text-right">Остаток</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {materials.map(m => (
                    <tr key={m.id}>
                      <td><input className="input-field text-xs py-1 w-full" value={m.materialName} onChange={e => updateMaterial(m.id, 'materialName', e.target.value)} placeholder="Труба DN400 ГОСТ 8732" /></td>
                      <td><input className="input-field text-xs py-1 w-20 text-right" value={m.unit} onChange={e => updateMaterial(m.id, 'unit', e.target.value)} /></td>
                      <td><input type="number" className="input-field text-xs py-1 w-20 text-right" value={m.received} onChange={e => updateMaterial(m.id, 'received', Number(e.target.value))} /></td>
                      <td><input type="number" className="input-field text-xs py-1 w-20 text-right" value={m.consumed} onChange={e => updateMaterial(m.id, 'consumed', Number(e.target.value))} /></td>
                      <td className="text-right font-mono font-semibold text-emerald-600">{m.balance}</td>
                      <td><button onClick={() => setMaterials(prev => prev.filter(x => x.id !== m.id))} className="p-1 text-slate-300 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button onClick={addMaterial} className="btn-ghost text-xs mt-3"><Plus className="w-3 h-3" /> Добавить материал</button>
          </Section>

          {/* HSE */}
          <Section title="HSE / Охрана труда" icon={ShieldCheck} defaultOpen={false}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'toolboxTalkConducted', label: 'Инструктаж проведен', goodValue: true },
                { key: 'inspectionConducted', label: 'Проверка площадки', goodValue: true },
                { key: 'incidentOccurred', label: 'Инцидент/НС', goodValue: false },
              ].map(item => {
                const value = hse[item.key as keyof DailyHSEEntry] as boolean;
                const isGood = value === item.goodValue;
                return (
                  <button key={item.key}
                    onClick={() => setHse(prev => ({ ...prev, [item.key]: !value }))}
                    className={cn('p-4 rounded-xl border-2 text-left transition-all',
                      value
                        ? isGood ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-slate-50 border-slate-100 text-slate-400'
                    )}>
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
                <label className="label-field text-red-500">Описание инцидента *</label>
                <textarea
                  value={hse.incidentDescription ?? ''}
                  onChange={e => setHse(prev => ({ ...prev, incidentDescription: e.target.value }))}
                  rows={3} placeholder="Опишите обстоятельства..."
                  className="input-field resize-none border-red-200 focus:border-red-400" />
              </div>
            )}
          </Section>

          {/* Notes */}
          <div className="card">
            <label className="text-sm font-semibold text-slate-700 block mb-2">Общие примечания</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Проблемы дня, решения, запросы к руководству..."
              className="input-field resize-none" />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <button onClick={() => handleSave(false)} className="btn-ghost"><Save className="w-4 h-4" /> Сохранить черновик</button>
            <button onClick={() => handleSave(true)} className="btn-primary px-6">
              <Send className="w-4 h-4" /> Отправить отчет за {new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
