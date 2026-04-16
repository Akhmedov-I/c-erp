'use client';
import { Settings } from 'lucide-react';
export default function SettingsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Settings className="w-6 h-6 text-slate-500" /> Настройки системы</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {['Управление пользователями', 'Роли и права доступа (RBAC)', 'Feature Flags (Модули)', 'Компания и реквизиты', 'Интеграции (ЭДО, банк)', 'Аудит и логи'].map((m) => (
          <div key={m} className="kpi-card"><p className="section-title text-sm">{m}</p><p className="text-slate-400 text-xs mt-1">Системный</p><div className="badge-gray mt-2 w-fit">Admin</div></div>
        ))}
      </div>
    </div>
  );
}
