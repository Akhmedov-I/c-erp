'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FolderKanban, Plus, TrendingUp, Clock, AlertTriangle,
  CheckCircle, BarChart3, ArrowRight, Calendar, MapPin,
  DollarSign, Users, Activity
} from 'lucide-react';

import { cn } from '@/lib/utils';

// ─── Demo data (replace with Firestore subscription) ─────────
const DEMO_PROJECTS = [
  {
    id: 'prj-001',
    code: 'GZ-2025-01',
    name: 'Газопровод Навои–Бухара',
    customerName: 'АО "Узтрансгаз"',
    status: 'active' as const,
    contractValue: 12_400_000,
    currency: 'USD',
    startDate: '2025-11-01',
    endDate: '2027-03-31',
    location: 'Навоийская обл. — Бухарская обл.',
    progress: 23,
    cpi: 0.97,
    spi: 0.91,
    budgetConsumed: 2_850_000,
    totalBudget: 11_800_000,
  },
  {
    id: 'prj-002',
    code: 'KS-2025-02',
    name: 'Реконструкция КС Мубарек',
    customerName: 'ООО "PBG Engineering"',
    status: 'active' as const,
    contractValue: 4_200_000,
    currency: 'USD',
    startDate: '2025-09-15',
    endDate: '2026-06-30',
    location: 'г. Мубарек, Кашкадарья',
    progress: 58,
    cpi: 1.02,
    spi: 1.05,
    budgetConsumed: 2_100_000,
    totalBudget: 3_980_000,
  },
  {
    id: 'prj-003',
    code: 'VP-2026-01',
    name: 'Водопровод Каракалпакстан',
    customerName: 'Минводхоз РУз',
    status: 'planning' as const,
    contractValue: 8_700_000,
    currency: 'USD',
    startDate: '2026-06-01',
    endDate: '2028-05-31',
    location: 'Республика Каракалпакстан',
    progress: 0,
    cpi: 0,
    spi: 0,
    budgetConsumed: 0,
    totalBudget: 8_200_000,
  },
];

const STATUS_CONFIG = {
  active:    { label: 'Активен',    class: 'badge-green' },
  planning:  { label: 'Планирование', class: 'badge-amber' },
  on_hold:   { label: 'Приостановлен', class: 'badge-gray' },
  completed: { label: 'Завершён',   class: 'badge-blue' },
  cancelled: { label: 'Отменён',    class: 'badge-red' },
};

function PerformanceIndicator({ value, label, inverted }: { value: number; label: string; inverted?: boolean }) {
  const good = inverted ? value < 1 : value >= 1;
  const color = value === 0 ? 'text-slate-400' : good ? 'text-emerald-600' : value > 0.9 ? 'text-amber-500' : 'text-red-500';
  return (
    <div className="text-center">
      <p className={cn('text-base font-bold font-mono', color)}>{value > 0 ? value.toFixed(2) : '—'}</p>
      <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
    </div>
  );
}

export default function ProjectsPage() {
  const projects = DEMO_PROJECTS;
  const totalActive = projects.filter(p => p.status === 'active').length;
  const totalValue = projects.reduce((s, p) => s + p.contractValue, 0);
  const avgProgress = projects
    .filter(p => p.status === 'active')
    .reduce((s, p) => s + p.progress, 0) / (totalActive || 1);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-brand-400" />
            Управление проектами
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Бюджет, P&L, ежедневные и еженедельные отчеты, EVM-контроллинг
          </p>
        </div>
        <Link href="/projects/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Новый проект
        </Link>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Активных проектов', value: totalActive, icon: Activity, color: 'text-brand-500', bg: 'bg-brand-500/10' },
          { label: 'Общий портфель', value: `$${(totalValue / 1e6).toFixed(1)}M`, icon: DollarSign, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Ср. прогресс', value: `${avgProgress.toFixed(0)}%`, icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'В планировании', value: projects.filter(p => p.status === 'planning').length, icon: Calendar, color: 'text-amber-500', bg: 'bg-amber-500/10' },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="kpi-card">
              <div className={cn('p-2 rounded-lg w-fit', k.bg)}>
                <Icon className={cn('w-5 h-5', k.color)} />
              </div>
              <p className="kpi-value">{k.value}</p>
              <p className="kpi-label">{k.label}</p>
            </div>
          );
        })}
      </div>

      {/* Projects Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <p className="section-title">Портфель проектов</p>
          <div className="flex gap-2">
            {(['active', 'planning', 'completed'] as const).map(s => (
              <button key={s} className={cn('btn-ghost text-xs', s === 'active' && 'text-brand-500')}>
                {STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {projects.map((project) => {
            const statusCfg = STATUS_CONFIG[project.status];
            const pctConsumed = project.totalBudget > 0
              ? (project.budgetConsumed / project.totalBudget) * 100 : 0;

            return (
              <div
                key={project.id}
                className="border border-slate-100 rounded-xl p-4 hover:border-brand-500/30 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start gap-4">
                  {/* Left: Project info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded">
                        {project.code}
                      </span>
                      <span className={cn('badge', statusCfg.class)}>{statusCfg.label}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-800 group-hover:text-brand-500 transition-colors truncate">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-4 mt-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> {project.customerName}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {project.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(project.startDate).toLocaleDateString('ru-RU', { month: 'short', year: 'numeric' })}
                        {' – '}
                        {new Date(project.endDate).toLocaleDateString('ru-RU', { month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {/* Center: Progress */}
                  <div className="hidden lg:flex flex-col items-center gap-1 min-w-[80px]">
                    <div className="relative w-14 h-14">
                      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
                        <circle cx="20" cy="20" r="16" fill="none" stroke="#f1f5f9" strokeWidth="4" />
                        <circle
                          cx="20" cy="20" r="16" fill="none"
                          stroke={project.progress > 0 ? '#6366f1' : '#e2e8f0'}
                          strokeWidth="4"
                          strokeDasharray={`${(project.progress / 100) * 100.5} 100.5`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-700">
                        {project.progress}%
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">Прогресс</p>
                  </div>

                  {/* Right: EVM + finances */}
                  <div className="hidden md:flex items-center gap-6">
                    <PerformanceIndicator value={project.cpi} label="CPI" />
                    <PerformanceIndicator value={project.spi} label="SPI" />
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-800 font-mono">
                        ${(project.contractValue / 1e6).toFixed(2)}M
                      </p>
                      <p className="text-[10px] text-slate-400">Контракт</p>
                      <div className="mt-1 w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all',
                            pctConsumed > 80 ? 'bg-red-400' : pctConsumed > 60 ? 'bg-amber-400' : 'bg-emerald-400'
                          )}
                          style={{ width: `${pctConsumed}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        ${(project.budgetConsumed / 1e6).toFixed(1)}M / ${(project.totalBudget / 1e6).toFixed(1)}M
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <Link
                      href={`/projects/${project.id}/budget`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-600 text-slate-600 transition-colors flex items-center gap-1"
                    >
                      <BarChart3 className="w-3 h-3" /> Бюджет
                    </Link>
                    <Link
                      href={`/projects/${project.id}/pnl`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 hover:text-emerald-600 text-slate-600 transition-colors flex items-center gap-1"
                    >
                      <TrendingUp className="w-3 h-3" /> P&L
                    </Link>
                    <Link
                      href={`/projects/${project.id}/daily-report`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-amber-50 hover:text-amber-600 text-slate-600 transition-colors flex items-center gap-1"
                    >
                      <Clock className="w-3 h-3" /> Дневной
                    </Link>
                    <Link
                      href={`/projects/${project.id}/weekly-report`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-violet-50 hover:text-violet-600 text-slate-600 transition-colors flex items-center gap-1"
                    >
                      <Activity className="w-3 h-3" /> Недельный
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
