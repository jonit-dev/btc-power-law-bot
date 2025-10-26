# Dashboard - React Frontend

## Purpose

The dashboard provides a modern web interface for monitoring and controlling the BTC trading bot. It displays real-time trading analytics, performance metrics, candlestick charts with bot signals, and allows users to start/stop the bot and configure trading strategies.

**Key Features:**
- Real-time candlestick charts with buy/sell signals
- Performance KPIs (profit, win rate, ROI, Sharpe ratio)
- Bot control panel (start/stop, strategy selection)
- Recent trade history with P&L
- Backtest results visualization
- Dark themed UI with cyan/blue accents

## Technology Stack

- **React 18.3.1** - UI framework
- **TypeScript 5.5.3** - Type safety
- **Vite 5.4.2** - Build tool and dev server
- **Tailwind CSS 3.4.1** - Utility-first styling
- **Lucide React 0.344.0** - Icon library
- **ESLint** - Code linting

## Project Structure

```
dashboard/
├── src/
│   ├── App.tsx                 # Main application component
│   ├── main.tsx                # Entry point (React.createRoot)
│   ├── index.css               # Global styles & Tailwind imports
│   ├── vite-env.d.ts           # Vite TypeScript definitions
│   │
│   └── components/
│       ├── TradingChart.tsx        # Candlestick chart with signals
│       ├── BotControls.tsx         # Start/stop & strategy selector
│       ├── PerformanceStats.tsx    # KPI cards (4 metrics)
│       ├── RecentTrades.tsx        # Trade history table
│       └── BacktestPage.tsx        # Backtest results page
│
├── public/                     # Static assets
├── .bolt/                      # Bolt IDE config (if using Bolt)
│
├── Dockerfile                  # Multi-stage: dev/build/prod
├── nginx.conf                  # Production Nginx configuration
├── vite.config.ts              # Vite build configuration
├── tsconfig.json               # TypeScript config (strict mode)
├── tsconfig.app.json           # App-specific TS config
├── tsconfig.node.json          # Node-specific TS config
├── tailwind.config.js          # Tailwind theme customization
├── postcss.config.js           # PostCSS plugins
├── eslint.config.js            # ESLint rules
│
├── package.json                # Dependencies & scripts
├── index.html                  # HTML entry point
├── .env                        # Environment variables (local)
└── .env.example                # Environment template

```

## File Locations

All paths are relative to `/home/joao/projects/btc-yield-bot/dashboard/`:

- Components: `src/components/*.tsx`
- Main app: `src/App.tsx`
- Entry point: `src/main.tsx`
- Styles: `src/index.css`
- Config: `vite.config.ts`, `tailwind.config.js`, `tsconfig.json`

## Development Setup

### Prerequisites

- Node.js 20+ (Alpine version in Docker)
- npm (comes with Node.js)
- Docker (for containerized development)

### Environment Configuration

Create `.env` file in the dashboard directory:

```bash
# API Configuration
VITE_API_URL=http://localhost:8000
```

**Important:** The `VITE_` prefix is required for Vite to expose the variable to the browser.

### Install Dependencies

```bash
cd dashboard
npm install
```

### Development Commands

#### With Docker (Recommended)

```bash
# From project root
docker-compose up dashboard

# Access at: http://localhost:3000
```

**Features:**
- Hot Module Replacement (HMR) - instant updates on file changes
- Automatic reload on component changes
- Volume mounting for live code sync
- Runs on port 3000

#### Without Docker (Local Development)

```bash
cd dashboard

# Start dev server
npm run dev
# Server starts at http://localhost:3000

# Type checking (no emit)
npm run typecheck

# Lint code
npm run lint

# Build for production
npm run build

# Preview production build
npm run preview
```

## Component Documentation

### App.tsx

**Purpose:** Main application component with page routing

**Key Features:**
- Page state management (`dashboard` | `backtest`)
- Navigation tabs
- Header with account balance
- Footer
- Gradient background effects

**State:**
```typescript
const [currentPage, setCurrentPage] = useState<Page>('dashboard');
```

**Routes:**
- Dashboard page: Performance stats, trading chart, bot controls, recent trades
- Backtest page: Backtest results and trade analysis

### TradingChart.tsx

**Purpose:** Candlestick chart with buy/sell signals

**Mock Data:**
- 100 candlesticks with OHLCV data
- Random buy/sell signals
- Price range: ~$95,000 - $105,000 (BTC)

**Features:**
- Interactive candlestick display
- Buy signals (green triangles)
- Sell signals (red triangles)
- Grid lines for readability
- Time-based X-axis
- Price-based Y-axis with formatting

**State:**
- `timeframe` - Selected timeframe (1m, 5m, 15m, 1h, 4h, 1d)
- Mock candle data and signals

### BotControls.tsx

**Purpose:** Bot start/stop controls and strategy selection

**Features:**
- Bot status indicator (ACTIVE/PAUSED)
- Start/Stop toggle button
- Strategy selector dropdown
- Risk level selector (Low/Medium/High)
- Maximum drawdown input
- Position size input
- Current position display

**State:**
```typescript
const [botStatus, setBotStatus] = useState<'active' | 'paused'>('paused');
const [selectedStrategy, setSelectedStrategy] = useState('mean-reversion');
const [riskLevel, setRiskLevel] = useState<'low' | 'medium' | 'high'>('medium');
const [maxDrawdown, setMaxDrawdown] = useState('5');
const [positionSize, setPositionSize] = useState('1000');
```

**Available Strategies:**
- Mean Reversion
- Trend Following
- Breakout
- Scalping

### PerformanceStats.tsx

**Purpose:** Display 4 key performance indicators

**Metrics:**
- **Total Profit:** +$12,457.89 (+27.2%)
- **Win Rate:** 68.5% (235/343 trades)
- **Average ROI:** 4.2% per trade
- **Sharpe Ratio:** 2.34 (risk-adjusted returns)

**Design:**
- Card-based layout
- Icons (TrendingUp, Target, BarChart, Activity)
- Color-coded (green/cyan for positive metrics)
- Responsive grid (1-4 columns)

### RecentTrades.tsx

**Purpose:** Trade history table

**Mock Data:**
- 10 most recent trades
- Entry/exit prices, P&L, timestamps
- Mixed win/loss outcomes

**Columns:**
- Time (formatted timestamp)
- Type (BUY/SELL badges)
- Entry/Exit prices
- P&L (color-coded green/red)
- Status (CLOSED/OPEN)

**Features:**
- Scrollable table
- Alternating row colors
- Color-coded P&L

### BacktestPage.tsx

**Purpose:** Backtest results visualization and analysis

**Sections:**
1. **Configuration Panel:**
   - Date range selector
   - Strategy dropdown
   - Capital input
   - Commission input
   - Run backtest button

2. **Performance Metrics Grid:**
   - Total Return, Win Rate, Sharpe Ratio, Max Drawdown
   - Total Trades, Profit Factor, Avg Win/Loss
   - Best/Worst Trade stats

3. **Equity Curve Chart:**
   - Portfolio value over time
   - Buy/Hold comparison line
   - Visual trend

4. **Trade Analysis Table:**
   - All backtest trades
   - Entry/Exit prices and times
   - Duration, P&L, cumulative return

**Mock Data:**
- 50 sample backtest trades
- Metrics: 45.2% return, 62% win rate, 1.87 Sharpe ratio
- Equity curve from $10,000 to ~$14,500

## Styling Guide

### Tailwind Configuration

**Theme:**
```javascript
// tailwind.config.js
theme: {
  extend: {
    colors: {
      // Custom colors if needed
    }
  }
}
```

### Design System

**Colors:**
- Background: `bg-slate-950`, `bg-slate-900`
- Accents: `text-cyan-400`, `text-cyan-500`, `border-cyan-500/20`
- Text: `text-white`, `text-slate-400`
- Success: `text-green-400`
- Error: `text-red-400`

**Gradients:**
```css
bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950
bg-gradient-to-br from-cyan-500 to-blue-600
```

**Effects:**
- Backdrop blur: `backdrop-blur-xl`
- Shadows: `shadow-lg`, `shadow-cyan-500/30`
- Borders: `border-cyan-500/20` (20% opacity)

**Spacing:**
- Container: `container mx-auto px-6 py-8`
- Cards: `p-6`, `rounded-xl`
- Gaps: `gap-4`, `gap-6`

### Component Patterns

**Card:**
```jsx
<div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/20 rounded-xl p-6">
  {/* Content */}
</div>
```

**Button (Primary):**
```jsx
<button className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg hover:from-cyan-600 hover:to-blue-700 transition-all">
  Text
</button>
```

**Button (Secondary):**
```jsx
<button className="px-4 py-2 border border-cyan-500/50 text-cyan-400 rounded-lg hover:bg-cyan-500/10 transition-all">
  Text
</button>
```

**Input:**
```jsx
<input
  className="w-full px-3 py-2 bg-slate-800/50 border border-cyan-500/20 rounded-lg text-white focus:outline-none focus:border-cyan-500/50"
  type="text"
/>
```

**Select:**
```jsx
<select className="w-full px-3 py-2 bg-slate-800/50 border border-cyan-500/20 rounded-lg text-white focus:outline-none focus:border-cyan-500/50">
  <option>Option</option>
</select>
```

## API Integration

### Environment Variable

All API calls should use the `VITE_API_URL` environment variable:

```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Example fetch
const response = await fetch(`${API_URL}/health`);
```

### Future API Endpoints (Not Yet Implemented)

```typescript
// Bot control
POST /api/bot/start
POST /api/bot/stop
GET  /api/bot/status

// Strategy management
GET  /api/strategies
POST /api/strategies/{id}/activate

// Performance data
GET  /api/performance/stats
GET  /api/trades/recent?limit=10

// Backtesting
POST /api/backtest/run
GET  /api/backtest/{id}/results

// Market data
GET  /api/candles?symbol=BTCUSDT&interval=1h&limit=100
```

## Docker Configuration

### Dockerfile (Multi-Stage)

**Development Stage:**
```dockerfile
FROM node:20-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
```

**Build Stage:**
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
```

**Production Stage:**
```dockerfile
FROM nginx:alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Vite Configuration for Docker

```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',    // Bind to all interfaces
    port: 3000,
    watch: {
      usePolling: true,  // Required for Docker on some systems
    },
  },
});
```

**Why `usePolling: true`?**
- Docker volume mounting on Windows/Mac may not trigger file system events
- Polling ensures HMR works reliably in all environments
- Small performance trade-off for better developer experience

### Docker Compose Integration

From `docker-compose.yml`:

```yaml
dashboard:
  build:
    context: ./dashboard
    dockerfile: Dockerfile
    target: development
  container_name: btc-bot-dashboard
  environment:
    VITE_API_URL: ${VITE_API_URL:-http://api:8000}
  ports:
    - "3000:3000"
  depends_on:
    - api
  volumes:
    - ./dashboard:/app
    - /app/node_modules  # Prevent overwriting node_modules
  networks:
    - btc-bot-network
```

**Important:**
- `target: development` - Uses dev stage of Dockerfile
- Volume mount: `./dashboard:/app` - Live code sync
- Anonymous volume: `/app/node_modules` - Prevents host node_modules from overwriting container's

## TypeScript Configuration

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

**Key Settings:**
- `strict: true` - Enable all strict type checks
- `noEmit: true` - TypeScript only for type checking
- `jsx: "react-jsx"` - Use new JSX transform (no `import React`)

## Common Tasks

### Adding a New Component

1. **Create component file:**
   ```bash
   touch src/components/MyComponent.tsx
   ```

2. **Component template:**
   ```typescript
   import { useState } from 'react';
   import { IconName } from 'lucide-react';

   interface MyComponentProps {
     // Props definition
   }

   function MyComponent({ }: MyComponentProps) {
     const [state, setState] = useState();

     return (
       <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/20 rounded-xl p-6">
         {/* Content */}
       </div>
     );
   }

   export default MyComponent;
   ```

3. **Import in App.tsx:**
   ```typescript
   import MyComponent from './components/MyComponent';
   ```

### Adding a New Page

1. **Update Page type in App.tsx:**
   ```typescript
   type Page = 'dashboard' | 'backtest' | 'settings'; // Add 'settings'
   ```

2. **Add navigation button:**
   ```jsx
   <button onClick={() => setCurrentPage('settings')} className="...">
     Settings
   </button>
   ```

3. **Add route in main:**
   ```jsx
   {currentPage === 'settings' && <SettingsPage />}
   ```

### Installing New Dependencies

```bash
# Add production dependency
npm install <package>

# Add dev dependency
npm install -D <package>

# Example: Add axios for HTTP requests
npm install axios

# Rebuild Docker to include new dependency
docker-compose up --build dashboard
```

### Updating Environment Variables

1. **Edit `.env` file:**
   ```bash
   VITE_API_URL=http://localhost:8000
   VITE_WS_URL=ws://localhost:8000/ws  # New WebSocket URL
   ```

2. **Restart service:**
   ```bash
   docker-compose restart dashboard
   ```

3. **Access in code:**
   ```typescript
   const WS_URL = import.meta.env.VITE_WS_URL;
   ```

## Troubleshooting

### HMR Not Working

**Issue:** File changes don't trigger hot reload

**Solution:**
1. Verify `usePolling: true` in `vite.config.ts`
2. Restart dashboard container:
   ```bash
   docker-compose restart dashboard
   ```

### TypeScript Errors

**Issue:** Type errors in IDE or during build

**Solution:**
1. Run type check:
   ```bash
   npm run typecheck
   ```
2. Check `tsconfig.json` includes all source files
3. Install missing type definitions:
   ```bash
   npm install -D @types/<package>
   ```

### Tailwind Styles Not Applied

**Issue:** Tailwind classes don't work

**Solution:**
1. Verify `index.css` imports Tailwind:
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```
2. Check `tailwind.config.js` content paths:
   ```javascript
   content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}']
   ```
3. Restart dev server

### API Connection Fails

**Issue:** Dashboard can't connect to API

**Solution:**
1. **Verify API is running:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Check `.env` file:**
   ```bash
   cat .env
   # Should show: VITE_API_URL=http://localhost:8000
   ```

3. **Verify CORS in API:**
   - API must allow origin `http://localhost:3000`
   - Check `services/api/main.py` CORS config

4. **Check browser console for errors**

### Docker Build Fails

**Issue:** `docker-compose up` fails for dashboard

**Solution:**
1. Check logs:
   ```bash
   docker-compose logs dashboard
   ```
2. Rebuild from scratch:
   ```bash
   docker-compose down
   docker-compose build --no-cache dashboard
   docker-compose up dashboard
   ```

### Port Already in Use

**Issue:** Port 3000 is already in use

**Solution:**
1. Find process using port:
   ```bash
   lsof -i :3000
   ```
2. Kill process:
   ```bash
   kill -9 <PID>
   ```
3. OR change port in `docker-compose.yml`:
   ```yaml
   ports:
     - "3001:3000"
   ```

## Best Practices

### Component Structure

- One component per file
- Use functional components with hooks
- Define TypeScript interfaces for props
- Extract reusable logic into custom hooks

### State Management

- Use `useState` for local component state
- Consider React Context for global state (when needed)
- Keep state as close to usage as possible

### Styling

- Use Tailwind utility classes
- Extract repeated patterns into components
- Keep color palette consistent (cyan/blue theme)
- Use opacity modifiers for subtle effects (`/20`, `/50`)

### TypeScript

- Always define prop interfaces
- Use strict mode
- Avoid `any` type
- Leverage type inference where possible

### Performance

- Use React DevTools Profiler to identify bottlenecks
- Memoize expensive computations with `useMemo`
- Memoize callbacks with `useCallback`
- Lazy load components with `React.lazy()` if needed

## Next Steps

1. **Connect to Real API:**
   - Replace mock data with API calls
   - Use `fetch` or `axios` for HTTP requests
   - Add loading states and error handling

2. **Add WebSocket Support:**
   - Real-time price updates
   - Live trade notifications
   - Bot status changes

3. **Implement Form Validation:**
   - Use `react-hook-form` for forms
   - Add Zod schema validation

4. **Add Chart Library:**
   - Integrate `lightweight-charts` or `recharts`
   - Replace mock chart with real candlestick rendering

5. **Add State Management:**
   - React Query for server state
   - Zustand or Redux for global client state

6. **Testing:**
   - Set up Vitest for unit tests
   - Add React Testing Library for component tests
   - E2E tests with Playwright

## Related Documentation

- **Root CLAUDE.md** - Overall project documentation
- **services/api/CLAUDE.md** - API endpoint documentation
- **README.md** - Quick start guide
- **Vite Docs:** https://vitejs.dev/
- **React Docs:** https://react.dev/
- **Tailwind Docs:** https://tailwindcss.com/
