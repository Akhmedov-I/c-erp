'use client';
import { Truck } from 'lucide-react';
export default function EquipmentPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Truck className="w-6 h-6 text-indigo-400" /> Техника и МТО</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Реестр техники', 'IoT телеметрия (GPS, моточасы)', 'Путевые листы (авто + ручной)', 'CMMS (предиктивное ТО)', 'Заказ-наряды на ремонт', 'TCO калькулятор'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 6</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
