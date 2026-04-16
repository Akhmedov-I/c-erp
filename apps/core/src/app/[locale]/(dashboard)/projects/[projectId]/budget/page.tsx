'use client';
import { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  BarChart3, Plus, Save, CheckSquare, Download, ChevronDown, ChevronRight,
  ArrowLeft, Trash2, Edit3, FileText, Package, Truck, Wrench, Building,
  Calendar, Link2, RefreshCcw, X, Check, AlertTriangle, Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProject, BudgetItem, LotCode } from '@/contexts/ProjectContext';

// ─── Config ──────────────────────────────────────────────────────────────────
const LOT_META: Record<LotCode, { label: string; icon: any; color: string; bg: string; border: string }> = {
  PD:  { label: 'ПД — Проектная документация',          icon: FileText,  color: 'text-violet-600', bg: 'bg-violet-50',  border: 'border-violet-200' },
  TMC: { label: 'ТМЦ — Материалы и оборудование',       icon: Package,   color: 'text-blue-600',   bg: 'bg-blue-50',    border: 'border-blue-200'   },
  USL: { label: 'УСЛ — Услуги и аренда',                icon: Truck,     color: 'text-amber-600',  bg: 'bg-amber-50',   border: 'border-amber-200'  },
  SMR: { label: 'СМР — Строительно-монтажные работы',   icon: Wrench,    color: 'text-orange-600', bg: 'bg-orange-50',  border: 'border-orange-200' },
  ADM: { label: 'АДМ — Административные расходы',       icon: Building,  color: 'text-slate-600',  bg: 'bg-slate-100',  border: 'border-slate-200'  },
};
const LOT_ORDER: LotCode[] = ['PD', 'TMC', 'USL', 'SMR', 'ADM'];
const TABS = ['Статьи бюджета', 'Помесячный план', 'Факт vs План'] as const;
type TabType = typeof TABS[number];

const UNITS = ['компл.', 'тн.', 'шт.', 'м³', 'м²', 'м.п.', 'стык', 'маш/ч', 'рейс', 'мес', 'кг', 'л', 'чел/день'];

function fmt(n: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n);
}
function fmtMonth(m: string) {
  const [y, mo] = m.split('-');
  return new Date(Number(y), Number(mo) - 1, 1)
    .toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' });
}
function monthsBetween(s: string, e: string): string[] {
  const res: string[] = [];
  const cur = new Date(s.slice(0, 7) + '-01');
  const end = new Date(e.slice(0, 7) + '-01');
  while (cur <= end) {
    res.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return res;
}

// ─── Add / Edit Form ─────────────────────────────────────────────────────────
interface FormState {
  lotCode: LotCode;
  level: 1 | 2;
  parentId: string | null;
  itemCode: string;
  name: string;
  unit: string;
  qty: string;
  unitRate: string;
  startDate: string;
  endDate: string;
  predecessorId: string;
  notes: string;
}

const EMPTY_FORM = (lotCode: LotCode, parentId: string | null, level: 1 | 2): FormState => ({
  lotCode, level, parentId,
  itemCode: '', name: '', unit: 'м³', qty: '', unitRate: '',
  startDate: '', endDate: '', predecessorId: '', notes: '',
});

function BudgetForm({
  form, setForm, onSave, onCancel, title, items
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  onSave: () => void;
  onCancel: () => void;
  title: string;
  items: BudgetItem[];
}) {
  const totalBudget = (parseFloat(form.qty) || 0) * (parseFloat(form.unitRate) || 0);
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-base font-bold text-slate-800">{title}</h3>
          <button onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field">Код статьи</label>
              <input className="input-field" value={form.itemCode}
                onChange={e => setForm({ ...form, itemCode: e.target.value })}
                placeholder={form.level === 1 ? '1' : '1.1'} />
            </div>
            <div>
              <label className="label-field">Группа (ЛОТ)</label>
              <select className="input-field" value={form.lotCode}
                onChange={e => setForm({ ...form, lotCode: e.target.value as LotCode })}>
                {LOT_ORDER.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Наименование *</label>
            <input className="input-field" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Наименование статьи или работы" />
          </div>
          {form.level === 2 && (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label-field">Ед. изм.</label>
                <select className="input-field" value={form.unit}
                  onChange={e => setForm({ ...form, unit: e.target.value })}>
                  {UNITS.map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="label-field">Количество</label>
                <input type="number" className="input-field" value={form.qty}
                  onChange={e => setForm({ ...form, qty: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Ставка (USD)</label>
                <input type="number" className="input-field" value={form.unitRate}
                  onChange={e => setForm({ ...form, unitRate: e.target.value })} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-field flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Дата начала
              </label>
              <input type="date" className="input-field" value={form.startDate}
                onChange={e => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="label-field flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Дата окончания
              </label>
              <input type="date" className="input-field" value={form.endDate}
                onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label-field flex items-center gap-1">
              <Link2 className="w-3 h-3" /> Предшественник (FS)
            </label>
            <select className="input-field" value={form.predecessorId}
              onChange={e => setForm({ ...form, predecessorId: e.target.value })}>
              <option value="">— нет —</option>
              {items.filter(i => i.level === 2).map(i => (
                <option key={i.id} value={i.id}>{i.itemCode} {i.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Примечания</label>
            <textarea className="input-field resize-none" rows={2} value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
          {form.level === 2 && (
            <div className="bg-brand-50 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-slate-600">Итого бюджет:</span>
              <span className="text-lg font-bold text-brand-700 font-mono">
                ${fmt(totalBudget)}
              </span>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-slate-50 rounded-b-2xl">
          <button onClick={onCancel} className="btn-ghost">Отмена</button>
          <button
            onClick={onSave}
            disabled={!form.name || !form.itemCode}
            className="btn-primary"
          >
            <Check className="w-4 h-4" /> Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function BudgetPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { project, budgetItems, addBudgetItem, updateBudgetItem, deleteBudgetItem, updateMonthlyPct, distributeEvenly, getMonthRange } = useProject();

  const [activeTab, setActiveTab] = useState<TabType>('Статьи бюджета');
  const [expandedLots, setExpandedLots] = useState<Set<LotCode>>(new Set(LOT_ORDER));
  const [expandedArticles, setExpandedArticles] = useState<Set<string>>(new Set());
  const [addForm, setAddForm] = useState<{ lotCode: LotCode; parentId: string | null; level: 1 | 2 } | null>(null);
  const [editItem, setEditItem] = useState<BudgetItem | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const months = getMonthRange();

  // Build hierarchical structure per LOT
  const lotTree = useMemo(() => {
    const result: Record<LotCode, { articles: BudgetItem[]; subItems: Record<string, BudgetItem[]> }> = {} as any;
    LOT_ORDER.forEach(l => {
      const articles = budgetItems.filter(i => i.lotCode === l && i.level === 1);
      const subItems: Record<string, BudgetItem[]> = {};
      articles.forEach(a => {
        subItems[a.id] = budgetItems.filter(i => i.parentId === a.id);
      });
      result[l] = { articles, subItems };
    });
    return result;
  }, [budgetItems]);

  // Grand totals
  const grandTotal = budgetItems.filter(i => i.level === 2).reduce((s, i) => s + i.totalBudget, 0);
  const grandActual = budgetItems.filter(i => i.level === 2).reduce((s, i) => s + i.totalBudget * (i.actualPct / 100), 0);

  function toggleLot(code: LotCode) {
    setExpandedLots(prev => { const n = new Set(prev); n.has(code) ? n.delete(code) : n.add(code); return n; });
  }
  function toggleArticle(id: string) {
    setExpandedArticles(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function openAdd(lotCode: LotCode, parentId: string | null, level: 1 | 2) {
    setFormState(EMPTY_FORM(lotCode, parentId, level));
    setAddForm({ lotCode, parentId, level });
    setEditItem(null);
  }
  function openEdit(item: BudgetItem) {
    setFormState({
      lotCode: item.lotCode, level: item.level, parentId: item.parentId,
      itemCode: item.itemCode, name: item.name, unit: item.unit,
      qty: String(item.qty), unitRate: String(item.unitRate),
      startDate: item.startDate, endDate: item.endDate,
      predecessorId: item.predecessorId ?? '', notes: item.notes,
    });
    setEditItem(item);
    setAddForm(null);
  }

  function handleSave() {
    if (!formState) return;
    const data = {
      lotCode: formState.lotCode, level: formState.level, parentId: formState.parentId,
      itemCode: formState.itemCode, name: formState.name, unit: formState.unit,
      qty: parseFloat(formState.qty) || 0,
      unitRate: parseFloat(formState.unitRate) || 0,
      totalBudget: (parseFloat(formState.qty) || 0) * (parseFloat(formState.unitRate) || 0),
      currency: 'USD',
      startDate: formState.startDate || new Date().toISOString().split('T')[0],
      endDate: formState.endDate || new Date().toISOString().split('T')[0],
      predecessorId: formState.predecessorId || null,
      notes: formState.notes, monthlyPct: {}, actualPct: 0,
    };
    if (editItem) {
      updateBudgetItem(editItem.id, data);
    } else {
      addBudgetItem(data);
    }
    setFormState(null); setEditItem(null); setAddForm(null);
  }

  function handleDelete(id: string) {
    deleteBudgetItem(id);
    setDeleteConfirm(null);
  }

  function getLotTotal(lotCode: LotCode) {
    return budgetItems.filter(i => i.lotCode === lotCode && i.level === 2).reduce((s, i) => s + i.totalBudget, 0);
  }
  function getLotActual(lotCode: LotCode) {
    return budgetItems.filter(i => i.lotCode === lotCode && i.level === 2).reduce((s, i) => s + i.totalBudget * (i.actualPct / 100), 0);
  }

  // Row for monthly plan table
  function getItemMonthAmount(item: BudgetItem, month: string): number {
    const pct = item.monthlyPct[month] ?? 0;
    return (pct / 100) * item.totalBudget;
  }
  function getItemTotalPct(item: BudgetItem): number {
    return Object.values(item.monthlyPct).reduce((s, v) => s + v, 0);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Modals */}
      {(addForm || editItem) && formState && (
        <BudgetForm
          form={formState}
          setForm={setFormState}
          onSave={handleSave}
          onCancel={() => { setAddForm(null); setEditItem(null); setFormState(null); }}
          title={editItem ? `Редактировать: ${editItem.name}` : `Добавить ${formState.level === 1 ? 'статью' : 'подстатью'}`}
          items={budgetItems}
        />
      )}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-center w-14 h-14 bg-red-50 rounded-full mx-auto">
              <AlertTriangle className="w-7 h-7 text-red-500" />
            </div>
            <h3 className="text-base font-bold">Удалить статью?</h3>
            <p className="text-sm text-slate-500">Все связанные подстатьи также будут удалены. Это действие необратимо.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setDeleteConfirm(null)} className="btn-ghost">Отмена</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="btn-danger">Удалить</button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Проекты
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-400" /> Бюджет расходов проекта
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Проект: <span className="text-slate-600 font-medium">{project?.name} ({project?.code})</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost text-sm"><Download className="w-4 h-4" /> Excel</button>
          <button className="btn-primary"><CheckSquare className="w-4 h-4" /> Утвердить бюджет</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Общий бюджет', value: `$${fmt(grandTotal)}`, sub: 'USD', color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Статей бюджета', value: budgetItems.filter(i => i.level === 2).length, sub: `LOT групп: ${LOT_ORDER.filter(l => getLotTotal(l) > 0).length}`, color: 'text-slate-600', bg: 'bg-slate-50' },
          { label: 'Освоено (прогресс)', value: `$${fmt(grandActual)}`, sub: `${grandTotal > 0 ? ((grandActual / grandTotal) * 100).toFixed(1) : 0}% от бюджета`, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Горизонт', value: months.length > 0 ? `${months.length} мес.` : '—', sub: months.length > 0 ? `${fmtMonth(months[0])} — ${fmtMonth(months[months.length - 1])}` : 'Добавьте статьи', color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map(k => (
          <div key={k.label} className={cn('kpi-card border', k.bg)}>
            <p className={cn('kpi-value', k.color)}>{k.value}</p>
            <p className="kpi-label">{k.label}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-100">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
              activeTab === tab ? 'border-brand-500 text-brand-600 bg-brand-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'
            )}>
            {tab}
          </button>
        ))}
      </div>

      {/* ══ TAB: Статьи бюджета ═══════════════════════════════════════════════ */}
      {activeTab === 'Статьи бюджета' && (
        <div className="card overflow-hidden p-0">
          {/* Column headers */}
          <div className="grid grid-cols-[28px_40px_1fr_80px_90px_90px_100px_80px_60px] gap-1 px-3 py-2.5 bg-slate-50 border-b text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            <span />
            <span>Код</span>
            <span>Наименование</span>
            <span className="text-center">Ед.изм.</span>
            <span className="text-right">Кол-во</span>
            <span className="text-right">Ставка $</span>
            <span className="text-right">Бюджет $</span>
            <span className="text-center">Прогресс</span>
            <span />
          </div>

          {LOT_ORDER.map(lotCode => {
            const meta = LOT_META[lotCode];
            const Icon = meta.icon;
            const tree = lotTree[lotCode];
            const lotTotal = getLotTotal(lotCode);
            const lotActual = getLotActual(lotCode);
            const isExpanded = expandedLots.has(lotCode);

            return (
              <div key={lotCode} className="border-b last:border-b-0">
                {/* LOT header */}
                <button
                  onClick={() => toggleLot(lotCode)}
                  className={cn('w-full grid grid-cols-[28px_40px_1fr_80px_90px_90px_100px_80px_60px] gap-1 px-3 py-3 items-center text-left transition-colors', meta.bg, `hover:brightness-95`)}
                >
                  {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  <span className={cn('text-[11px] font-bold font-mono', meta.color)}>{lotCode}</span>
                  <span className={cn('font-semibold text-sm flex items-center gap-2', meta.color)}>
                    <Icon className="w-4 h-4" /> {meta.label.split('—')[1]?.trim()}
                  </span>
                  <span />
                  <span />
                  <span />
                  <span className={cn('text-right font-bold font-mono text-sm', meta.color)}>${fmt(lotTotal)}</span>
                  <span className={cn('text-center text-xs font-bold', meta.color)}>
                    {lotTotal > 0 ? `${Math.round((lotActual / lotTotal) * 100)}%` : '—'}
                  </span>
                  <span />
                </button>

                {isExpanded && (
                  <>
                    {tree.articles.map(article => {
                      const isArticleExpanded = expandedArticles.has(article.id);
                      const subs = tree.subItems[article.id] ?? [];
                      const articleTotal = subs.reduce((s, i) => s + i.totalBudget, 0) || article.totalBudget;
                      const articleActualPct = subs.length > 0
                        ? subs.reduce((s, i) => s + i.totalBudget * i.actualPct, 0) / (articleTotal || 1) / 100
                        : article.actualPct / 100;

                      return (
                        <div key={article.id} className="border-t border-slate-100">
                          {/* Article row */}
                          <div className="grid grid-cols-[28px_40px_1fr_80px_90px_90px_100px_80px_60px] gap-1 px-3 py-2 items-center bg-white hover:bg-slate-50/60 group">
                            <button onClick={() => toggleArticle(article.id)} className="text-slate-400 hover:text-slate-600">
                              {isArticleExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                            <span className="text-[11px] font-mono text-slate-400 font-bold">{article.itemCode}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-700">{article.name}</span>
                              {article.startDate && (
                                <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                                  <Calendar className="w-2.5 h-2.5" />
                                  {new Date(article.startDate).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' })}
                                  {' – '}
                                  {new Date(article.endDate).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' })}
                                </span>
                              )}
                            </div>
                            <span />
                            <span />
                            <span />
                            <span className="text-right font-semibold font-mono text-sm text-slate-700">${fmt(articleTotal)}</span>
                            <span className="text-center text-xs font-bold text-slate-500">
                              {(articleActualPct * 100).toFixed(0)}%
                            </span>
                            <span className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => openEdit(article)} className="p-1 hover:text-brand-500 text-slate-300 transition-colors" title="Редактировать"><Edit3 className="w-3 h-3" /></button>
                              <button onClick={() => setDeleteConfirm(article.id)} className="p-1 hover:text-red-500 text-slate-300 transition-colors" title="Удалить"><Trash2 className="w-3 h-3" /></button>
                            </span>
                          </div>

                          {/* Sub-articles */}
                          {isArticleExpanded && subs.map(sub => {
                            const pred = sub.predecessorId ? budgetItems.find(i => i.id === sub.predecessorId) : null;
                            return (
                              <div key={sub.id} className="grid grid-cols-[28px_40px_1fr_80px_90px_90px_100px_80px_60px] gap-1 px-3 py-2 items-center border-t border-slate-50 bg-white hover:bg-slate-50/40 group pl-8">
                                <span />
                                <span className="text-[10px] font-mono text-slate-300 pl-2">{sub.itemCode}</span>
                                <div className="flex flex-col">
                                  <span className="text-sm text-slate-700">{sub.name}</span>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {sub.startDate && (
                                      <span className="text-[10px] text-slate-400">
                                        {new Date(sub.startDate).toLocaleDateString('ru-RU', { day:'numeric', month:'short' })} — {new Date(sub.endDate).toLocaleDateString('ru-RU', { day:'numeric', month:'short', year:'2-digit' })}
                                      </span>
                                    )}
                                    {pred && (
                                      <span className="text-[10px] text-violet-500 flex items-center gap-0.5">
                                        <Link2 className="w-2.5 h-2.5" /> FS: {pred.itemCode}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="text-center text-xs text-slate-400">{sub.unit}</span>
                                <span className="text-right text-xs font-mono text-slate-600">{fmt(sub.qty)}</span>
                                <span className="text-right text-xs font-mono text-slate-600">${fmt(sub.unitRate)}</span>
                                <span className="text-right text-sm font-mono font-semibold text-slate-800">${fmt(sub.totalBudget)}</span>
                                <div className="flex flex-col items-center gap-1">
                                  <span className={cn('text-xs font-bold',
                                    sub.actualPct >= 70 ? 'text-emerald-600' : sub.actualPct >= 30 ? 'text-amber-500' : 'text-slate-400'
                                  )}>{sub.actualPct}%</span>
                                  <div className="w-12 h-1 bg-slate-100 rounded-full overflow-hidden">
                                    <div className={cn('h-full rounded-full transition-all',
                                      sub.actualPct >= 70 ? 'bg-emerald-400' : sub.actualPct >= 30 ? 'bg-amber-400' : 'bg-brand-400'
                                    )} style={{ width: `${sub.actualPct}%` }} />
                                  </div>
                                </div>
                                <span className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => openEdit(sub)} className="p-1 hover:text-brand-500 text-slate-300 transition-colors" title="Редактировать"><Edit3 className="w-3 h-3" /></button>
                                  <button onClick={() => setDeleteConfirm(sub.id)} className="p-1 hover:text-red-500 text-slate-300 transition-colors" title="Удалить"><Trash2 className="w-3 h-3" /></button>
                                </span>
                              </div>
                            );
                          })}

                          {/* Add sub-article */}
                          {isArticleExpanded && (
                            <button
                              onClick={() => openAdd(article.lotCode, article.id, 2)}
                              className="w-full py-1.5 text-xs text-slate-400 hover:text-brand-500 hover:bg-brand-50/20 transition-colors flex items-center gap-1 pl-16 border-t border-dashed border-slate-100"
                            >
                              <Plus className="w-3 h-3" /> Добавить подстатью
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {/* Add article to LOT */}
                    <button
                      onClick={() => openAdd(lotCode, null, 1)}
                      className="w-full py-2 text-xs text-slate-400 hover:text-brand-500 hover:bg-brand-50/30 transition-colors flex items-center gap-1 px-8 border-t border-dashed border-slate-100"
                    >
                      <Plus className="w-3 h-3" /> Добавить статью в {lotCode}
                    </button>
                  </>
                )}
              </div>
            );
          })}

          {/* Grand Total */}
          <div className="grid grid-cols-[28px_40px_1fr_80px_90px_90px_100px_80px_60px] gap-1 px-3 py-3 bg-slate-800 text-white">
            <span /><span />
            <span className="font-bold text-sm">ИТОГО по проекту</span>
            <span /><span /><span />
            <span className="text-right font-bold font-mono text-base text-amber-300">${fmt(grandTotal)}</span>
            <span className="text-center text-sm font-bold text-emerald-300">
              {grandTotal > 0 ? `${((grandActual / grandTotal) * 100).toFixed(1)}%` : '—'}
            </span>
            <span />
          </div>
        </div>
      )}

      {/* ══ TAB: Помесячный план ═════════════════════════════════════════════ */}
      {activeTab === 'Помесячный план' && (
        <div className="card overflow-x-auto p-0">
          {months.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-200" />
              <p>Добавьте статьи с датами начала/окончания для формирования помесячного плана</p>
            </div>
          ) : (
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="sticky left-0 bg-slate-800 px-4 py-3 text-left font-semibold min-w-[280px]">Наименование</th>
                  <th className="px-3 py-3 text-right font-semibold min-w-[90px]">Бюджет ($)</th>
                  {months.map(m => (
                    <th key={m} className="px-2 py-3 text-center font-semibold min-w-[64px] text-slate-300">{fmtMonth(m)}</th>
                  ))}
                  <th className="px-3 py-3 text-right font-semibold min-w-[60px]">Σ %</th>
                  <th className="px-2 py-3 text-center min-w-[48px]"></th>
                </tr>
              </thead>
              <tbody>
                {LOT_ORDER.map(lotCode => {
                  const meta = LOT_META[lotCode];
                  const tree = lotTree[lotCode];
                  if (tree.articles.length === 0) return null;
                  const subs = tree.articles.flatMap(a => tree.subItems[a.id] ?? []);
                  if (subs.length === 0) return null;

                  return (
                    <>
                      {/* LOT separator row */}
                      <tr key={`lot-${lotCode}`} className={cn('border-t-2 border-slate-200', meta.bg)}>
                        <td className={cn('sticky left-0 px-4 py-2 font-bold text-sm', meta.color, meta.bg)}>
                          {lotCode} — {meta.label.split('—')[1]?.trim()}
                        </td>
                        <td className={cn('px-3 py-2 text-right font-bold font-mono', meta.color)}>
                          ${fmt(subs.reduce((s, i) => s + i.totalBudget, 0))}
                        </td>
                        {months.map(m => {
                          const total = subs.reduce((s, i) => s + getItemMonthAmount(i, m), 0);
                          return (
                            <td key={m} className={cn('px-2 py-2 text-center font-mono text-[11px]', meta.color)}>
                              {total > 0 ? `$${fmt(total)}` : '—'}
                            </td>
                          );
                        })}
                        <td className={cn('px-3 py-2 text-right font-bold', meta.color)}>—</td>
                        <td />
                      </tr>
                      {/* Sub-article rows */}
                      {subs.map(item => {
                        const totalPct = getItemTotalPct(item);
                        const itemMonths = item.startDate && item.endDate
                          ? new Set((() => {
                            const ms: string[] = [];
                            const c = new Date(item.startDate.slice(0,7)+'-01');
                            const e = new Date(item.endDate.slice(0,7)+'-01');
                            while (c <= e) { ms.push(`${c.getFullYear()}-${String(c.getMonth()+1).padStart(2,'0')}`); c.setMonth(c.getMonth()+1); }
                            return ms;
                          })())
                          : new Set<string>();

                        return (
                          <tr key={item.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                            <td className="sticky left-0 bg-white px-4 py-1.5 pl-8 text-slate-600">
                              <span className="font-mono text-slate-300 mr-2 text-[10px]">{item.itemCode}</span>
                              {item.name}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono text-slate-600">${fmt(item.totalBudget)}</td>
                            {months.map(m => {
                              const inRange = itemMonths.has(m);
                              return (
                                <td key={m} className="px-1 py-1">
                                  <input
                                    type="number" min={0} max={100}
                                    value={item.monthlyPct[m] ? parseFloat(item.monthlyPct[m].toFixed(2)) : ''}
                                    onChange={e => updateMonthlyPct(item.id, m, Number(e.target.value))}
                                    disabled={!inRange}
                                    className={cn(
                                      'w-full text-center text-xs rounded border py-0.5 font-mono transition-colors',
                                      !inRange ? 'bg-slate-50 border-transparent text-slate-200 cursor-not-allowed' :
                                      (item.monthlyPct[m] ?? 0) > 0
                                        ? 'border-brand-200 bg-brand-50 text-brand-700'
                                        : 'border-slate-200 text-slate-400'
                                    )}
                                    placeholder="0"
                                  />
                                </td>
                              );
                            })}
                            <td className={cn('px-3 py-1.5 text-right font-mono font-bold',
                              Math.abs(totalPct - 100) < 1 ? 'text-emerald-600' :
                              totalPct > 100 ? 'text-red-500' : 'text-amber-500'
                            )}>
                              {totalPct.toFixed(1)}%
                            </td>
                            <td className="px-1 py-1 text-center">
                              <button
                                onClick={() => distributeEvenly(item.id)}
                                className="p-1 text-slate-300 hover:text-brand-500 transition-colors"
                                title="Распределить равномерно"
                              >
                                <Zap className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  );
                })}
                {/* Grand total row */}
                <tr className="bg-slate-800 text-white border-t-2">
                  <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">ИТОГО</td>
                  <td className="px-3 py-3 text-right font-bold font-mono text-amber-300">${fmt(grandTotal)}</td>
                  {months.map(m => {
                    const total = budgetItems.filter(i => i.level === 2).reduce((s, i) => s + getItemMonthAmount(i, m), 0);
                    return (
                      <td key={m} className="px-2 py-3 text-center text-emerald-300 font-mono text-[11px]">
                        {total > 0 ? `$${fmt(total)}` : '—'}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right font-bold text-amber-300">—</td>
                  <td />
                </tr>
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ══ TAB: Факт vs План ════════════════════════════════════════════════ */}
      {activeTab === 'Факт vs План' && (
        <div className="card p-0 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="sticky left-0 bg-slate-50 px-4 py-3 text-left font-semibold text-slate-600 min-w-[280px]">Наименование</th>
                <th className="px-3 py-3 text-right text-slate-600 font-semibold">Бюджет</th>
                <th className="px-3 py-3 text-right text-emerald-600 font-semibold">Освоено</th>
                <th className="px-3 py-3 text-right font-semibold text-slate-600">Остаток</th>
                <th className="px-3 py-3 text-right font-semibold text-slate-600">Прогресс</th>
                <th className="px-3 py-3 text-center font-semibold text-slate-600">Статус</th>
              </tr>
            </thead>
            <tbody>
              {LOT_ORDER.map(lotCode => {
                const meta = LOT_META[lotCode];
                const tree = lotTree[lotCode];
                const subs = tree.articles.flatMap(a => tree.subItems[a.id] ?? []);
                if (subs.length === 0) return null;
                const lotTotal = subs.reduce((s, i) => s + i.totalBudget, 0);
                const lotActual = subs.reduce((s, i) => s + i.totalBudget * (i.actualPct / 100), 0);

                return (
                  <>
                    <tr key={`fact-lot-${lotCode}`} className={cn('border-t-2 border-slate-200 font-semibold', meta.bg)}>
                      <td className={cn('sticky left-0 px-4 py-2.5', meta.bg, meta.color)}>{lotCode} — {meta.label.split('—')[1]?.trim()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${fmt(lotTotal)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-600">${fmt(lotActual)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-amber-600">${fmt(lotTotal - lotActual)}</td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${lotTotal > 0 ? (lotActual / lotTotal) * 100 : 0}%` }} />
                          </div>
                          <span className="font-bold">{lotTotal > 0 ? ((lotActual / lotTotal) * 100).toFixed(0) : 0}%</span>
                        </div>
                      </td>
                      <td />
                    </tr>
                    {subs.map(item => {
                      const actual = item.totalBudget * (item.actualPct / 100);
                      return (
                        <tr key={`fact-${item.id}`} className="border-t border-slate-50 hover:bg-slate-50/50">
                          <td className="sticky left-0 bg-white px-4 py-1.5 pl-8 text-slate-600">
                            <span className="font-mono text-slate-300 mr-2 text-[10px]">{item.itemCode}</span>{item.name}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-600">${fmt(item.totalBudget)}</td>
                          <td className="px-3 py-1.5 text-right font-mono text-emerald-600">${fmt(actual)}</td>
                          <td className="px-3 py-1.5 text-right font-mono text-amber-500">${fmt(item.totalBudget - actual)}</td>
                          <td className="px-3 py-1.5 text-right">
                            <div className="flex items-center gap-2 justify-end">
                              <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-brand-400 rounded-full" style={{ width: `${item.actualPct}%` }} />
                              </div>
                              <span className="text-slate-500 text-[11px]">{item.actualPct}%</span>
                            </div>
                          </td>
                          <td className="px-3 py-1.5 text-center">
                            <span className={cn('badge text-[10px]',
                              item.actualPct >= 100 ? 'badge-green' : item.actualPct >= 50 ? 'badge-amber' : 'badge-gray'
                            )}>
                              {item.actualPct >= 100 ? 'Завершено' : item.actualPct >= 50 ? 'В работе' : 'Начало'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                );
              })}
              <tr className="bg-slate-800 text-white border-t-2">
                <td className="sticky left-0 bg-slate-800 px-4 py-3 font-bold">ИТОГО</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">${fmt(grandTotal)}</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-emerald-300">${fmt(grandActual)}</td>
                <td className="px-3 py-3 text-right font-mono font-bold text-amber-300">${fmt(grandTotal - grandActual)}</td>
                <td className="px-3 py-3 text-right text-emerald-300 font-bold">
                  {grandTotal > 0 ? `${((grandActual / grandTotal) * 100).toFixed(1)}%` : '—'}
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
