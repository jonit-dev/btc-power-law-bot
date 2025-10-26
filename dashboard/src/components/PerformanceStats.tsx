import { TrendingUp, Activity, DollarSign, Target } from 'lucide-react';

export default function PerformanceStats() {
  const stats = [
    {
      icon: DollarSign,
      label: 'Total Profit',
      value: '$12,847.32',
      change: '+24.5%',
      positive: true,
    },
    {
      icon: TrendingUp,
      label: 'Win Rate',
      value: '68.4%',
      change: '+5.2%',
      positive: true,
    },
    {
      icon: Activity,
      label: 'Active Trades',
      value: '7',
      change: '3 pending',
      positive: null,
    },
    {
      icon: Target,
      label: 'ROI',
      value: '18.7%',
      change: '+3.1%',
      positive: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-xl shadow-cyan-500/5 hover:shadow-cyan-500/10 transition-all duration-300 hover:scale-105"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/30">
              <stat.icon className="text-cyan-400" size={24} />
            </div>
            {stat.positive !== null && (
              <span className={`text-sm font-semibold ${stat.positive ? 'text-green-400' : 'text-red-400'}`}>
                {stat.change}
              </span>
            )}
          </div>
          <p className="text-slate-400 text-sm mb-1">{stat.label}</p>
          <p className="text-2xl font-bold text-white">{stat.value}</p>
          {stat.positive === null && (
            <p className="text-xs text-slate-500 mt-2">{stat.change}</p>
          )}
        </div>
      ))}
    </div>
  );
}
