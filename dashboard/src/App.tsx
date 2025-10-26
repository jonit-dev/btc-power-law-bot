import { Bot, Activity, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import TradingChart from './components/TradingChart';
import BotControls from './components/BotControls';
import PerformanceStats from './components/PerformanceStats';
import RecentTrades from './components/RecentTrades';
import BacktestPage from './components/BacktestPage';

type Page = 'dashboard' | 'backtest';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-cyan-900/20 via-transparent to-transparent"></div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent"></div>

      <div className="relative">
        <header className="border-b border-cyan-500/20 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl shadow-lg shadow-cyan-500/30">
                    <Bot size={28} className="text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-white">CryptoBot AI</h1>
                    <p className="text-sm text-cyan-400">Autonomous Trading System</p>
                  </div>
                </div>

                <nav className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage('dashboard')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      currentPage === 'dashboard'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                        : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <BarChart3 size={18} />
                    Dashboard
                  </button>
                  <button
                    onClick={() => setCurrentPage('backtest')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      currentPage === 'backtest'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                        : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <Activity size={18} />
                    Backtest
                  </button>
                </nav>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm text-slate-400">Account Balance</p>
                  <p className="text-xl font-bold text-white">$45,892.34</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/30">
                  JD
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 py-8">
          {currentPage === 'dashboard' ? (
            <>
              <div className="mb-8">
                <PerformanceStats />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="lg:col-span-2">
                  <TradingChart />
                </div>
                <div>
                  <BotControls />
                </div>
              </div>

              <div>
                <RecentTrades />
              </div>
            </>
          ) : (
            <BacktestPage />
          )}
        </main>

        <footer className="border-t border-cyan-500/20 bg-slate-900/50 backdrop-blur-xl mt-12">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between text-sm text-slate-400">
              <p>© 2024 CryptoBot AI. All rights reserved.</p>
              <div className="flex items-center gap-6">
                <a href="#" className="hover:text-cyan-400 transition-colors">Terms</a>
                <a href="#" className="hover:text-cyan-400 transition-colors">Privacy</a>
                <a href="#" className="hover:text-cyan-400 transition-colors">Support</a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
