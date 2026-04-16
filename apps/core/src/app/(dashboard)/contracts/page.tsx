'use client';
import { FileText } from 'lucide-react';
export default function ContractsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FileText className="w-6 h-6 text-amber-400" /> Контракты и актирование</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Реестр договоров', 'Back-to-Back контракты', 'Электронное актирование', 'ЭСФ (Didox.uz + E-IMZO)', 'Гарантийные удержания', 'Change Orders'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 5</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
