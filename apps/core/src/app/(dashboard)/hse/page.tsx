'use client';
import { ShieldAlert } from 'lucide-react';
export default function HSEPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><ShieldAlert className="w-6 h-6 text-red-400" /> HSE (Охрана труда)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Электронный наряд-допуск (e-PTW)', 'Валидация компетенций (НАКС)', 'Пространственный контроль конфликтов', 'LOTO процедуры', 'Карточки инцидентов (Near-Miss)', 'Root Cause Analysis (RCA)'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 6</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
