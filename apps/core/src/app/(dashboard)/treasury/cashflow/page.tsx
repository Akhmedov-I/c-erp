'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Download, Filter, TrendingUp, TrendingDown, RefreshCcw, Landmark
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';

export default function CashFlowPage() {
  // Demo data for 13-week forecast
  const DEMO_WEEKS = Array.from({ length: 13 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + (i * 7));
    const weekStr = `W${i + 1} (${d.getDate()}.${d.getMonth() + 1})`;
    
    // Generate some random plausible business numbers
    const inflow = Math.floor(Math.random() * 500) + 200; // 200M to 700M
    const outflow = Math.floor(Math.random() * 400) + 150; // 150M to 550M
    const net = inflow - outflow;
    
    return {
      week: weekStr,
      inflow,
      outflow,
      net,
      // Breakdown
      inflowAR: Math.floor(inflow * 0.8),
      inflowAdvances: inflow - Math.floor(inflow * 0.8),
      outflowSuppliers: Math.floor(outflow * 0.5),
      outflowPayroll: i % 4 === 0 ? Math.floor(outflow * 0.3) : 0, // Payroll end of month
      outflowTaxes: i % 4 === 1 ? Math.floor(outflow * 0.15) : 0,
    };
  });

  // Calculate cumulative balance assuming starting balance
  let currentBalance = 1500; // Start with 1.5B
  const chartData = DEMO_WEEKS.map(w => {
    currentBalance += w.net;
    return {
      ...w,
      balance: currentBalance
    };
  });

  const aggregate = {
    totalIn: DEMO_WEEKS.reduce((sum, w) => sum + w.inflow, 0),
    totalOut: DEMO_WEEKS.reduce((sum, w) => sum + w.outflow, 0),
    netChange: DEMO_WEEKS.reduce((sum, w) => sum + w.net, 0),
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link href="/treasury" className="hover:text-white transition-colors flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> В казначейство
            </Link>
            <span>/</span>
            <span>Прогноз ликвидности</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-brand-400" />
            13-Week Cash Flow Forecast
          </h1>
          <p className="text-slate-500 text-sm mt-1">Скользящий прогноз движения денежных средств на 13 недель</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="btn-secondary py-2"><Filter className="w-4 h-4 mr-2" /> Фильтр</button>
          <button className="btn-secondary py-2"><Download className="w-4 h-4 mr-2" /> Экспорт (XLSX)</button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Landmark className="w-4 h-4" /> Текущий остаток
          </div>
          <p className="text-2xl font-bold text-slate-900">1 500.0 <span className="text-sm text-slate-400 font-normal">МЛН UZS</span></p>
        </div>
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <TrendingUp className="w-4 h-4" /> Прогноз поступлений
          </div>
          <p className="text-2xl font-bold text-emerald-400">+{aggregate.totalIn.toLocaleString('ru')} <span className="text-sm text-slate-400 font-normal">МЛН UZS</span></p>
        </div>
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-rose-400 mb-2">
            <TrendingDown className="w-4 h-4" /> Прогноз выплат
          </div>
          <p className="text-2xl font-bold text-rose-400">-{aggregate.totalOut.toLocaleString('ru')} <span className="text-sm text-slate-400 font-normal">МЛН UZS</span></p>
        </div>
        <div className="glass p-4 rounded-xl border border-white/[0.05]">
          <div className="flex items-center gap-2 text-brand-400 mb-2">
            <RefreshCcw className="w-4 h-4" /> Расчётный остаток (W13)
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {(1500 + aggregate.netChange).toLocaleString('ru')} <span className="text-sm text-slate-400 font-normal">МЛН UZS</span>
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="glass p-6 rounded-xl border border-white/[0.05]">
        <h3 className="text-lg font-bold text-slate-900 mb-6">График ликвидности</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickMargin={10} />
              <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(value) => `${value}M`} />
              <Tooltip 
                cursor={{ fill: '#ffffff05' }}
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                itemStyle={{ color: '#f8fafc' }}
                formatter={(value: number) => [`${value} млн UZS`, '']}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <ReferenceLine y={0} stroke="#475569" />
              <Bar dataKey="inflow" name="Входящие (Inflows)" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="outflow" name="Исходящие (Outflows)" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="balance" name="Остаток (Ending Balance)" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table */}
      <div className="glass rounded-xl border border-white/[0.05] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-white border-b border-white/[0.05]">
            <tr>
              <th className="px-4 py-3 font-semibold w-[200px] sticky left-0 bg-white z-10">Статья (млн UZS)</th>
              {chartData.map(w => (
                <th key={w.week} className="px-4 py-3 font-semibold text-right min-w-[100px] whitespace-nowrap">{w.week}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {/* INFLOWS */}
            <tr className="bg-slate-50">
              <td className="px-4 py-3 font-bold text-emerald-400 sticky left-0 bg-white z-10 border-r border-white/[0.05]">ПОСТУПЛЕНИЯ</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right font-bold text-emerald-400">{w.inflow}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">От Заказчиков (A/R)</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">{w.inflowAR}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">Авансы полученные</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">{w.inflowAdvances}</td>)}
            </tr>

            {/* OUTFLOWS */}
            <tr className="bg-slate-50">
              <td className="px-4 py-3 font-bold text-rose-400 sticky left-0 bg-white z-10 border-r border-white/[0.05]">ВЫПЛАТЫ</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right font-bold text-rose-400">-{w.outflow}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">Поставщикам (МТР)</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">-{w.outflowSuppliers}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">Зарплата (ФОТ)</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">{w.outflowPayroll ? `-${w.outflowPayroll}` : '-'}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">Налоги и сборы</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">{w.outflowTaxes ? `-${w.outflowTaxes}` : '-'}</td>)}
            </tr>
            <tr>
              <td className="px-4 py-3 text-slate-700 sticky left-0 bg-white z-10">Прочие (OPEX)</td>
              {chartData.map(w => <td key={w.week} className="px-4 py-3 text-right text-slate-500">-{w.outflow - w.outflowSuppliers - w.outflowPayroll - w.outflowTaxes}</td>)}
            </tr>

            {/* NET & BALANCE */}
            <tr className="border-t-2 border-brand-500/50 bg-brand-950/20">
              <td className="px-4 py-4 font-bold text-slate-900 sticky left-0 bg-white z-10 border-r border-brand-500/20">Чистый ден. поток</td>
              {chartData.map(w => (
                <td key={w.week} className={`px-4 py-4 text-right font-bold ${w.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {w.net > 0 ? '+' : ''}{w.net}
                </td>
              ))}
            </tr>
            <tr className="bg-brand-900/30">
              <td className="px-4 py-4 font-bold text-white sticky left-0 bg-white z-10 border-r border-brand-500/20 text-lg">ОСТАТОК ДС НА КОНЕЦ</td>
              {chartData.map(w => (
                <td key={w.week} className="px-4 py-4 text-right font-bold text-brand-300 text-lg">
                  {w.balance}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
