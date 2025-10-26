import { ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react';

interface Trade {
  id: string;
  type: 'buy' | 'sell';
  amount: number;
  price: number;
  profit: number;
  time: string;
  status: 'completed' | 'pending';
}

export default function RecentTrades() {
  const trades: Trade[] = [
    { id: '1', type: 'buy', amount: 0.15, price: 67234.56, profit: 234.87, time: '2m ago', status: 'completed' },
    { id: '2', type: 'sell', amount: 0.08, price: 67189.23, profit: 156.43, time: '5m ago', status: 'completed' },
    { id: '3', type: 'buy', amount: 0.22, price: 67098.12, profit: 0, time: '8m ago', status: 'pending' },
    { id: '4', type: 'sell', amount: 0.12, price: 67245.89, profit: 189.21, time: '12m ago', status: 'completed' },
    { id: '5', type: 'buy', amount: 0.18, price: 67156.34, profit: 298.76, time: '15m ago', status: 'completed' },
  ];

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <Clock className="text-cyan-400" size={24} />
          Recent Trades
        </h3>
        <button className="text-cyan-400 text-sm font-medium hover:text-cyan-300 transition-colors">
          View All
        </button>
      </div>

      <div className="space-y-3">
        {trades.map((trade) => (
          <div
            key={trade.id}
            className="bg-slate-800/50 rounded-xl p-4 border border-cyan-500/10 hover:border-cyan-500/30 transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  trade.type === 'buy'
                    ? 'bg-green-500/20 border border-green-500/50'
                    : 'bg-red-500/20 border border-red-500/50'
                }`}>
                  {trade.type === 'buy' ? (
                    <ArrowDownRight className="text-green-400" size={20} />
                  ) : (
                    <ArrowUpRight className="text-red-400" size={20} />
                  )}
                </div>
                <div>
                  <p className="text-white font-semibold">
                    {trade.type === 'buy' ? 'BUY' : 'SELL'} {trade.amount} BTC
                  </p>
                  <p className="text-slate-400 text-sm">@ ${trade.price.toLocaleString()}</p>
                </div>
              </div>
              <div className="text-right">
                {trade.status === 'completed' ? (
                  <>
                    <p className={`font-semibold ${trade.profit > 0 ? 'text-green-400' : 'text-slate-400'}`}>
                      {trade.profit > 0 ? '+' : ''}${trade.profit.toFixed(2)}
                    </p>
                    <p className="text-slate-500 text-sm">{trade.time}</p>
                  </>
                ) : (
                  <>
                    <span className="inline-block px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-medium rounded border border-yellow-500/30">
                      Pending
                    </span>
                    <p className="text-slate-500 text-sm mt-1">{trade.time}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
