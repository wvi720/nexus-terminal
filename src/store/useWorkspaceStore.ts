import { create } from 'zustand';

export interface TickerData {
  symbol: string;
  price: string;
  change: string;
  up: boolean;
}

interface WorkspaceState {
  widgets: Record<string, boolean>;
  liveTickers: TickerData[];
  toggleWidget: (key: string) => void;
  updateTickers: (updater: (prev: TickerData[]) => TickerData[]) => void;
}

const INITIAL_TICKERS: TickerData[] = [
  { symbol: 'BTCUSDT', price: '64,123.50', change: '+1.2%', up: true },
  { symbol: 'ETHUSDT', price: '3,425.80', change: '+0.8%', up: true },
  { symbol: 'SOLUSDT', price: '152.45', change: '-2.4%', up: false },
  { symbol: 'BNBUSDT', price: '588.20', change: '+0.1%', up: true },
  { symbol: 'XRPUSDT', price: '0.62', change: '+5.4%', up: true },
  { symbol: 'DOGEUSDT', price: '0.15', change: '-1.2%', up: false },
  { symbol: 'AVAXUSDT', price: '35.40', change: '+2.1%', up: true },
];

const INITIAL_WIDGETS: Record<string, boolean> = { margin: true, time: true };
INITIAL_TICKERS.forEach(t => { INITIAL_WIDGETS[t.symbol] = true; });

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  widgets: INITIAL_WIDGETS,
  liveTickers: INITIAL_TICKERS,
  toggleWidget: (key) => set((state) => ({ 
    widgets: { ...state.widgets, [key]: !state.widgets[key] } 
  })),
  updateTickers: (updater) => set((state) => ({
    liveTickers: updater(state.liveTickers)
  })),
}));
