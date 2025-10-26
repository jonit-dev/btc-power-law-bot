import { useState } from 'react';
import { TrendingUp, Calendar, DollarSign, Target, Activity, ChevronDown } from 'lucide-react';

interface BacktestResult {
  id: string;
  strategy: string;
  dateRange: string;
  totalTrades: number;
  winRate: number;
  totalProfit: number;
  maxDrawdown: number;
  sharpeRatio: number;
  avgTrade: number;
}

interface TradeHistory {
  id: string;
  entryDate: string;
  exitDate: string;
  type: 'long' | 'short';
  entryPrice: number;
  exitPrice: number;
  profit: number;
  profitPercent: number;
}

export default function BacktestPage() {
  const [selectedStrategy, setSelectedStrategy] = useState('scalping');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1M');
  const [isRunning, setIsRunning] = useState(false);

  const backtestResults: BacktestResult[] = [
    {
      id: '1',
      strategy: 'Scalping',
      dateRange: 'Jan 2024 - Mar 2024',
      totalTrades: 342,
      winRate: 68.4,
      totalProfit: 12847.32,
      maxDrawdown: -8.2,
      sharpeRatio: 2.3,
      avgTrade: 37.56,
    },
    {
      id: '2',
      strategy: 'Momentum',
      dateRange: 'Jan 2024 - Mar 2024',
      totalTrades: 156,
      winRate: 72.1,
      totalProfit: 15234.89,
      maxDrawdown: -6.5,
      sharpeRatio: 2.8,
      avgTrade: 97.66,
    },
    {
      id: '3',
      strategy: 'Grid Trading',
      dateRange: 'Jan 2024 - Mar 2024',
      totalTrades: 289,
      winRate: 64.2,
      totalProfit: 9876.45,
      maxDrawdown: -12.3,
      sharpeRatio: 1.9,
      avgTrade: 34.17,
    },
  ];

  const tradeHistory: TradeHistory[] = [
    {
      id: '1',
      entryDate: '2024-03-15 09:23',
      exitDate: '2024-03-15 09:45',
      type: 'long',
      entryPrice: 67234.56,
      exitPrice: 67456.78,
      profit: 222.22,
      profitPercent: 0.33,
    },
    {
      id: '2',
      entryDate: '2024-03-15 10:12',
      exitDate: '2024-03-15 10:38',
      type: 'long',
      entryPrice: 67389.12,
      exitPrice: 67598.45,
      profit: 209.33,
      profitPercent: 0.31,
    },
    {
      id: '3',
      entryDate: '2024-03-15 11:05',
      exitDate: '2024-03-15 11:28',
      type: 'short',
      entryPrice: 67534.89,
      exitPrice: 67423.12,
      profit: 111.77,
      profitPercent: 0.17,
    },
    {
      id: '4',
      entryDate: '2024-03-15 12:34',
      exitDate: '2024-03-15 13:02',
      type: 'long',
      entryPrice: 67298.34,
      exitPrice: 67189.56,
      profit: -108.78,
      profitPercent: -0.16,
    },
    {
      id: '5',
      entryDate: '2024-03-15 14:15',
      exitDate: '2024-03-15 14:52',
      type: 'long',
      entryPrice: 67156.78,
      exitPrice: 67445.23,
      profit: 288.45,
      profitPercent: 0.43,
    },
  ];

  const handleRunBacktest = () => {
    setIsRunning(true);
    setTimeout(() => setIsRunning(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <Activity className="text-cyan-400" size={28} />
          Strategy Backtesting
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="text-slate-400 text-sm mb-2 block">Strategy</label>
            <select
              value={selectedStrategy}
              onChange={(e) => setSelectedStrategy(e.target.value)}
              className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
            >
              <option value="scalping">Scalping</option>
              <option value="momentum">Momentum Trading</option>
              <option value="arbitrage">Arbitrage</option>
              <option value="grid">Grid Trading</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 text-sm mb-2 block">Timeframe</label>
            <select
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(e.target.value)}
              className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
            >
              <option value="1W">1 Week</option>
              <option value="1M">1 Month</option>
              <option value="3M">3 Months</option>
              <option value="6M">6 Months</option>
              <option value="1Y">1 Year</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 text-sm mb-2 block">Initial Capital</label>
            <div className="relative">
              <input
                type="number"
                defaultValue="10000"
                className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">USD</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleRunBacktest}
          disabled={isRunning}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3 ${
            isRunning
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50'
          }`}
        >
          <Target size={24} />
          {isRunning ? 'Running Backtest...' : 'Run Backtest'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {backtestResults.map((result) => (
          <div
            key={result.id}
            className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-xl shadow-cyan-500/5 hover:shadow-cyan-500/10 transition-all duration-300 hover:scale-105 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">{result.strategy}</h3>
              <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/30">
                <TrendingUp className="text-cyan-400" size={20} />
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-400 text-sm mb-4">
              <Calendar size={14} />
              <span>{result.dateRange}</span>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Total Profit</span>
                <span className="text-green-400 font-bold">${result.totalProfit.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Win Rate</span>
                <span className="text-white font-semibold">{result.winRate}%</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Total Trades</span>
                <span className="text-white font-semibold">{result.totalTrades}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Sharpe Ratio</span>
                <span className="text-cyan-400 font-semibold">{result.sharpeRatio}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Max Drawdown</span>
                <span className="text-red-400 font-semibold">{result.maxDrawdown}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <DollarSign className="text-cyan-400" size={24} />
            Trade History
          </h3>
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 transition-all border border-slate-600/50">
            <span className="text-sm font-medium">Export CSV</span>
            <ChevronDown size={16} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-cyan-500/20">
                <th className="text-left text-slate-400 text-sm font-medium pb-3">Entry Date</th>
                <th className="text-left text-slate-400 text-sm font-medium pb-3">Exit Date</th>
                <th className="text-left text-slate-400 text-sm font-medium pb-3">Type</th>
                <th className="text-right text-slate-400 text-sm font-medium pb-3">Entry Price</th>
                <th className="text-right text-slate-400 text-sm font-medium pb-3">Exit Price</th>
                <th className="text-right text-slate-400 text-sm font-medium pb-3">Profit</th>
                <th className="text-right text-slate-400 text-sm font-medium pb-3">Profit %</th>
              </tr>
            </thead>
            <tbody>
              {tradeHistory.map((trade) => (
                <tr key={trade.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-4 text-white text-sm">{trade.entryDate}</td>
                  <td className="py-4 text-white text-sm">{trade.exitDate}</td>
                  <td className="py-4">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                      trade.type === 'long'
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      {trade.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 text-white text-sm text-right">${trade.entryPrice.toLocaleString()}</td>
                  <td className="py-4 text-white text-sm text-right">${trade.exitPrice.toLocaleString()}</td>
                  <td className={`py-4 text-sm text-right font-semibold ${
                    trade.profit >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {trade.profit >= 0 ? '+' : ''}${trade.profit.toFixed(2)}
                  </td>
                  <td className={`py-4 text-sm text-right font-semibold ${
                    trade.profitPercent >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {trade.profitPercent >= 0 ? '+' : ''}{trade.profitPercent.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-xl shadow-cyan-500/5">
          <h3 className="text-lg font-bold text-white mb-4">Performance Metrics</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Average Win</span>
              <span className="text-green-400 font-semibold">$156.34</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Average Loss</span>
              <span className="text-red-400 font-semibold">-$78.45</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Profit Factor</span>
              <span className="text-cyan-400 font-semibold">2.45</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Recovery Factor</span>
              <span className="text-white font-semibold">3.21</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">Avg Trade Duration</span>
              <span className="text-white font-semibold">24 min</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-xl shadow-cyan-500/5">
          <h3 className="text-lg font-bold text-white mb-4">Risk Analysis</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Max Consecutive Wins</span>
              <span className="text-green-400 font-semibold">12</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Max Consecutive Losses</span>
              <span className="text-red-400 font-semibold">5</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Risk/Reward Ratio</span>
              <span className="text-cyan-400 font-semibold">1:2.8</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-700/50">
              <span className="text-slate-400">Volatility</span>
              <span className="text-white font-semibold">12.3%</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">Value at Risk (95%)</span>
              <span className="text-red-400 font-semibold">-$234.56</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
