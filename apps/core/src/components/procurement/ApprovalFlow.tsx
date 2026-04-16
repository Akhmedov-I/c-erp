'use client';
import {
  CheckCircle2, Clock, XCircle, User, ChevronRight, AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROLE_LABELS, getWorkflowStatus } from '@/lib/approvalEngine';
import type { ApprovalStep } from '@/types/procurement';

interface Props {
  steps: ApprovalStep[];
  currentStepIndex: number;
  compact?: boolean;
}

const STEP_ICONS = {
  approved:  { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30' },
  rejected:  { icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-500/15',     border: 'border-red-500/30'     },
  pending:   { icon: Clock,        color: 'text-slate-500',   bg: 'bg-white',    border: 'border-slate-200'   },
  delegated: { icon: User,         color: 'text-blue-400',    bg: 'bg-blue-500/15',    border: 'border-blue-500/30'    },
};

export default function ApprovalFlow({ steps, currentStepIndex, compact }: Props) {
  const overallStatus = getWorkflowStatus(steps);

  if (steps.length === 0) return null;

  if (compact) {
    // Compact mini-stepper row for table cells
    return (
      <div className="flex items-center gap-1">
        {steps.map((step, i) => {
          const cfg = STEP_ICONS[step.status] ?? STEP_ICONS.pending;
          const Icon = cfg.icon;
          return (
            <div
              key={step.stepId}
              title={`${ROLE_LABELS[step.approverRole] ?? step.approverRole}: ${step.status === 'approved' ? 'Утверждено' : step.status === 'rejected' ? 'Отклонено' : 'Ожидает'}`}
              className={cn('w-5 h-5 rounded-full border flex items-center justify-center shrink-0', cfg.bg, cfg.border)}
            >
              <Icon className={cn('w-2.5 h-2.5', cfg.color)} />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Маршрут согласования
        </p>
        {overallStatus === 'approved' && <span className="badge-green">Утверждено</span>}
        {overallStatus === 'rejected' && <span className="badge-red">Отклонено</span>}
        {overallStatus === 'pending_approval' && <span className="badge-amber">Ожидает ({currentStepIndex + 1} из {steps.length})</span>}
      </div>

      <div className="space-y-0">
        {steps.map((step, i) => {
          const cfg = STEP_ICONS[step.status] ?? STEP_ICONS.pending;
          const Icon = cfg.icon;
          const isCurrent = i === currentStepIndex && step.status === 'pending';

          return (
            <div key={step.stepId} className="flex gap-3">
              {/* Timeline */}
              <div className="flex flex-col items-center">
                <div className={cn(
                  'w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all',
                  cfg.bg, cfg.border,
                  isCurrent && 'ring-2 ring-amber-500/40 ring-offset-2 ring-offset-surface-900'
                )}>
                  <Icon className={cn('w-3.5 h-3.5', cfg.color)} />
                </div>
                {i < steps.length - 1 && (
                  <div className={cn(
                    'w-0.5 flex-1 mt-1 min-h-[20px]',
                    step.status === 'approved' ? 'bg-emerald-500/30' : 'bg-slate-100'
                  )} />
                )}
              </div>

              {/* Content */}
              <div className={cn(
                'flex-1 pb-4',
                i === steps.length - 1 && 'pb-0'
              )}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className={cn(
                      'text-sm font-medium',
                      isCurrent ? 'text-amber-300' :
                      step.status === 'approved' ? 'text-emerald-400' :
                      step.status === 'rejected' ? 'text-red-400' :
                      'text-slate-500'
                    )}>
                      {step.approverName ?? (ROLE_LABELS[step.approverRole] ?? step.approverRole)}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      SLA: {step.slaHours}ч
                      {isCurrent && <span className="text-amber-600 ml-2">• Ожидает действия</span>}
                    </p>
                  </div>
                  {step.actionAt && (
                    <p className="text-[10px] text-slate-600">
                      {new Date(step.actionAt).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
                {step.comment && (
                  <div className={cn(
                    'mt-1.5 text-xs px-2.5 py-1.5 rounded-lg border',
                    step.status === 'rejected' ? 'bg-red-500/10 border-red-500/20 text-red-300' : 'bg-white border-slate-200 text-slate-500'
                  )}>
                    {step.status === 'rejected' && <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5" />}
                    {step.comment}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
