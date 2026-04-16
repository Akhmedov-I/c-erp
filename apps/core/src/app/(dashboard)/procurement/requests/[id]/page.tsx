'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, CheckCircle2, XCircle, AlertTriangle, Package,
  Scissors, User, Clock, FileText, Paperclip, MessageSquare,
  Download, Loader2, Calendar, MapPin, BarChart2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPurchaseRequest, updatePurchaseRequest } from '@/lib/db/procurement';
import {
  canApprove, processApprovalAction, getWorkflowStatus,
  getCurrentStepIndex, ROLE_LABELS,
} from '@/lib/approvalEngine';
import ApprovalFlow from '@/components/procurement/ApprovalFlow';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import type { PurchaseRequest, PRStatus } from '@/types/procurement';

// ─── Demo fallback data ────────────────────────────────────
const DEMO_PR: PurchaseRequest = {
  id: 'demo_1',
  prNumber: 'PR-2025-0014',
  title: 'Трубы стальные ГОСТ 8732 (DN400) — Газопровод Навои–Бухара',
  procurementType: 'goods',
  projectId: 'proj_1',
  projectName: 'Газопровод Навои–Бухара',
  departmentId: 'dept_mech',
  departmentName: 'Механобручений отдел',
  requesterId: 'user_1',
  requesterName: 'Азизов Акбар Рашидович',
  requiredDate: '2025-04-20',
  deliveryAddress: 'Объект КМ-12, Трасса Навои–Бухара, 183 км',
  lineItems: [
    { id: 'li1', description: 'Труба стальная DN400 ст.20 ГОСТ 8732', unit: 'м', quantity: 450, estimatedUnitPrice: 420_000, estimatedTotalPrice: 189_000_000, technicalSpec: 'ГОСТ 8732-78, ст.20, т.с. 10мм' },
    { id: 'li2', description: 'Труба стальная DN350 ст.20 ГОСТ 8732', unit: 'м', quantity: 120, estimatedUnitPrice: 320_000, estimatedTotalPrice: 38_400_000, technicalSpec: 'ГОСТ 8732-78, ст.20, т.с. 8мм' },
    { id: 'li3', description: 'Отвод крутоизогнутый DN400 R=1.5D', unit: 'шт', quantity: 24, estimatedUnitPrice: 2_400_000, estimatedTotalPrice: 57_600_000, technicalSpec: 'ГОСТ 17375-2001, ст.20' },
  ],
  estimatedTotal: 285_000_000,
  currency: 'UZS',
  justification: 'Необходимо для производства СМР на участке КМ-12 согласно утверждённому ПОС. Критический путь проекта — задержка приведёт к простою техники.',
  priority: 'high',
  status: 'pending_approval',
  approvalWorkflow: [
    { stepId: 's1', order: 1, approverRole: 'department_head',     approverName: 'Каримов С.Б.', slaHours: 24, status: 'approved', actionAt: '2025-03-24T09:15:00Z', comment: 'Согласован. Необходимость подтверждена.' },
    { stepId: 's2', order: 2, approverRole: 'procurement_director', slaHours: 24, status: 'pending' },
    { stepId: 's3', order: 3, approverRole: 'cfo',                  slaHours: 48, status: 'pending' },
  ],
  currentApprovalStep: 1,
  attachments: [],
  lots: [],
  createdAt: '2025-03-24T08:00:00Z',
  updatedAt: '2025-03-24T09:15:00Z',
};

const STATUS_CONFIG: Record<PRStatus, { label: string; class: string }> = {
  draft:                { label: 'Черновик',           class: 'badge-gray'   },
  pending_approval:     { label: 'На согласовании',    class: 'badge-amber'  },
  approved:             { label: 'Утверждено',          class: 'badge-blue'   },
  rejected:             { label: 'Отклонено',           class: 'badge-red'    },
  in_tender:            { label: 'Тендер',              class: 'badge-violet' },
  awarded:              { label: 'Победитель выбран',   class: 'badge-blue'   },
  contracted:           { label: 'Законтрактовано',     class: 'badge-green'  },
  partially_delivered:  { label: 'Частично поставлено', class: 'badge-amber'  },
  delivered:            { label: 'Поставлено',          class: 'badge-green'  },
  closed:               { label: 'Закрыто',             class: 'badge-gray'   },
  cancelled:            { label: 'Отменено',            class: 'badge-red'    },
};

const PRIORITY_COLOR: Record<string, string> = {
  low: 'text-slate-500', medium: 'text-blue-400',
  high: 'text-amber-400', critical: 'text-red-400',
};

const TYPE_LABELS: Record<string, string> = {
  goods: 'Товары / МТР', equipment: 'Оборудование',
  services: 'Услуги / Субподряд', works: 'Строительные работы',
};

// ─── Approve/Reject Modal ─────────────────────────────────
function ActionModal({
  action, onConfirm, onClose, loading,
}: {
  action: 'approved' | 'rejected';
  onConfirm: (comment: string) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const [comment, setComment] = useState('');
  const isReject = action === 'rejected';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card max-w-md w-full shadow-2xl animate-fade-in">
        <div className={cn(
          'flex items-center gap-3 mb-4 p-3 rounded-xl',
          isReject ? 'bg-red-500/10 border border-red-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'
        )}>
          {isReject
            ? <XCircle className="w-6 h-6 text-red-400 shrink-0" />
            : <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />}
          <div>
            <p className={cn('font-semibold', isReject ? 'text-red-300' : 'text-emerald-300')}>
              {isReject ? 'Отклонить заявку' : 'Утвердить заявку'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {isReject ? 'Укажите причину отклонения' : 'Можно оставить комментарий'}
            </p>
          </div>
        </div>

        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={isReject ? 'Причина отклонения (обязательно)...' : 'Комментарий (необязательно)...'}
          className="input resize-none mb-4"
          autoFocus
        />

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Отмена</button>
          <button
            onClick={() => onConfirm(comment)}
            disabled={loading || (isReject && !comment.trim())}
            className={cn(
              'flex-1 btn-primary disabled:opacity-40',
              isReject ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'
            )}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isReject ? 'Отклонить' : 'Утвердить'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Lot Splitter ─────────────────────────────────────────
function LotSplitter({ pr }: { pr: PurchaseRequest }) {
  const [lots, setLots] = useState<{ name: string; itemIds: string[] }[]>([
    { name: 'Лот 1 — Трубы DN400', itemIds: ['li1', 'li3'] },
    { name: 'Лот 2 — Трубы DN350', itemIds: ['li2'] },
  ]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Scissors className="w-4 h-4 text-violet-400" /> Разбивка на лоты
        </p>
        <button className="btn-ghost text-xs">+ Добавить лот</button>
      </div>

      {lots.map((lot, i) => {
        const items = pr.lineItems.filter((li) => lot.itemIds.includes(li.id));
        const total = items.reduce((s, li) => s + li.estimatedTotalPrice, 0);
        return (
          <div key={i} className="glass p-3 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-violet-300">{lot.name}</p>
              <p className="font-mono text-sm text-slate-800">{(total / 1_000_000).toFixed(1)}M UZS</p>
            </div>
            <div className="space-y-1">
              {items.map((it) => (
                <div key={it.id} className="flex justify-between text-xs text-slate-500">
                  <span className="truncate max-w-[200px]">{it.description}</span>
                  <span className="font-mono ml-2 shrink-0">
                    {it.quantity} {it.unit} × {(it.estimatedUnitPrice / 1000).toFixed(0)}K
                  </span>
                </div>
              ))}
            </div>
            <button className="btn-primary text-xs py-1.5 px-3">
              <Package className="w-3.5 h-3.5" /> Запустить RFQ
            </button>
          </div>
        );
      })}

      <p className="text-[10px] text-slate-600">
        После запуска RFQ каждый лот становится отдельным тендером для вендор-листа
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────
export default function PRDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();

  const [pr, setPR] = useState<PurchaseRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState<'approved' | 'rejected' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'lots' | 'history'>('details');

  useEffect(() => {
    if (!id || id === 'demo_1') {
      setPR(DEMO_PR);
      setLoading(false);
      return;
    }
    getPurchaseRequest(id).then((data) => {
      setPR(data ?? DEMO_PR);
      setLoading(false);
    });
  }, [id]);

  const handleAction = async (comment: string) => {
    if (!pr || !actionModal || !profile) return;
    setActionLoading(true);
    try {
      const updatedSteps = processApprovalAction(
        pr.approvalWorkflow,
        profile.role,
        profile.uid,
        profile.displayName,
        actionModal,
        comment || undefined
      );

      const overallStatus = getWorkflowStatus(updatedSteps);
      const nextStepIdx = updatedSteps.findIndex((s) => s.status === 'pending');

      const newStatus: PRStatus =
        overallStatus === 'approved' ? 'approved' :
        overallStatus === 'rejected' ? 'rejected' :
        'pending_approval';

      await updatePurchaseRequest(pr.id, {
        approvalWorkflow: updatedSteps,
        currentApprovalStep: nextStepIdx === -1 ? updatedSteps.length : nextStepIdx,
        status: newStatus,
      });

      setPR({
        ...pr,
        approvalWorkflow: updatedSteps,
        currentApprovalStep: nextStepIdx === -1 ? updatedSteps.length : nextStepIdx,
        status: newStatus,
      });

      toast.success(actionModal === 'approved' ? 'Заявка утверждена' : 'Заявка отклонена');
      setActionModal(null);
    } catch (err) {
      toast.error('Ошибка при обработке действия');
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!pr) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-400" />
        <p className="text-slate-700">Заявка не найдена</p>
        <Link href="/procurement/requests" className="btn-secondary">← Назад к реестру</Link>
      </div>
    );
  }

  const status = STATUS_CONFIG[pr.status] ?? { label: pr.status, class: 'badge-gray' };
  const currentStep = getCurrentStepIndex(pr.approvalWorkflow);
  const userCanApprove = profile
    ? canApprove(pr.approvalWorkflow, profile.role, profile.uid)
    : false;
  const totalAmount = pr.lineItems.reduce((s, l) => s + l.estimatedTotalPrice, 0) || pr.estimatedTotal;

  const TABS = [
    { id: 'details', label: 'Позиции и детали' },
    { id: 'lots',    label: `Лоты (${pr.lots?.length || 2})` },
    { id: 'history', label: 'История изменений' },
  ] as const;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Action modal */}
      {actionModal && (
        <ActionModal
          action={actionModal}
          onConfirm={handleAction}
          onClose={() => setActionModal(null)}
          loading={actionLoading}
        />
      )}

      {/* Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => router.back()} className="btn-ghost mt-1 shrink-0">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span className="font-mono text-sm text-brand-400">{pr.prNumber}</span>
            <span className={cn('badge', status.class)}>{status.label}</span>
            <span className={cn('text-xs font-semibold', PRIORITY_COLOR[pr.priority])}>
              ▲ {pr.priority.charAt(0).toUpperCase() + pr.priority.slice(1)}
            </span>
            <span className="badge-gray text-xs">{TYPE_LABELS[pr.procurementType] ?? pr.procurementType}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">{pr.title}</h1>
          <p className="text-slate-400 text-sm mt-1">
            Создал: <span className="text-slate-500">{pr.requesterName}</span> ·{' '}
            {pr.createdAt ? new Date(pr.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
          </p>
        </div>

        {/* Approval action buttons */}
        {userCanApprove && pr.status === 'pending_approval' && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setActionModal('rejected')}
              className="btn-danger"
            >
              <XCircle className="w-4 h-4" /> Отклонить
            </button>
            <button
              onClick={() => setActionModal('approved')}
              className="btn-primary bg-emerald-600 hover:bg-emerald-500"
            >
              <CheckCircle2 className="w-4 h-4" /> Утвердить
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* LEFT — Main content */}
        <div className="xl:col-span-2 space-y-5">
          {/* Meta cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: BarChart2,  label: 'Оценочная сумма', value: `${(totalAmount / 1_000_000).toFixed(2)}M ${pr.currency}`, color: 'text-slate-900' },
              { icon: Calendar,   label: 'Нужно на объекте', value: pr.requiredDate ? new Date(pr.requiredDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }) : '—', color: 'text-slate-700' },
              { icon: MapPin,     label: 'Адрес доставки',   value: pr.deliveryAddress || '—', color: 'text-slate-500' },
              { icon: FileText,   label: 'Проект',           value: pr.projectName || '—', color: 'text-slate-700' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="glass p-3 rounded-xl">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Icon className="w-3.5 h-3.5 text-slate-400" />
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">{m.label}</p>
                  </div>
                  <p className={cn('text-sm font-medium truncate', m.color)} title={m.value}>{m.value}</p>
                </div>
              );
            })}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-slate-200">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-4 py-2 text-sm font-medium transition-colors',
                  activeTab === tab.id
                    ? 'text-brand-300 border-b-2 border-brand-500 -mb-px'
                    : 'text-slate-400 hover:text-slate-700'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab — Details (line items) */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              <div className="card overflow-hidden p-0">
                <div className="table-wrap">
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Наименование / ГОСТ</th>
                        <th>Ед.</th>
                        <th className="text-right">Кол-во</th>
                        <th className="text-right">Цена ед.</th>
                        <th className="text-right">Сумма</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pr.lineItems.map((li, i) => (
                        <tr key={li.id}>
                          <td className="text-slate-600 text-xs">{i + 1}</td>
                          <td>
                            <p className="text-sm text-slate-800">{li.description}</p>
                            {li.technicalSpec && (
                              <p className="text-[11px] text-slate-400 mt-0.5">{li.technicalSpec}</p>
                            )}
                          </td>
                          <td className="text-slate-500 text-xs">{li.unit}</td>
                          <td className="text-right font-mono text-sm text-slate-700">{li.quantity.toLocaleString('ru-RU')}</td>
                          <td className="text-right font-mono text-sm text-slate-500">
                            {li.estimatedUnitPrice.toLocaleString('ru-RU')}
                          </td>
                          <td className="text-right font-mono text-sm text-slate-900 font-semibold">
                            {(li.estimatedTotalPrice / 1_000_000).toFixed(2)}M
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-white">
                        <td colSpan={5} className="text-right text-xs text-slate-500 font-medium px-4 py-3">
                          ИТОГО ОЦЕНОЧНО:
                        </td>
                        <td className="text-right font-mono text-lg font-bold text-slate-900 px-4 py-3">
                          {(totalAmount / 1_000_000).toFixed(2)}M {pr.currency}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Justification */}
              <div className="card space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Обоснование закупки</p>
                <p className="text-sm text-slate-700 leading-relaxed">{pr.justification}</p>
                {pr.statementOfWork && (
                  <>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-3">Техническое задание</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{pr.statementOfWork}</p>
                  </>
                )}
              </div>

              {/* Attachments stub */}
              <div className="card">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5" /> Вложения
                  </p>
                  <button className="btn-ghost text-xs">+ Загрузить</button>
                </div>
                {pr.attachments?.length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">
                    Документы не прикреплены
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tab — Lots */}
          {activeTab === 'lots' && (
            <div className="card">
              <LotSplitter pr={pr} />
            </div>
          )}

          {/* Tab — History */}
          {activeTab === 'history' && (
            <div className="card space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> История изменений
              </p>
              {[
                { who: pr.requesterName,   date: pr.createdAt ?? '',                  event: 'Создал заявку и направил на согласование' },
                { who: 'Каримов С.Б.',     date: '2025-03-24T09:15:00Z',             event: 'Утвердил (Начальник отдела)' },
                { who: 'Система',          date: '2025-03-24T09:16:00Z',             event: 'Заявка направлена директору по закупкам' },
              ].map((h, i) => (
                <div key={i} className="flex gap-3 text-sm">
                  <div className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[10px] text-slate-500 font-semibold">
                    {h.who.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                  </div>
                  <div className="flex-1">
                    <p className="text-slate-700">
                      <span className="font-medium text-slate-800">{h.who}</span> — {h.event}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {h.date ? new Date(h.date).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT — Sidebar: approval flow */}
        <div className="space-y-5">
          {/* Approval flow */}
          <div className="card">
            <ApprovalFlow
              steps={pr.approvalWorkflow}
              currentStepIndex={currentStep}
            />
            {userCanApprove && pr.status === 'pending_approval' && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs text-amber-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Ожидается ваше решение
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActionModal('rejected')}
                    className="flex-1 btn-secondary text-red-400 border-red-500/20 hover:bg-red-500/10 text-xs py-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Отклонить
                  </button>
                  <button
                    onClick={() => setActionModal('approved')}
                    className="flex-1 btn-primary bg-emerald-600 hover:bg-emerald-500 text-xs py-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Утвердить
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick info */}
          <div className="card space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Информация</p>
            {[
              ['Отдел',        pr.departmentName],
              ['Инициатор',    pr.requesterName],
              ['Позиций',      pr.lineItems.length],
              ['Создано',      pr.createdAt ? new Date(pr.createdAt).toLocaleDateString('ru-RU') : '—'],
              ['Обновлено',    pr.updatedAt ? new Date(pr.updatedAt).toLocaleDateString('ru-RU') : '—'],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between text-sm">
                <span className="text-slate-600">{k}</span>
                <span className="text-slate-700 font-medium text-right max-w-[160px] truncate">{v as string}</span>
              </div>
            ))}
          </div>

          {/* Actions */}
          {pr.status === 'approved' && (
            <div className="card space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Следующий шаг</p>
              <p className="text-xs text-slate-400">Заявка утверждена. Разбейте на лоты и запустите RFQ.</p>
              <button
                onClick={() => setActiveTab('lots')}
                className="btn-primary w-full justify-center"
              >
                <Scissors className="w-4 h-4" /> Перейти к лотам
              </button>
            </div>
          )}

          <button className="btn-ghost w-full justify-center text-xs">
            <Download className="w-3.5 h-3.5" /> Скачать PDF (заявка)
          </button>
        </div>
      </div>
    </div>
  );
}
