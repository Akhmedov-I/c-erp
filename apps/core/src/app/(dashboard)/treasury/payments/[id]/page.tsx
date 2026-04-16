'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, CheckCircle2, XCircle, DollarSign, Landmark,
  Calendar, Building2, FileText, Loader2, Clock, CreditCard, ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPaymentRequest, updatePaymentRequest } from '@/lib/db/treasury';
import { canApprove, processApprovalAction, getWorkflowStatus, getCurrentStepIndex } from '@/lib/approvalEngine';
import ApprovalFlow from '@/components/procurement/ApprovalFlow';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import type { PaymentRequest, PaymentRequestStatus } from '@/types/treasury';

// Demo fallback
const DEMO_PRQ: PaymentRequest = {
  id: 'demo_prq1',
  prqNumber: 'PRQ-2025-0015',
  title: 'Аванс 30% — Запорная арматура PN40 (PO-021)',
  paymentType: 'advance',
  linkedPOId: 'po_1',
  linkedPONumber: 'PO-2025-021',
  vendorName: 'Turbo Equipment GmbH',
  bankDetails: {
    bankName: 'Deutsche Bank AG',
    accountNumber: 'DE89370400440532013000',
    tin: '123456789',
  },
  currency: 'USD',
  amount: 39_800,
  vatRate: 0,
  vatAmount: 0,
  fromAccountId: 'acc2',
  fromAccountName: 'Валютный счёт USD (Asaka Bank)',
  projectId: 'proj_1',
  projectName: 'Газопровод Навои–Бухара',
  paymentDate: '2025-04-01',
  purpose: 'Аванс 30% за поставку запорной арматуры PN40 по Договору №PO-2025-021 от 15.03.2025, счёт-фактура №INV-2025-0089',
  notes: 'Для получения статуса производства деталей в Германии обязательна предоплата.',
  status: 'pending_approval',
  approvalWorkflow: [
    { stepId: 's1', order: 1, approverRole: 'finance_manager',     slaHours: 24, status: 'approved', approverName: 'Каримов Ш.', actionAt: '2025-03-24T10:00:00Z', comment: 'Бюджет согласован' },
    { stepId: 's2', order: 2, approverRole: 'cfo', slaHours: 48, status: 'pending' },
    { stepId: 's3', order: 3, approverRole: 'ceo', slaHours: 72, status: 'pending' },
  ],
  currentApprovalStep: 1,
  attachments: [],
  requesterId: 'user_1',
  requesterName: 'Расулов Дилшод Акмалович',
  createdAt: '2025-03-24T09:00:00Z',
  updatedAt: '2025-03-24T10:00:00Z',
};

const STATUS_CFG: Record<PaymentRequestStatus, { label: string; cls: string }> = {
  draft:            { label: 'Черновик',        cls: 'badge-gray'   },
  pending_approval: { label: 'На согласовании', cls: 'badge-amber'  },
  approved:         { label: 'Утверждено',       cls: 'badge-blue'   },
  rejected:         { label: 'Отклонено',        cls: 'badge-red'    },
  scheduled:        { label: 'Запланировано',    cls: 'badge-violet' },
  paid:             { label: 'Оплачено',          cls: 'badge-green'  },
  cancelled:        { label: 'Отменено',          cls: 'badge-gray'   },
};

const TYPE_LABELS: Record<string, string> = {
  advance: 'Аванс', milestone: 'Оплата по акту', final: 'Финальный расчёт',
  salary: 'Зарплата', tax: 'Налоги', overhead: 'Накладные', refund: 'Возврат',
};

function ActionModal({ action, onConfirm, onClose, loading }: {
  action: 'approved' | 'rejected' | 'paid';
  onConfirm: (comment: string) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const [comment, setComment] = useState('');
  const isPaid = action === 'paid';
  const isReject = action === 'rejected';

  const config = {
    paid:     { icon: CreditCard,  color: 'emerald', title: 'Подтвердить оплату', sub: 'Отметить как оплачено из системы', btn: 'Подтверждаю оплату' },
    approved: { icon: CheckCircle2, color: 'emerald', title: 'Утвердить платёж',  sub: 'Передать на следующий уровень',  btn: 'Утвердить' },
    rejected: { icon: XCircle,     color: 'red',     title: 'Отклонить платёж',   sub: 'Укажите причину отклонения',      btn: 'Отклонить' },
  }[action];
  const Icon = config.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card max-w-md w-full shadow-2xl animate-fade-in">
        <div className={cn('flex items-center gap-3 mb-4 p-3 rounded-xl',
          `bg-${config.color}-500/10 border border-${config.color}-500/20`
        )}>
          <Icon className={cn('w-6 h-6 shrink-0', `text-${config.color}-400`)} />
          <div>
            <p className={cn('font-semibold', `text-${config.color}-300`)}>{config.title}</p>
            <p className="text-xs text-slate-400 mt-0.5">{config.sub}</p>
          </div>
        </div>
        <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)}
          placeholder={isReject ? 'Причина отклонения (обязательно)...' : 'Комментарий (необязательно)...'}
          className="input resize-none mb-4" autoFocus />
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Отмена</button>
          <button
            onClick={() => onConfirm(comment)}
            disabled={loading || (isReject && !comment.trim())}
            className={cn('flex-1 btn-primary disabled:opacity-40',
              isReject ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'
            )}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {config.btn}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();

  const [prq, setPRQ] = useState<PaymentRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'approved' | 'rejected' | 'paid' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!id || id === 'demo_prq1') { setPRQ(DEMO_PRQ); setLoading(false); return; }
    getPaymentRequest(id).then((d) => { setPRQ(d ?? DEMO_PRQ); setLoading(false); });
  }, [id]);

  const handleAction = async (comment: string) => {
    if (!prq || !modal || !profile) return;
    setActionLoading(true);
    try {
      if (modal === 'paid') {
        await updatePaymentRequest(prq.id, { status: 'paid', paidAt: new Date().toISOString() });
        setPRQ({ ...prq, status: 'paid', paidAt: new Date().toISOString() });
        toast.success('Платёж отмечен как оплаченный');
      } else {
        const updatedSteps = processApprovalAction(prq.approvalWorkflow, profile.role, profile.uid, profile.displayName, modal, comment || undefined);
        const overallStatus = getWorkflowStatus(updatedSteps);
        const nextIdx = updatedSteps.findIndex(s => s.status === 'pending');
        const newStatus: PaymentRequestStatus = overallStatus === 'approved' ? 'approved' : overallStatus === 'rejected' ? 'rejected' : 'pending_approval';
        await updatePaymentRequest(prq.id, { approvalWorkflow: updatedSteps, currentApprovalStep: nextIdx === -1 ? updatedSteps.length : nextIdx, status: newStatus });
        setPRQ({ ...prq, approvalWorkflow: updatedSteps, status: newStatus });
        toast.success(modal === 'approved' ? 'Платёж утверждён' : 'Платёж отклонён');
      }
      setModal(null);
    } catch (err) { toast.error('Ошибка'); console.error(err); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-24"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!prq) return <div className="text-center py-24 text-slate-400">Поручение не найдено</div>;

  const status = STATUS_CFG[prq.status] ?? { label: prq.status, cls: 'badge-gray' };
  const userCanApprove = profile ? canApprove(prq.approvalWorkflow, profile.role, profile.uid) : false;
  const totalAmount = prq.amount + (prq.vatAmount ?? 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {modal && <ActionModal action={modal} onConfirm={handleAction} onClose={() => setModal(null)} loading={actionLoading} />}

      {/* Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => router.back()} className="btn-ghost mt-1 shrink-0"><ChevronLeft className="w-4 h-4" /></button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span className="font-mono text-sm text-brand-400">{prq.prqNumber}</span>
            <span className={cn('badge', status.cls)}>{status.label}</span>
            <span className="badge-gray text-xs">{TYPE_LABELS[prq.paymentType] ?? prq.paymentType}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">{prq.title}</h1>
          <p className="text-sm text-slate-400 mt-1">Инициатор: <span className="text-slate-500">{prq.requesterName}</span></p>
        </div>

        <div className="flex gap-2 shrink-0 flex-wrap justify-end">
          {userCanApprove && prq.status === 'pending_approval' && (
            <>
              <button onClick={() => setModal('rejected')} className="btn-danger"><XCircle className="w-4 h-4" /> Отклонить</button>
              <button onClick={() => setModal('approved')} className="btn-primary bg-emerald-600 hover:bg-emerald-500"><CheckCircle2 className="w-4 h-4" /> Утвердить</button>
            </>
          )}
          {prq.status === 'approved' && profile?.role === 'cfo' && (
            <button onClick={() => setModal('paid')} className="btn-primary bg-emerald-600 hover:bg-emerald-500"><CreditCard className="w-4 h-4" /> Отметить оплаченным</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main */}
        <div className="xl:col-span-2 space-y-5">
          {/* Amounts */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Сумма без НДС', value: prq.currency === 'USD' ? `$${prq.amount.toLocaleString()}` : `${(prq.amount / 1_000_000).toFixed(2)}M`, sub: prq.currency, color: 'text-slate-900' },
              { label: 'НДС',           value: prq.vatAmount ? (prq.currency === 'USD' ? `$${prq.vatAmount.toLocaleString()}` : `${(prq.vatAmount / 1_000_000).toFixed(2)}M`) : 'Без НДС', sub: `${prq.vatRate ?? 0}%`, color: 'text-slate-500' },
              { label: 'ИТОГО к оплате',value: prq.currency === 'USD' ? `$${totalAmount.toLocaleString()}` : `${(totalAmount / 1_000_000).toFixed(2)}M`, sub: prq.currency, color: 'text-emerald-400' },
            ].map(m => (
              <div key={m.label} className="glass p-4 rounded-xl">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">{m.label}</p>
                <p className={cn('text-xl font-bold font-mono', m.color)}>{m.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{m.sub}</p>
              </div>
            ))}
          </div>

          {/* Details */}
          <div className="card space-y-4">
            <p className="section-title">Детали платежа</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {[
                ['Получатель', prq.vendorName],
                ['Банк',       prq.bankDetails.bankName],
                ['Счёт',       prq.bankDetails.accountNumber],
                ['ИНН',        prq.bankDetails.tin ?? '—'],
                ['Проект',     prq.projectName],
                ['Дата оплаты',prq.paymentDate ? new Date(prq.paymentDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'],
                ['Со счёта',   prq.fromAccountName],
                prq.linkedPONumber ? ['Связан с PO', prq.linkedPONumber] : ['', ''],
              ].filter(([k]) => k).map(([k, v]) => (
                <div key={k as string} className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-medium text-slate-800 text-right max-w-[200px] truncate font-mono">{v as string}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Purpose */}
          <div className="card space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Назначение платежа</p>
            <p className="text-sm text-slate-700 leading-relaxed">{prq.purpose}</p>
            {prq.notes && (
              <>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2">Примечание</p>
                <p className="text-sm text-slate-500">{prq.notes}</p>
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="card">
            <ApprovalFlow steps={prq.approvalWorkflow} currentStepIndex={getCurrentStepIndex(prq.approvalWorkflow)} />
            {userCanApprove && prq.status === 'pending_approval' && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs text-amber-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Ожидается ваше решение</p>
                <div className="flex gap-2">
                  <button onClick={() => setModal('rejected')} className="flex-1 btn-secondary text-red-400 border-red-500/20 hover:bg-red-500/10 text-xs py-1.5"><XCircle className="w-3.5 h-3.5" /> Отклонить</button>
                  <button onClick={() => setModal('approved')} className="flex-1 btn-primary bg-emerald-600 hover:bg-emerald-500 text-xs py-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Утвердить</button>
                </div>
              </div>
            )}
          </div>

          {/* Linked PO */}
          {prq.linkedPONumber && (
            <div className="card space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Связанный документ</p>
              <Link href={`/procurement/orders/${prq.linkedPOId}`} className="flex items-center justify-between text-sm text-brand-400 hover:text-brand-300 transition-colors">
                <span className="font-mono">{prq.linkedPONumber}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Mark paid (CFO only, after full approval) */}
          {prq.status === 'approved' && profile?.role === 'cfo' && (
            <div className="card space-y-2">
              <p className="text-xs text-slate-400">Платёж полностью утверждён. Нажмите после фактического исполнения.</p>
              <button onClick={() => setModal('paid')} className="btn-primary w-full justify-center bg-emerald-600 hover:bg-emerald-500">
                <CreditCard className="w-4 h-4" /> Подтвердить оплату
              </button>
            </div>
          )}

          {/* Paid confirmation */}
          {prq.status === 'paid' && prq.paidAt && (
            <div className="glass p-4 rounded-xl border-emerald-500/20 space-y-1">
              <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Оплачено</p>
              <p className="text-xs text-slate-400">{new Date(prq.paidAt).toLocaleString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
