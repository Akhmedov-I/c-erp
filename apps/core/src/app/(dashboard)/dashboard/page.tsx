'use client';
import {
  FolderKanban, DollarSign, Users, ShieldAlert, TrendingUp,
  TrendingDown, AlertTriangle, CheckCircle2, Clock, ArrowRight,
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';

// ---- Mock data (replace with real Firestore queries) ----
const KPI_DATA = [
  {
    label:   'Активные проекты',
    value:   '12',
    icon:    FolderKanban,
    color:   'text-brand-400',
    bg:      'bg-brand-500/10',
    delta:   '+2 за квартал',
    up:      true,
  },
  {
    label:   'Выручка (УЗС)',
    value:   '₸ 47.2B',
    icon:    DollarSign,
    color:   'text-emerald-400',
    bg:      'bg-emerald-500/10',
    delta:   '+18.4% к плану',
    up:      true,
  },
  {
    label:   'Персонал',
    value:   '1 247',
    icon:    Users,
    color:   'text-violet-400',
    bg:      'bg-violet-500/10',
    delta:   '84 на вахте',
    up:      null,
  },
  {
    label:   'Инциденты HSE',
    value:   '3',
    icon:    ShieldAlert,
    color:   'text-amber-400',
    bg:      'bg-amber-500/10',
    delta:   '-5 к прошлому мес.',
    up:      true,
  },
];

const CASH_FLOW_DATA = [
  { month: 'Окт', incoming: 12400, outgoing: 9800 },
  { month: 'Ноя', incoming: 15200, outgoing: 11200 },
  { month: 'Дек', incoming: 9800,  outgoing: 13100 },
  { month: 'Янв', incoming: 18300, outgoing: 12400 },
  { month: 'Фев', incoming: 14700, outgoing: 10900 },
  { month: 'Мар', incoming: 21500, outgoing: 14200 },
];

const PROJECT_PROGRESS = [
  { name: 'Газопровод Навои–Бухара',   progress: 72, budget: 15400, status: 'active',   cpi: 0.97, spi: 1.02 },
  { name: 'КС Мубарек (расширение)',   progress: 45, budget: 8700,  status: 'active',   cpi: 1.04, spi: 0.91 },
  { name: 'Водопровод Каракалпакстан', progress: 88, budget: 4200,  status: 'active',   cpi: 0.89, spi: 1.08 },
  { name: 'Нефтепровод Фергана',       progress: 15, budget: 22100, status: 'planning', cpi: null, spi: null },
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:   'badge-green',
    planning: 'badge-blue',
    on_hold:  'badge-amber',
    completed:'badge-gray',
  };
  const label: Record<string, string> = {
    active:   'Активен',
    planning: 'Планирование',
    on_hold:  'На паузе',
    completed:'Завершён',
  };
  return <span className={cn('badge', map[status] ?? 'badge-gray')}>{label[status] ?? status}</span>;
}

function CPIBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-400 text-xs">—</span>;
  const color = value >= 1 ? 'text-emerald-400' : value >= 0.9 ? 'text-amber-400' : 'text-red-400';
  const Icon  = value >= 1 ? TrendingUp : TrendingDown;
  return (
    <span className={cn('flex items-center gap-1 text-xs font-medium', color)}>
      <Icon className="w-3 h-3" /> {value.toFixed(2)}
    </span>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass p-3 text-xs space-y-1">
      <p className="font-semibold text-slate-700">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name === 'incoming' ? 'Входящие' : 'Исходящие'}: {(p.value / 1000).toFixed(1)}B UZS
        </p>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const { profile } = useAuthStore();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Добро пожаловать, {profile?.displayName?.split(' ')[0] ?? 'пользователь'} 👋
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Сводка по холдингу PBG — актуально на сегодня
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge-green flex items-center gap-1.5">
            <span className="dot-green animate-pulse" />
            Система работает
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KPI_DATA.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="kpi-card">
              <div className="flex items-start justify-between">
                <div className={cn('p-2 rounded-lg', kpi.bg)}>
                  <Icon className={cn('w-5 h-5', kpi.color)} />
                </div>
                {kpi.up === true  && <TrendingUp  className="w-4 h-4 text-emerald-400" />}
                {kpi.up === false && <TrendingDown className="w-4 h-4 text-red-400" />}
              </div>
              <div>
                <p className="kpi-value">{kpi.value}</p>
                <p className="kpi-label mt-0.5">{kpi.label}</p>
              </div>
              <p className={kpi.up === true ? 'kpi-delta-up' : kpi.up === false ? 'kpi-delta-down' : 'text-xs text-slate-400'}>
                {kpi.delta}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Cash Flow chart */}
        <div className="card xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="section-title">Движение денежных средств</p>
              <p className="section-subtitle">млн UZS за последние 6 месяцев</p>
            </div>
            <Link href="/finance" className="btn-ghost text-xs">Подробнее <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={CASH_FLOW_DATA} barGap={4} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} unit="M" />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="incoming" fill="#6366f1" radius={[4, 4, 0, 0]} name="incoming" />
              <Bar dataKey="outgoing" fill="#f59e0b" radius={[4, 4, 0, 0]} name="outgoing" />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-slate-400"><span className="w-2.5 h-2.5 rounded-sm bg-brand-500" /> Входящие</span>
            <span className="flex items-center gap-1.5 text-xs text-slate-400"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Исходящие</span>
          </div>
        </div>

        {/* Alerts */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between mb-1">
            <p className="section-title">Требуют внимания</p>
            <span className="badge-red">5</span>
          </div>
          {[
            { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', text: 'Бюджет проекта КС Мубарек превышен на 4.2%', time: '2 ч назад' },
            { icon: Clock,         color: 'text-red-400',   bg: 'bg-red-500/10',   text: 'Просрочен платёж субподрядчику "СМУ-14"', time: '5 ч назад' },
            { icon: ShieldAlert,   color: 'text-amber-400', bg: 'bg-amber-500/10', text: 'Наряд-допуск №847 истекает сегодня', time: '8:00' },
            { icon: CheckCircle2,  color: 'text-emerald-400',bg:'bg-emerald-500/10',text: 'Акт выполн. работ №23 подписан Заказчиком', time: 'Вчера' },
            { icon: AlertTriangle, color: 'text-red-400',   bg: 'bg-red-500/10',   text: 'Оборудование ТК-04 требует технического обслуживания', time: 'Вчера' },
          ].map((alert, i) => {
            const Icon = alert.icon;
            return (
              <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors cursor-pointer">
                <div className={cn('p-1.5 rounded-md shrink-0 mt-0.5', alert.bg)}>
                  <Icon className={cn('w-3.5 h-3.5', alert.color)} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-700 leading-snug">{alert.text}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">{alert.time}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Projects table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="section-title">Активные проекты</p>
            <p className="section-subtitle">CVR и прогресс по объектам</p>
          </div>
          <Link href="/projects" className="btn-secondary text-xs">Все проекты</Link>
        </div>
        <div className="table-wrap">
          <table className="table-base">
            <thead>
              <tr>
                <th>Проект</th>
                <th>Статус</th>
                <th>Прогресс</th>
                <th>Бюджет (млн. UZS)</th>
                <th>CPI</th>
                <th>SPI</th>
              </tr>
            </thead>
            <tbody>
              {PROJECT_PROGRESS.map((p, i) => (
                <tr key={i} className="cursor-pointer">
                  <td>
                    <p className="font-medium text-slate-800">{p.name}</p>
                  </td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>
                    <div className="flex items-center gap-2 min-w-[100px]">
                      <div className="progress-bar flex-1">
                        <div
                          className="progress-fill bg-gradient-to-r from-brand-600 to-brand-400"
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 w-8 text-right">{p.progress}%</span>
                    </div>
                  </td>
                  <td className="font-mono text-sm">{p.budget.toLocaleString('ru-RU')}</td>
                  <td><CPIBadge value={p.cpi} /></td>
                  <td><CPIBadge value={p.spi} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
