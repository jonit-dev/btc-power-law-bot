import { Power, Settings, Zap, Shield } from 'lucide-react';
import { useState } from 'react';

export default function BotControls() {
  const [isActive, setIsActive] = useState(false);
  const [strategy, setStrategy] = useState('scalping');

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <Zap className="text-cyan-400" size={24} />
          Bot Control
        </h3>
        <button className="p-2 rounded-lg bg-slate-700/50 text-slate-400 hover:bg-slate-700 transition-all border border-slate-600/50">
          <Settings size={20} />
        </button>
      </div>

      <div className="mb-6">
        <button
          onClick={() => setIsActive(!isActive)}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3 ${
            isActive
              ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50'
              : 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/30 hover:shadow-green-500/50'
          }`}
        >
          <Power size={24} />
          {isActive ? 'STOP BOT' : 'START BOT'}
        </button>

        {isActive && (
          <div className="mt-3 flex items-center justify-center gap-2 text-green-400 animate-pulse">
            <div className="w-2 h-2 bg-green-400 rounded-full shadow-lg shadow-green-400/50"></div>
            <span className="text-sm font-medium">Bot Active</span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-slate-400 text-sm mb-2 block">Trading Strategy</label>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
          >
            <option value="scalping">Scalping</option>
            <option value="momentum">Momentum Trading</option>
            <option value="arbitrage">Arbitrage</option>
            <option value="grid">Grid Trading</option>
          </select>
        </div>

        <div>
          <label className="text-slate-400 text-sm mb-2 block">Risk Level</label>
          <div className="flex gap-2">
            <button className="flex-1 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm font-medium border border-green-500/50 hover:bg-green-500/30 transition-all">
              Low
            </button>
            <button className="flex-1 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg text-sm font-medium border border-yellow-500/50 hover:bg-yellow-500/30 transition-all">
              Medium
            </button>
            <button className="flex-1 py-2 bg-slate-700/50 text-slate-400 rounded-lg text-sm font-medium border border-slate-600/50 hover:bg-slate-700 transition-all">
              High
            </button>
          </div>
        </div>

        <div>
          <label className="text-slate-400 text-sm mb-2 block">Max Trade Amount</label>
          <div className="relative">
            <input
              type="number"
              defaultValue="1000"
              className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">USD</span>
          </div>
        </div>

        <div>
          <label className="text-slate-400 text-sm mb-2 block">Stop Loss %</label>
          <input
            type="number"
            defaultValue="2.5"
            step="0.1"
            className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-all"
          />
        </div>

        <div className="pt-4 border-t border-cyan-500/20">
          <div className="flex items-center gap-3 text-cyan-400 bg-cyan-500/10 rounded-lg p-3 border border-cyan-500/30">
            <Shield size={20} />
            <div className="flex-1">
              <p className="text-sm font-medium text-white">Protected Mode</p>
              <p className="text-xs text-slate-400">Auto-stop on anomalies</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" defaultChecked className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
