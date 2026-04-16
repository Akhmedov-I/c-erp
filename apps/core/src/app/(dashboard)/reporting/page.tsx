'use client';
import { BarChart3 } from 'lucide-react';
export default function ReportingPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><BarChart3 className="w-6 h-6 text-green-400" /> Отчётность и BI</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['CEO Dashboard KPI', 'Project Dashboard', 'Finance Dashboard (CVR, Cash Flow)', 'HSE Отчёты', 'Кастомные отчёты (Excel/PDF)'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Фаза 7</p><div className="badge-blue mt-2 w-fit">Скоро</div></div>
        ))}
      </div>
    </div>
  );
}
