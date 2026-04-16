'use client';
import { Truck, Construction } from 'lucide-react';

export default function LogisticsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4 animate-fade-in">
      <div className="p-4 rounded-full bg-brand-500/10">
        <Truck className="w-12 h-12 text-brand-500" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">Логистика</h1>
      <p className="text-slate-500 max-w-md">
        Модуль управления логистикой находится в разработке. 
        Здесь будет отслеживание транспорта, экспедирование и таможенное оформление.
      </p>
      <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-700 text-sm">
        <Construction className="w-4 h-4" />
        В разработке (Phase 3)
      </div>
    </div>
  );
}
