'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  FileText, TrendingUp, AlertTriangle, CheckCircle2, Search, Filter, Briefcase, Plus
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

export default function RevenueDashboard() {
  const [search, setSearch] = useState('');

  // Demo data for charts
  const monthlyRevenue = [
    { month: 'Янв', plan: 12000, fact: 11500 },
    { month: 'Фев', plan: 15000, fact: 16200 },
    { month: 'Мар', plan: 18000, fact: 17500 },
    { month: 'Апр', plan: 22000, fact: 0 },
    { month: 'Май', plan: 25000, fact: 0 },
  ];

  const contracts = [
    { id: 'CON-001', client: 'Enter Engineering', project: 'НГМК Завод №3', value: '120.5B UZS', progress: 45, status: 'ACTIVE' },
    { id: 'CON-002', client: 'Saneg', project: 'Фергана НПЗ', value: '45.0B UZS', progress: 80, status: 'ACTIVE' },
    { id: 'CON-003', client: 'Узбекнефтегаз', project: 'Мубарек ГПЗ', value: '12.3B UZS', progress: 100, status: 'COMPLETED' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-brand-400" />
            Управление доходами
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Контракты заказчиков, выполнение (Ф2/Ф3), АВР и контроль дебиторской задолженности
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/revenue/contracts/new" className="btn-primary py-2 px-4 shadow-lg shadow-brand-500/20">
            <Plus className="w-4 h-4 mr-2" /> Новый контракт
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Briefcase className="w-4 h-4 text-brand-400" /> Портфель заказов (Backlog)
          </div>
          <p className="text-2xl font-bold text-slate-900">450.2 <span className="text-sm text-slate-400 font-normal">МЛРД UZS</span></p>
          <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> +12% к прошлому году
          </p>
        </div>
        
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <FileText className="w-4 h-4 text-indigo-400" /> Выполнение (YTD)
          </div>
          <p className="text-2xl font-bold text-slate-900">85.4 <span className="text-sm text-slate-400 font-normal">МЛРД UZS</span></p>
          <div className="w-full bg-white rounded-full h-1.5 mt-3">
            <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: '35%' }}></div>
          </div>
          <p className="text-xs text-slate-400 mt-1">35% от годового плана</p>
        </div>

        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Просроченная дебиторка
          </div>
          <p className="text-2xl font-bold text-amber-400">12.8 <span className="text-sm text-amber-500/50 font-normal">МЛРД UZS</span></p>
          <p className="text-xs text-amber-400/70 mt-2">У 3 заказчиков > 30 дней</p>
        </div>

        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Оплаченные счета
          </div>
          <p className="text-2xl font-bold text-slate-900">64.0 <span className="text-sm text-slate-400 font-normal">МЛРД UZS</span></p>
          <p className="text-xs text-slate-400 mt-2">Cash collection YTD</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="glass p-5 rounded-xl border border-white/[0.05] flex flex-col">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Признание выручки (Упр. учет)</h2>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickMargin={10} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v/1000}B`} />
                <Tooltip 
                  cursor={{ fill: '#ffffff05' }}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                />
                <Legend />
                <Bar dataKey="plan" name="План" fill="#334155" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fact" name="Факт (Ф2/Ф3)" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Contracts List */}
        <div className="glass p-5 rounded-xl border border-white/[0.05]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900">Активные контракты</h2>
            <Link href="/revenue/contracts" className="text-sm text-brand-400 hover:text-brand-300">Все контракты &rarr;</Link>
          </div>
          
          <div className="space-y-3">
            {contracts.map(c => (
              <div key={c.id} className="p-4 rounded-xl bg-white border border-white/[0.05] hover:border-slate-200 transition-colors cursor-pointer group">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-medium text-slate-800 group-hover:text-brand-400 transition-colors">
                    {c.client} <span className="text-slate-400 text-sm ml-2">{c.id}</span>
                  </div>
                  <div className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {c.status}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">{c.project}</span>
                  <span className="font-bold text-slate-700">{c.value}</span>
                </div>
                
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Выполнение (АВР)</span>
                    <span className="text-indigo-400 font-medium">{c.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-50 rounded-full h-1.5">
                    <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${c.progress}%` }}></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
