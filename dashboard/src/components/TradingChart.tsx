import { TrendingUp, TrendingDown, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';

interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  timestamp: number;
}

interface BotAction {
  type: 'entry' | 'exit';
  price: number;
  candleIndex: number;
  timestamp: number;
}

export default function TradingChart() {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [botActions, setBotActions] = useState<BotAction[]>([]);
  const [currentPrice, setCurrentPrice] = useState(67234.56);
  const [priceChange, setPriceChange] = useState(2.34);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const initialCandles: Candle[] = [];
    const now = Date.now();
    let lastClose = 67000;

    for (let i = 30; i >= 0; i--) {
      const open = lastClose;
      const volatility = 200;
      const close = open + (Math.random() - 0.5) * volatility;
      const high = Math.max(open, close) + Math.random() * 100;
      const low = Math.min(open, close) - Math.random() * 100;

      initialCandles.push({
        time: new Date(now - i * 300000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        open,
        high,
        low,
        close,
        timestamp: now - i * 300000,
      });

      lastClose = close;
    }

    setCandles(initialCandles);
    setCurrentPrice(lastClose);

    const mockActions: BotAction[] = [
      { type: 'entry', price: initialCandles[8].close, candleIndex: 8, timestamp: initialCandles[8].timestamp },
      { type: 'exit', price: initialCandles[15].close, candleIndex: 15, timestamp: initialCandles[15].timestamp },
      { type: 'entry', price: initialCandles[18].close, candleIndex: 18, timestamp: initialCandles[18].timestamp },
      { type: 'exit', price: initialCandles[25].close, candleIndex: 25, timestamp: initialCandles[25].timestamp },
      { type: 'entry', price: initialCandles[28].close, candleIndex: 28, timestamp: initialCandles[28].timestamp },
    ];

    setBotActions(mockActions);

    const interval = setInterval(() => {
      setCandles(prev => {
        const lastCandle = prev[prev.length - 1];
        const open = lastCandle.close;
        const volatility = 150;
        const close = open + (Math.random() - 0.5) * volatility;
        const high = Math.max(open, close) + Math.random() * 80;
        const low = Math.min(open, close) - Math.random() * 80;

        const change = ((close - lastCandle.close) / lastCandle.close) * 100;
        setCurrentPrice(close);
        setPriceChange(change);

        const newCandle: Candle = {
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          open,
          high,
          low,
          close,
          timestamp: Date.now(),
        };

        return [...prev.slice(1), newCandle];
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const maxPrice = Math.max(...candles.map(c => c.high));
  const minPrice = Math.min(...candles.map(c => c.low));
  const priceRange = maxPrice - minPrice || 1;

  const getY = (price: number, height: number) => {
    return height - ((price - minPrice) / priceRange) * height;
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-cyan-400 text-sm font-medium mb-1">BTC/USD</h3>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-white">
              ${currentPrice.toFixed(2)}
            </span>
            <span className={`flex items-center gap-1 text-lg font-semibold ${priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {priceChange >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
              {Math.abs(priceChange).toFixed(2)}%
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-cyan-500/10 text-cyan-400 rounded-lg text-sm font-medium border border-cyan-500/30 hover:bg-cyan-500/20 transition-all">
            1H
          </button>
          <button className="px-4 py-2 bg-cyan-500/20 text-cyan-300 rounded-lg text-sm font-medium border border-cyan-500/50 hover:bg-cyan-500/30 transition-all">
            5M
          </button>
          <button className="px-4 py-2 bg-cyan-500/10 text-cyan-400 rounded-lg text-sm font-medium border border-cyan-500/30 hover:bg-cyan-500/20 transition-all">
            15M
          </button>
        </div>
      </div>

      <div className="relative h-96 bg-slate-950/50 rounded-xl p-4 border border-cyan-500/10">
        <svg ref={svgRef} width="100%" height="100%" className="overflow-visible">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {candles.map((candle, i) => {
            const width = svgRef.current ? svgRef.current.clientWidth : 800;
            const height = svgRef.current ? svgRef.current.clientHeight : 350;
            const candleWidth = (width / candles.length) * 0.7;
            const x = (i / candles.length) * width + (width / candles.length) * 0.15;

            const openY = getY(candle.open, height);
            const closeY = getY(candle.close, height);
            const highY = getY(candle.high, height);
            const lowY = getY(candle.low, height);

            const isGreen = candle.close >= candle.open;
            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.abs(closeY - openY) || 1;

            const action = botActions.find(a => a.candleIndex === i);

            return (
              <g key={i}>
                <line
                  x1={x + candleWidth / 2}
                  y1={highY}
                  x2={x + candleWidth / 2}
                  y2={lowY}
                  stroke={isGreen ? '#10b981' : '#ef4444'}
                  strokeWidth="1.5"
                  opacity="0.8"
                />

                <rect
                  x={x}
                  y={bodyTop}
                  width={candleWidth}
                  height={bodyHeight}
                  fill={isGreen ? '#10b981' : '#ef4444'}
                  stroke={isGreen ? '#10b981' : '#ef4444'}
                  strokeWidth="1"
                  opacity="0.9"
                  className="hover:opacity-100 transition-opacity"
                />

                {action && (
                  <>
                    <circle
                      cx={x + candleWidth / 2}
                      cy={getY(action.price, height)}
                      r="6"
                      fill={action.type === 'entry' ? '#22d3ee' : '#f59e0b'}
                      stroke={action.type === 'entry' ? '#06b6d4' : '#d97706'}
                      strokeWidth="2"
                      filter="url(#glow)"
                    />

                    <line
                      x1={x + candleWidth / 2}
                      y1={getY(action.price, height)}
                      x2={x + candleWidth / 2}
                      y2={action.type === 'entry' ? height : 0}
                      stroke={action.type === 'entry' ? '#22d3ee' : '#f59e0b'}
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      opacity="0.3"
                    />

                    <g transform={`translate(${x + candleWidth / 2}, ${getY(action.price, height) - 20})`}>
                      <rect
                        x="-25"
                        y="-12"
                        width="50"
                        height="20"
                        fill={action.type === 'entry' ? '#06b6d4' : '#d97706'}
                        rx="4"
                        opacity="0.9"
                      />
                      <text
                        textAnchor="middle"
                        y="2"
                        fill="white"
                        fontSize="10"
                        fontWeight="bold"
                      >
                        {action.type === 'entry' ? 'ENTRY' : 'EXIT'}
                      </text>
                    </g>
                  </>
                )}
              </g>
            );
          })}
        </svg>

        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-cyan-500/30">
            <ArrowDownRight size={16} className="text-cyan-400" />
            <span className="text-xs text-white font-medium">Entry</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-amber-500/30">
            <ArrowUpRight size={16} className="text-amber-400" />
            <span className="text-xs text-white font-medium">Exit</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-cyan-500/20">
        <div>
          <p className="text-slate-400 text-xs mb-1">24h High</p>
          <p className="text-white font-semibold">${maxPrice.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs mb-1">24h Low</p>
          <p className="text-white font-semibold">${minPrice.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs mb-1">Volume</p>
          <p className="text-white font-semibold">$2.4B</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs mb-1">Market Cap</p>
          <p className="text-white font-semibold">$1.3T</p>
        </div>
      </div>
    </div>
  );
}
