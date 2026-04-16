'use client';
import { FolderOpen } from 'lucide-react';
export default function DocumentsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><FolderOpen className="w-6 h-6 text-yellow-400" /> Документооборот</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Проектная документация', 'Реестр исполнительной документации', 'Версионирование', 'Маршруты согласования', 'BIM интеграция'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 5</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
