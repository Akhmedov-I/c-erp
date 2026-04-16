'use client';
import { DollarSign } from 'lucide-react';
export default function FinancePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
        <DollarSign className="w-6 h-6 text-emerald-400" /> Финансы
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['БДР', 'БДДС', 'Управленческий баланс', 'CVR (Cost-Value Reconciliation)', 'EVM & S-кривые', 'Налоговый учёт'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 3</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
