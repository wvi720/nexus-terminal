/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  ChevronRight, 
  ChevronDown,
  Activity, 
  Layers, 
  Search, 
  Bell, 
  Wallet, 
  Settings, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieChartIcon,
  BarChart3,
  History,
  LayoutGrid,
  Menu,
  Home,
  LineChart,
  BookOpen,
  FileText
} from 'lucide-react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Responsive as ResponsiveGridLayout, useContainerWidth, Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Utility for Tailwind class merging */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Mock Data ---
const CHART_DATA = Array.from({ length: 48 }, (_, i) => ({
  time: `${Math.floor(i / 2)}:${i % 2 === 0 ? '00' : '30'}`,
  price: 64200 + Math.random() * 1200 - 600,
  volume: 400 + Math.random() * 800,
}));

const POSITION_DATA = [
  { symbol: 'BTCUSDT', type: 'Long', qty: '1.24', entry: '63,450.0', mark: '64,120.2', pnl: '+831.24', pnlPct: '+1.06%', leverage: '20x' },
  { symbol: 'ETHUSDT', type: 'Short', qty: '15.0', entry: '3,452.1', mark: '3,421.5', pnl: '+459.00', pnlPct: '+0.88%', leverage: '10x' },
  { symbol: 'SOLUSDT', type: 'Long', qty: '142.5', entry: '154.2', mark: '152.8', pnl: '-199.50', pnlPct: '-0.91%', leverage: '5x' },
];

const MARKET_TICKERS = [
  { symbol: 'BTCUSDT', price: '64,123.50', change: '+1.2%', up: true },
  { symbol: 'ETHUSDT', price: '3,425.80', change: '+0.8%', up: true },
  { symbol: 'SOLUSDT', price: '152.45', change: '-2.4%', up: false },
  { symbol: 'BNBUSDT', price: '588.20', change: '+0.1%', up: true },
  { symbol: 'XRPUSDT', price: '0.62', change: '+5.4%', up: true },
  { symbol: 'DOGEUSDT', price: '0.15', change: '-1.2%', up: false },
  { symbol: 'AVAXUSDT', price: '35.40', change: '+2.1%', up: true },
];

import { useWorkspaceStore } from './store/useWorkspaceStore';
import { GlobalRiskRadarWidget, StrategyDotChartWidget, BentoCardWidget } from './components/DashboardWidgets';
import { TradingChart } from './components/TradingChart';
import { OrderBookVisualization } from './components/OrderBook';
import { ClosePositionButton } from './components/ClosePositionButton';
import { RiskCalculator } from './components/RiskCalculator';
import { TradingJournal } from './components/TradingJournal';
import { PerformanceStats } from './components/PerformanceStats';

function useBinanceTickers() {
  const updateTickers = useWorkspaceStore(state => state.updateTickers);
  const liveTickers = useWorkspaceStore(state => state.liveTickers);
  const pendingUpdates = useRef<Record<string, any>>({});

  useEffect(() => {
    let ws: WebSocket | null = null;
    let isMounted = true;
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      ws = new WebSocket('wss://stream.binance.com:9443/ws/!miniTicker@arr');
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (Array.isArray(data)) {
            data.forEach((ticker: any) => {
              pendingUpdates.current[ticker.s] = ticker;
            });
          }
        } catch (e) {
          console.error("Failed to parse Binance websocket data", e);
        }
      };

      ws.onclose = () => {
        if (isMounted) {
          reconnectTimeout = setTimeout(connect, 3000);
        }
      };

      ws.onerror = (err) => {
        console.error("WebSocket error", err);
        if (ws) ws.close();
      };
    };

    connect();

    const timer = setInterval(() => {
      const updates = pendingUpdates.current;
      if (Object.keys(updates).length === 0) return;

      updateTickers(prev => prev.map(t => {
        const update = updates[t.symbol];
        if (!update) return t;
        
        const currentPriceNum = parseFloat(t.price.replace(/,/g, ''));
        const newPriceNum = parseFloat(update.c);
        const openPriceNum = parseFloat(update.o);
        
        if (newPriceNum === currentPriceNum) return t;
        
        const changePercent = ((newPriceNum - openPriceNum) / openPriceNum) * 100;
        const changeSign = changePercent >= 0 ? '+' : '';
        
        let minDecimals = 2;
        let maxDecimals = 2;
        if (newPriceNum < 1) {
            minDecimals = 4;
            maxDecimals = 4;
        } else if (newPriceNum < 10) {
            minDecimals = 3;
            maxDecimals = 3;
        }

        return {
          ...t,
          price: newPriceNum.toLocaleString('en-US', { minimumFractionDigits: minDecimals, maximumFractionDigits: maxDecimals }),
          up: newPriceNum >= currentPriceNum,
          change: `${changeSign}${changePercent.toFixed(2)}%`
        };
      }));
      pendingUpdates.current = {};
    }, 1000);

    return () => {
      isMounted = false;
      clearInterval(timer);
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    };
  }, [updateTickers]);
  
  return liveTickers;
}

const TokenIcon = ({ symbol }: { symbol: string }) => {
  if (symbol.includes('BTC')) {
    return (
      <svg width="20" height="20" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="#F7931A"/>
        <path d="M21.8 14.1c.3-2.3-1.5-3.6-4.1-4.4l.8-3.4-2.1-.5-.8 3.3c-.6-.1-1.1-.3-1.6-.4l.8-3.4-2.1-.5-.8 3.3c-.4-.1-.9-.2-1.4-.3l-3-.7-.6 2.3s1.6.4 1.6.4c.9.2 1.1.8 1 1.3l-1 4.1c.1.1.2.1.3.2l-.3-.1-1.4 5.8c-.1.3-.4.8-1.2.6 0 0-1.6-.4-1.6-.4l-1.1 2.5 2.8.7c.5.1 1.1.3 1.6.4l-.8 3.4 2.1.5.8-3.3c.6.1 1.1.3 1.7.4l-.8 3.3 2.1.5.8-3.5c3.6.7 6.4.4 7.6-2.9 1-2.6 0-4.1-1.8-5 1.3-.3 2.3-1.1 2.5-2.7zM19 19.8c-.5 2.1-4.1 1-5.3.7l1-3.8c1.1.3 4.8 1 4.3 3.1zM19.7 15c-.5 1.9-3.5 1-4.5.7l.9-3.6c1 .3 4.1.9 3.6 2.9z" fill="#FFF"/>
      </svg>
    );
  }
  if (symbol.includes('ETH')) {
    return (
      <svg width="20" height="20" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="#627EEA"/>
        <path d="M16 4L15.8 4.7V20.5L16 20.7L23.4 16.3L16 4Z" fill="#C0CBF6"/>
        <path d="M16 4L8.6 16.3L16 20.7V4Z" fill="#FFF"/>
        <path d="M16 22L15.8 22.3V27.4L16 27.9L23.4 17.6L16 22Z" fill="#C0CBF6"/>
        <path d="M16 27.9V22L8.6 17.6L16 27.9Z" fill="#FFF"/>
        <path d="M16 20.7L23.4 16.3L16 12.9L16 20.7Z" fill="#8197EE"/>
        <path d="M8.6 16.3L16 20.7V12.9L8.6 16.3Z" fill="#C0CBF6"/>
      </svg>
    );
  }
  if (symbol.includes('SOL')) {
    return (
      <svg width="20" height="20" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="#14F195"/>
        <path d="M8 12.5h11.2l-2.4-2.5H5.6L8 12.5zm0 9.5h11.2l-2.4-2.5H5.6L8 22zm10.4-4.8H7.2l2.4 2.5h11.2l-2.4-2.5z" fill="#000"/>
      </svg>
    );
  }
  return (
    <div className="w-[20px] h-[20px] rounded-full bg-[#2F2F38] flex items-center justify-center text-[10px] font-bold text-white uppercase">
      {symbol[0]}
    </div>
  );
};

const PriceTicker: React.FC<{ symbol: string, price: string, change: string, up: boolean }> = ({ symbol, price, change, up }) => {
  const [flashColor, setFlashColor] = useState<'text-trade-up' | 'text-trade-down' | null>(null);
  const prevPriceRef = useRef(price);

  useEffect(() => {
    if (price !== prevPriceRef.current) {
      const numPrice = parseFloat(price.replace(/,/g, ''));
      const prevNumPrice = parseFloat(prevPriceRef.current.replace(/,/g, ''));
      
      if (numPrice > prevNumPrice) {
        setFlashColor('text-trade-up');
      } else if (numPrice < prevNumPrice) {
        setFlashColor('text-trade-down');
      }
      
      prevPriceRef.current = price;
      
      const timer = setTimeout(() => {
        setFlashColor(null);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [price]);

  const formattedPrice = price.startsWith('$') ? price : `$${price}`;

  return (
    <div className="flex items-center gap-2.5 px-2 py-1.5 bg-transparent hover:bg-white/[0.04] transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)] rounded-[6px] cursor-pointer">
      <TokenIcon symbol={symbol} />
      <span className={cn(
        "text-[13px] font-bold font-mono tnum transition-colors duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        flashColor ? flashColor : (up ? "text-trade-up" : "text-trade-down")
      )}>{formattedPrice}</span>
    </div>
  );
};

const DigitalClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center justify-center gap-1 px-3 h-8 bg-transparent border border-[#26262E] hover:bg-[#1C1C24] transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)] rounded-[6px] text-slate-300">
      <Clock size={16} strokeWidth={2} className="text-[#5D6580]" />
      <span className="text-xs font-mono font-medium tnum tracking-wide mt-px text-slate-200">
        {time.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
    </div>
  );
};

const MarginMonitor = ({ rate }: { rate: number }) => {
  const [displayRate, setDisplayRate] = useState(rate);

  useEffect(() => {
    // Determine target to smoothly handle rate changes
    const diff = rate - displayRate;
    if (Math.abs(diff) < 0.01) {
      if (displayRate !== rate) setDisplayRate(rate);
      return;
    }
    
    // Very simple count-up approximation
    const timeout = setTimeout(() => {
      setDisplayRate(prev => Math.abs(diff) < 0.05 ? rate : prev + diff * 0.15);
    }, 16);
    return () => clearTimeout(timeout);
  }, [rate, displayRate]);

  const imRate = Math.min(displayRate * 2.5, 100);

  return (
    <div className="hidden md:flex items-center h-[36px] bg-[#131318] border border-[#2F2F38] rounded-[6px] pl-2.5 pr-0.5 py-0.5 gap-3 shadow-sm">
      <div className="flex flex-col justify-center gap-1 mt-px">
        <div className="flex items-center gap-1.5 text-[10px] leading-none">
          <span className="font-bold text-slate-100 w-4 text-right">IM</span>
          <div className="w-10 h-[5px] bg-[#2F2F38] rounded-full overflow-hidden relative">
            <motion.div 
              style={{ width: `${imRate}%` }}
              className="h-full bg-[#4D7CFF] rounded-full"
            />
          </div>
          <span className="font-mono tnum text-slate-100 w-[18px] text-right">{imRate.toFixed(0)}%</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] leading-none">
          <span className="font-bold text-slate-100 w-4 text-right">MM</span>
          <div className="w-10 h-[5px] bg-[#2F2F38] rounded-full overflow-hidden relative">
            <motion.div 
              style={{ width: `${displayRate}%` }}
              className={cn(
                "h-full rounded-full relative overflow-hidden",
                displayRate > 80 ? "bg-trade-down" : displayRate > 50 ? "bg-[#F59E0B]" : "bg-trade-up"
              )}
            >
              <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            </motion.div>
          </div>
          <span className="font-mono tnum text-slate-100 w-[18px] text-right">{displayRate.toFixed(0)}%</span>
        </div>
      </div>
      
      <div className="h-full flex items-center justify-center px-2 bg-[#1C1C24] hover:bg-[#26262E] transition-colors rounded-[4px] border border-[#2F2F38] cursor-pointer">
        <span className="text-[11px] font-bold tracking-wide">
          <span className="text-brand-blue">S:</span> <span className="text-slate-100 ml-0.5">SM</span>
        </span>
      </div>
    </div>
  );
};

const AppNavigationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative flex items-center gap-4" ref={containerRef}>
      <div
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        className="relative"
      >
        <button 
          className={cn(
            "flex items-center justify-center w-8 h-8 rounded-[6px] text-slate-100 transition-colors duration-[120ms]",
            isOpen ? "bg-[#051433]" : "bg-transparent hover:bg-[#051433]"
          )}
        >
          <LayoutGrid size={16} strokeWidth={2.5} />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="absolute top-full left-0 mt-2 w-48 bg-[#131318] border border-[#2F2F38] rounded-[8px] shadow-[0_8px_24px_rgba(0,0,0,0.5)] z-50 overflow-hidden"
            >
              <div className="flex flex-col">
                <div className="px-3 py-2 text-[11px] font-bold text-slate-500 tracking-wider">数据</div>
                <div className="flex flex-col px-1.5 pb-1.5 gap-0.5">
                  <div className="flex items-center gap-2 px-2.5 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors">
                    <LineChart size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">Deribit 数据</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors">
                    <LineChart size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">Deribit 分析</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors">
                    <Activity size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">波动率指数</span>
                  </div>
                </div>
                
                <div className="h-px bg-[#2F2F38] w-full" />
                
                <div className="px-3 py-2 text-[11px] font-bold text-slate-500 tracking-wider mt-1">了解更多</div>
                <div className="flex flex-col px-1.5 pb-1.5 gap-0.5">
                  <div className="flex items-center gap-2 px-2.5 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors">
                    <BookOpen size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                    <span className="text-xs text-slate-300 group-hover:text-white transition-colors">帮助中心</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button className="flex items-center justify-center w-8 h-8 rounded-[6px] text-slate-100 hover:bg-[#1C1C24] transition-colors duration-[120ms]">
        <Home size={18} strokeWidth={2.5} />
      </button>
    </div>
  );
};

const MarketTickerDropdown = ({ tickers }: { tickers: any[] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  if (tickers.length === 0) return null;

  return (
    <div 
      className="relative flex items-center" 
      ref={containerRef}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button 
        className={cn(
          "flex items-center justify-center w-6 h-6 rounded text-[#5D6580] transition-colors cursor-pointer mr-2.5",
          isOpen ? "bg-white/[0.08] text-slate-300" : "hover:bg-white/[0.04] hover:text-slate-300"
        )}
      >
        <ChevronDown size={14} strokeWidth={2.5} className={cn("transition-transform duration-200", isOpen ? "rotate-180" : "rotate-0")} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="absolute top-full left-0 mt-2 min-w-[120px] bg-[#1C1C24] border border-border-subtle rounded-[8px] p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-0.5"
          >
            {tickers.map(ticker => (
               <PriceTicker key={ticker.symbol} {...ticker} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const WidgetToggle: React.FC<{ label: string, checked: boolean, onChange: () => void }> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between px-2 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors">

    <span className="text-xs text-[#848E9C] group-hover:text-slate-200 transition-colors">{label}</span>
    <input type="checkbox" checked={checked} onChange={onChange} className="hidden" />
    <div className={cn("w-7 h-4 rounded-full relative transition-colors duration-200", checked ? "bg-[#4D7CFF]" : "bg-[#2F2F38]")}>
      <div className={cn("absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform duration-200 shadow-sm", checked ? "translate-x-3 bg-white" : "translate-x-0 bg-slate-400")} />
    </div>
  </label>
);

const TopBarSettingsDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const widgets = useWorkspaceStore(state => state.widgets);
  const toggleWidget = useWorkspaceStore(state => state.toggleWidget);
  
  return (
    <div 
      className="relative" 
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button className={cn("flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#2F2F38] transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)]", isOpen ? "bg-[#1C1C24] text-slate-200" : "bg-[#131318] hover:bg-[#1C1C24] text-slate-400 hover:text-slate-200")}>
        <Settings size={16} strokeWidth={1.5} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="absolute top-full right-0 mt-2 w-48 bg-[#131318] border border-[#2F2F38] rounded-[8px] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-1"
          >
            <div className="px-2 py-1 text-[11px] font-bold text-slate-500 tracking-wider">行情组件 (Tickers)</div>
            <div className="h-px w-full bg-[#2F2F38] my-1" />
            <div className="flex flex-col gap-0.5">
              {MARKET_TICKERS.map(t => (
                <WidgetToggle 
                  key={t.symbol} 
                  label={t.symbol.replace('USDT', '')} 
                  checked={widgets[t.symbol] ?? true} 
                  onChange={() => toggleWidget(t.symbol)} 
                />
              ))}
              <div className="h-px w-full bg-[#2F2F38] my-1" />
              <div className="px-2 py-1 text-[11px] font-bold text-slate-500 tracking-wider">其它 (Others)</div>
              <WidgetToggle label="保证金" checked={widgets.margin} onChange={() => toggleWidget('margin')} />
              <WidgetToggle label="平台时间" checked={widgets.time} onChange={() => toggleWidget('time')} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div 
      className="relative" 
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button className={cn("flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#2F2F38] transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)]", isOpen ? "bg-[#1C1C24] text-slate-200" : "bg-[#131318] hover:bg-[#1C1C24] text-slate-400 hover:text-slate-200")}>
        <Bell size={16} strokeWidth={1.5} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="absolute top-full right-0 mt-2 w-64 bg-[#131318] border border-[#2F2F38] rounded-[8px] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.5)] z-50 flex flex-col gap-1"
          >
            <div className="px-2 py-1 text-[11px] font-bold text-slate-500 tracking-wider">通知中心</div>
            <div className="h-px w-full bg-[#2F2F38] my-1" />
            <div className="px-2 py-3 text-xs text-slate-500 text-center">暂无新通知</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const UserDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div 
      className="relative" 
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <div className={cn("flex items-center justify-center w-8 h-8 rounded-[6px] border overflow-hidden bg-[#26262E] cursor-pointer transition-colors duration-[120ms]", isOpen ? "border-slate-500" : "border-[#2F2F38]")}>
        <img 
          src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" 
          alt="Avatar" 
          className="w-full h-full object-cover"
        />
      </div>
      <AnimatePresence>
        {isOpen && (
           <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="absolute top-full right-0 mt-2 w-48 bg-[#131318] border border-[#2F2F38] rounded-[8px] shadow-[0_8px_24px_rgba(0,0,0,0.5)] z-50 flex flex-col overflow-hidden"
          >
            <div className="px-3 py-2.5 bg-[#1C1C24] flex flex-col">
              <span className="text-sm font-bold text-slate-200">User</span>
              <span className="text-xs text-slate-500">user@nexus.com</span>
            </div>
            <div className="h-px w-full bg-[#2F2F38]" />
            <div className="flex flex-col p-1.5 gap-0.5">
              <button className="flex items-center gap-2 px-2.5 py-2 hover:bg-[#1C1C24] rounded-[4px] cursor-pointer group transition-colors w-full text-left">
                <Settings size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                <span className="text-xs text-slate-300 group-hover:text-white transition-colors">设置</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ChartWidget = () => (
  <div className="h-full w-full bg-bg-card rounded-xl border border-border-subtle p-6 flex flex-col gap-4 shadow-sm overflow-hidden group">
    <div className="flex items-center justify-between cursor-move">
      <h2 className="text-sm font-bold tracking-widest text-slate-100 uppercase">实时图表 (Real-time Market)</h2>
      <Activity className="text-brand-blue" size={16} />
    </div>
    <div className="flex-1 bg-bg-deep rounded border border-border-subtle/50 flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 -ml-4 -mb-4 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={CHART_DATA}>
            <defs>
              <linearGradient id="colorDash" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke="#10B981" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorDash)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);

const AssetWidget = () => (
  <div className="h-full w-full bg-bg-card rounded-xl border border-border-subtle p-6 flex flex-col gap-4 shadow-sm overflow-hidden group">
    <div className="flex items-center justify-between cursor-move">
      <h2 className="text-sm font-bold tracking-widest text-slate-100 uppercase">资产分布 (Assets)</h2>
      <PieChartIcon className="text-emerald-400" size={16} />
    </div>
    <div className="flex-1 flex flex-col justify-center items-center gap-6">
      <div className="w-32 h-32 relative shrink-0">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="64" cy="64" r="56" stroke="#2F2F38" strokeWidth="16" fill="transparent" />
          <circle cx="64" cy="64" r="56" stroke="#4D7CFF" strokeWidth="16" fill="transparent" strokeDasharray="351.8" strokeDashoffset="140" strokeLinecap="round" />
          <circle cx="64" cy="64" r="56" stroke="#10B981" strokeWidth="16" fill="transparent" strokeDasharray="351.8" strokeDashoffset="280" strokeLinecap="round" className="transform -rotate-[120deg] origin-center" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">Margin</span>
          <span className="text-sm font-bold tnum text-slate-100">42%</span>
        </div>
      </div>
      <div className="flex gap-4 text-xs font-mono w-full justify-center">
        <div className="flex gap-2 items-center"><div className="w-2 h-2 rounded-full bg-brand-blue" />USDT: 60%</div>
        <div className="flex gap-2 items-center"><div className="w-2 h-2 rounded-full bg-emerald-500" />USDC: 40%</div>
      </div>
    </div>
  </div>
);

const OrderWidget = () => (
  <div className="h-full w-full bg-bg-card rounded-xl border border-border-subtle p-6 flex flex-col gap-4 shadow-sm overflow-hidden group">
    <div className="flex items-center justify-between cursor-move">
      <h2 className="text-sm font-bold tracking-widest text-slate-100 uppercase">挂单列表 (Orders)</h2>
      <FileText className="text-rose-400" size={16} />
    </div>
    <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-2">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-bg-deep p-3 rounded-lg flex items-center justify-between border border-border-subtle/50 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <span className={cn("px-1.5 py-0.5 rounded font-bold", i % 2 === 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-400")}>
              {i % 2 === 0 ? 'Buy' : 'Sell'}
            </span>
            <span className="font-bold text-slate-200">BTCUSDT</span>
          </div>
          <div className="flex justify-end gap-4 font-mono tnum">
            <span className="text-slate-400">@ 62,100</span>
            <span className="text-slate-100">0.245</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const DashboardPage = () => {
  const { width, containerRef } = useContainerWidth();
  const [layout, setLayout] = useState<Layout>([
    { i: 'bento1', x: 0, y: 0, w: 3, h: 1.5 },
    { i: 'bento2', x: 3, y: 0, w: 3, h: 1.5 },
    { i: 'bento3', x: 6, y: 0, w: 3, h: 1.5 },
    { i: 'bento4', x: 9, y: 0, w: 3, h: 1.5 },
    { i: 'chart', x: 0, y: 1.5, w: 8, h: 4 },
    { i: 'radar', x: 8, y: 1.5, w: 4, h: 4 },
    { i: 'strategy', x: 0, y: 5.5, w: 7, h: 4 },
    { i: 'orders', x: 7, y: 5.5, w: 5, h: 4 }
  ]);

  const handleLayoutChange = (currentLayout: Layout) => {
    setLayout(currentLayout);
    console.log("Layout JSON:", JSON.stringify(currentLayout));
  };

  return (
    <motion.div 
      key="dashboard"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-0 overflow-auto p-6"
    >
      <div ref={containerRef} className="layout min-h-[600px] w-full relative">
        <ResponsiveGridLayout
          width={width || 1200}
          layouts={{ lg: layout }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={100}
          onLayoutChange={handleLayoutChange}
          dragConfig={{ handle: ".cursor-move" }}
          margin={[24, 24]}
        >
          <div key="bento1">
            <BentoCardWidget title="昨日总盈亏" value="$2,450.80" trend="+12.5%" icon={ArrowUpRight} color="text-emerald-400" />
          </div>
          <div key="bento2">
            <BentoCardWidget title="账户总权益" value="$68,124.20" trend="+2.1%" icon={Wallet} color="text-brand-blue" />
          </div>
          <div key="bento3">
            <BentoCardWidget title="最大回撤" value="4.2%" trend="-0.3%" icon={ArrowDownRight} color="text-rose-400" />
          </div>
          <div key="bento4">
            <BentoCardWidget title="高胜率因子" value="62.5%" trend="+4.2%" icon={TrendingUp} color="text-emerald-400" />
          </div>
          <div key="chart">
            <ChartWidget />
          </div>
          <div key="radar">
            <GlobalRiskRadarWidget />
          </div>
          <div key="strategy">
            <StrategyDotChartWidget />
          </div>
          <div key="orders">
            <OrderWidget />
          </div>
        </ResponsiveGridLayout>
      </div>
    </motion.div>
  );
};

export default function App() {
  const liveTickers = useBinanceTickers();
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = [
    { id: 'dashboard', label: '主面板', icon: LayoutGrid, path: '/' },
    { id: 'market', label: '行情监控', icon: Activity, path: '/market' },
    { id: 'positions', label: '持仓汇总', icon: Layers, path: '/positions' },
    { id: 'logs', label: '交易日志', icon: History, path: '/logs' },
    { id: 'stats', label: '复盘统计', icon: BarChart3, path: '/stats' },
  ] as const;

  const activeTab = tabs.find(t => t.path === location.pathname)?.id || 'dashboard';
  const [marginRate, setMarginRate] = useState(12.5);
  const widgets = useWorkspaceStore(state => state.widgets);

  const activeTickers = liveTickers.filter(t => widgets[t.symbol] !== false);

  const displayTickers = activeTickers.slice(0, 4);
  const overflowTickers = activeTickers.slice(4);

  return (
    <div className="flex flex-col h-screen overflow-hidden selection:bg-brand-blue/30">
      {/* Top Header */}
      <header className="h-16 flex items-center justify-between px-6 bg-[#0A0A0D] shrink-0 relative z-20 border-b border-[#1A1A24]">
        <div className="flex items-center gap-8 flex-1">
          {/* Logo and Nav */}
          <div className="flex items-center gap-6 shrink-0">
            <div className="flex items-center justify-center gap-2 cursor-pointer group">
              <div className="w-8 h-8 bg-brand-blue rounded-[6px] flex items-center justify-center shadow-[0_0_15px_rgba(77,124,255,0.4)] group-hover:bg-[#5E8AFF] transition-colors">
                <Activity className="text-white" size={16} strokeWidth={3} />
              </div>
              <span className="font-bold text-sm tracking-tight text-slate-100">
                NEXUS
              </span>
            </div>
            
            <AppNavigationDropdown />
          </div>

          {/* Market Tickers */}
          <div className="hidden lg:flex items-center ml-auto">
            <MarketTickerDropdown tickers={overflowTickers} />
            <div className="flex items-center gap-3">
              {displayTickers.map(ticker => (
                <PriceTicker key={ticker.symbol} symbol={ticker.symbol} price={ticker.price} change={ticker.change} up={ticker.up} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 shrink-0 pl-6">
          {/* Margin Rate Bar */}
          {widgets.margin && <MarginMonitor rate={marginRate} />}

          {/* Clock & Actions */}
          <div className="flex items-center gap-6">
            {widgets.time && <DigitalClock />}
            <div className="flex items-center gap-3">
              <TopBarSettingsDropdown />
              <NotificationDropdown />
              <UserDropdown />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-auto bg-bg-deep">
        <AnimatePresence mode="wait">
          {/* @ts-ignore */}
          <Routes location={location} key={location.pathname}>
            <Route path="/market" element={
              <motion.div 
                key="market"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 flex p-6 gap-6 overflow-hidden"
              >
              {/* Left Panel: Charts & Stats */}
              <section className="flex-1 flex flex-col gap-6 overflow-hidden min-w-0">
                {/* Main Chart View */}
                <div className="flex-1 bg-bg-card rounded-xl p-6 flex flex-col relative group">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                        BTCUSDT PERP <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-500 text-[10px] rounded uppercase">Live</span>
                      </h2>
                      <div className="flex items-center gap-1 bg-slate-900 rounded-md p-1">
                        {['1M', '5M', '15M', '1H', '4H', '1D'].map(tf => (
                          <button 
                            key={tf} 
                            className={cn(
                              "px-2 py-0.5 text-[10px] font-bold rounded transition-colors",
                              tf === '15M' ? "bg-brand-blue text-white" : "text-slate-500 hover:text-slate-300"
                            )}
                          >
                            {tf}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="p-1.5 text-slate-400 hover:bg-slate-800 rounded">
                        <Settings size={16} />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:bg-slate-800 rounded">
                        <Menu size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 -ml-8 -mb-4 relative">
                    <TradingChart />
                  </div>
                  
                  {/* Real-time Order Book Preview (Overlay Right) */}
                  <div className="absolute right-8 top-28 bottom-8 w-44 invisible xl:visible opacity-0 group-hover:opacity-100 transition-opacity">
                    <OrderBookVisualization />
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: '昨日总盈亏', value: '$2,450.80', trend: '+12.5%', icon: ArrowUpRight, color: 'text-emerald-400' },
                    { label: '账户总权益', value: '$68,124.20', trend: '+2.1%', icon: Wallet, color: 'text-brand-blue' },
                    { label: '最大回撤', value: '4.2%', trend: '-0.3%', icon: ArrowDownRight, color: 'text-rose-400' },
                    { label: '高胜率因子', value: '62.5%', trend: '+4.2%', icon: TrendingUp, color: 'text-emerald-400' },
                  ].map((stat, i) => (
                    <div 
                      key={stat.label}
                      className="bg-bg-card p-4 rounded-xl flex flex-col gap-2 hover:bg-bg-hover transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="text-xs font-medium">{stat.label}</span>
                        <stat.icon size={16} className={stat.color} />
                      </div>
                      <div className="flex items-end justify-between">
                        <span className="text-xl font-bold font-mono tracking-tight tnum">{stat.value}</span>
                        <span className={cn("text-[10px] font-bold tnum", stat.color)}>{stat.trend}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Right Panel: Side Data / Watchlist */}
              <aside className="w-80 hidden lg:flex flex-col gap-6 overflow-hidden shrink-0">
                <div className="flex-1 bg-bg-card rounded-xl flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-border-subtle/30 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Activity size={16} className="text-brand-blue" />
                      自选行情 (WATCHLIST)
                    </h3>
                    <Search size={14} className="text-slate-500 cursor-pointer hover:text-slate-300" />
                  </div>
                  <div className="flex-1 overflow-y-auto p-2">
                    <div className="space-y-1">
                      {MARKET_TICKERS.map((ticker) => (
                        <div key={ticker.symbol} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30 group transition-all cursor-pointer">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-100">{ticker.symbol}</span>
                            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-tight">Perpetual</span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="text-xs font-mono font-medium tnum text-slate-100">{ticker.price}</span>
                            <span className={cn("text-[10px] font-bold tnum", ticker.up ? "text-emerald-400" : "text-rose-400")}>
                              {ticker.change}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Quick Trade Panel (Simplified) */}
                  <div className="p-4 border-t border-border-subtle/30 bg-bg-deep">
                    <div className="grid grid-cols-2 gap-2">
                      <button className="py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[8px] text-xs font-bold transition-all active:scale-95">
                        BUY / LONG
                      </button>
                      <button className="py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-[8px] text-xs font-bold transition-all active:scale-95">
                        SELL / SHORT
                      </button>
                    </div>
                  </div>
                </div>
              </aside>
            </motion.div>
            } />

            <Route path="/positions" element={
              <motion.div 
                key="positions"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 p-6 overflow-hidden flex flex-col"
              >
              <div className="bg-bg-card rounded-xl p-6 flex flex-col h-full overflow-hidden">
                <div className="flex items-center justify-between mb-4 border-b border-border-subtle/30 pb-4">
                  <h3 className="text-sm font-bold text-slate-100">当前持仓与委托 (POSITIONS & ORDERS)</h3>
                  <div className="flex items-center gap-6 text-xs font-bold">
                    <span className="text-slate-400">总持仓价值: <span className="text-slate-100 font-mono tnum">$124,500.20</span></span>
                    <span className="text-slate-400">未实现损益: <span className="text-emerald-400 font-mono tnum">+$1,290.74</span></span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto pr-2">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-bg-card z-10 before:absolute before:inset-0 before:border-b before:border-border-subtle/50 before:pointer-events-none">
                      <tr className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        <th className="py-3 px-2">合约</th>
                        <th className="py-3 px-2">仓位 / 杠杆</th>
                        <th className="py-3 px-2">入口价格</th>
                        <th className="py-3 px-2">标记价格</th>
                        <th className="py-3 px-2">动态 R 风险</th>
                        <th className="py-3 px-2">未实现损益 (P&L)</th>
                        <th className="py-3 px-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs">
                      {POSITION_DATA.map((pos) => (
                        <tr key={pos.symbol} className="border-b border-border-subtle/30 hover:bg-bg-hover transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
                          <td className="py-4 px-2 font-bold text-slate-100">{pos.symbol}</td>
                          <td className="py-4 px-2">
                            <div className="flex items-center gap-2">
                              <span className={cn(
                                "px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold",
                                pos.type === 'Long' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                              )}>
                                {pos.type}
                              </span>
                              <span className="font-mono tnum text-slate-300">{pos.qty}</span>
                              <span className="text-[10px] text-slate-500 font-bold">{pos.leverage}</span>
                            </div>
                          </td>
                          <td className="py-4 px-2 font-mono tnum text-slate-400">{pos.entry}</td>
                          <td className="py-4 px-2 font-mono tnum text-slate-100">{pos.mark}</td>
                          <td className="py-4 px-2">
                            <RiskCalculator entryPrice={pos.entry} qty={pos.qty} />
                          </td>
                          <td className="py-4 px-2">
                            <div className="flex flex-col">
                              <span className={cn("font-mono font-bold tnum", pos.pnl.startsWith('+') ? "text-emerald-400" : "text-rose-400")}>
                                {pos.pnl}
                              </span>
                              <span className={cn("text-[10px] tnum", pos.pnl.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>
                                ({pos.pnlPct})
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-2 text-right">
                            <ClosePositionButton symbol={pos.symbol} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
            } />

            <Route path="/logs" element={
              <motion.div 
                key="logs"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 p-6 overflow-hidden flex flex-col"
              >
              <div className="bg-bg-card rounded-xl p-6 flex flex-col h-full overflow-hidden">
                <div className="flex-none mb-6 h-64">
                  <TradingJournal />
                </div>
                <h3 className="text-sm font-bold text-slate-100 mb-4 border-b border-border-subtle/30 pb-4 uppercase tracking-wider">最近交易日志 (RECENT TRADE LOGS)</h3>
                <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                  {[...Array(12)].map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-bg-deep rounded-lg border border-border-subtle/30 hover:border-border-subtle/80 transition-colors duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
                      <div className="flex items-center gap-4">
                        <div className={cn("w-2 h-2 rounded-full", i % 2 === 0 ? "bg-emerald-500" : "bg-rose-500")} />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-200">{i % 2 === 0 ? 'Buy / Long' : 'Sell / Short'} BTCUSDT</span>
                          <span className="text-[10px] text-slate-500">2024-05-05 14:24:{30+i}</span>
                        </div>
                      </div>
                      <div className="flex gap-10 items-center font-mono text-xs">
                        <div className="flex flex-col items-end">
                          <span className="text-slate-500 text-[10px]">价格</span>
                          <span className="text-slate-100 tnum">64,120.5</span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-slate-500 text-[10px]">数量</span>
                          <span className="text-slate-100 tnum">0.024</span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-slate-500 text-[10px]">手续费</span>
                          <span className="text-slate-500 tnum">0.0001 BTC</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
            } />

            <Route path="/stats" element={
              <motion.div 
                key="stats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 p-6 overflow-auto"
              >
              <div className="bg-bg-card rounded-xl p-6 h-full flex flex-col gap-6">
                <PerformanceStats />
                <div className="grid grid-cols-3 gap-8 h-48 shrink-0 border-t border-border-subtle/30 pt-6">
                  <div className="col-span-1 space-y-6 flex flex-col items-center justify-center border-r border-border-subtle/30 pr-8">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest text-center">盈利因子 (PROFIT FACTOR)</h4>
                    <div className="h-40 w-40 mx-auto relative flex items-center justify-center">
                       <svg className="w-full h-full transform -rotate-90">
                        <circle cx="80" cy="80" r="72" stroke="#1F1F27" strokeWidth="12" fill="transparent" />
                        <circle cx="80" cy="80" r="72" stroke="#4D7CFF" strokeWidth="12" fill="transparent" strokeDasharray="452.4" strokeDashoffset="113.1" strokeLinecap="round" />
                      </svg>
                      <span className="absolute font-bold text-3xl tnum text-slate-100">2.41</span>
                    </div>
                    <p className="text-xs text-center text-slate-400 max-w-[200px] leading-relaxed">近30天平均获利能力出色，盈亏比维持在健康水平。</p>
                  </div>
                  <div className="col-span-2 space-y-6 flex flex-col justify-center pl-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">单周胜率统计 (WIN RATE)</h4>
                    <div className="h-48 flex items-end gap-3 max-w-lg">
                      {[45, 62, 58, 42, 75, 68, 55].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${h}%` }}
                            transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                            className={cn("w-full rounded-t-sm transition-colors duration-[120ms]", i === 4 ? "bg-brand-blue" : "bg-slate-700/50 group-hover:bg-slate-600")}
                          />
                          <span className="text-[10px] text-slate-500 font-mono font-bold">D{i+1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
            } />
            <Route path="/" element={<DashboardPage />} />
          </Routes>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation & Activity Bar */}
      <footer className="h-12 bg-bg-card flex items-center justify-between px-6 shrink-0 z-10 w-full relative">
        <div className="flex items-center gap-6 h-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigate(tab.path)}
              className={cn(
                "flex items-center gap-2 py-4 text-xs font-bold transition-all relative h-full",
                activeTab === tab.id 
                  ? "text-brand-blue" 
                  : "text-slate-500 hover:text-slate-300"
              )}
            >
              <tab.icon size={14} strokeWidth={activeTab === tab.id ? 3 : 2} />
              {tab.label}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTabUnderline"
                  transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.32 }}
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-blue rounded-t-full"
                />
              )}
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span>核心节点已连接 (NODE OK)</span>
          </div>
          <div className="h-4 w-px bg-border-subtle" />
          <div className="flex items-center gap-4 text-slate-500">
            <Settings size={16} className="cursor-pointer hover:text-slate-300 transition-colors" />
            <LayoutGrid size={16} className="cursor-pointer hover:text-slate-300 transition-colors" />
          </div>
        </div>
      </footer>
    </div>
  );
}
