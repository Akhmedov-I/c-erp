'use client';
import { Users, Plus } from 'lucide-react';

export default function HRPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-violet-400" /> Управление персоналом
          </h1>
          <p className="text-slate-400 text-sm mt-1">Кадровый учёт, вахтовый метод, расчёт зарплат</p>
        </div>
        <button className="btn-primary"><Plus className="w-4 h-4" /> Новый сотрудник</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {['Штатный состав', 'Вахтовый учёт', 'Расчёт зарплат'].map((tab) => (
          <div key={tab} className="kpi-card cursor-pointer hover:border-brand-500/30 transition-colors">
            <p className="section-title text-sm">{tab}</p>
            <p className="text-slate-400 text-xs mt-1">В разработке — Фаза 1</p>
            <div className="badge-blue mt-2 w-fit">Скоро</div>
          </div>
        ))}
      </div>
    </div>
  );
}
