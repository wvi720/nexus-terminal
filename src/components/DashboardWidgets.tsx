import React, { useState, useEffect } from 'react';
import { AreaChart, Area, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowUpRight, Wallet, ArrowDownRight, TrendingUp, Activity } from 'lucide-react';
import { cn } from '../App';

// --- Global Risk Radar ---
export const GlobalRiskRadarWidget = () => {
  const [risk, setRisk] = useState(42);

  return (
    <div className="h-full w-full bg-bg-card/60 backdrop-blur-md rounded-xl border border-white/10 p-6 flex flex-col gap-4 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden group cursor-move">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-widest text-slate-100 uppercase">全局风险雷达 (Global Risk Radar)</h2>
        <Activity className="text-brand-blue" size={16} />
      </div>
      <div className="flex-1 flex flex-col justify-center items-center relative">
        <div className="w-32 h-32 relative shrink-0">
          <svg className="w-full h-full transform -rotate-90 drop-shadow-[0_0_15px_rgba(77,124,255,0.3)]">
            <circle cx="64" cy="64" r="56" stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="transparent" />
            <circle 
              cx="64" cy="64" r="56" 
              stroke="#4D7CFF" 
              strokeWidth="12" 
              fill="transparent" 
              strokeDasharray="351.8" 
              strokeDashoffset={351.8 - (351.8 * risk) / 100} 
              strokeLinecap="round" 
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-slate-400 uppercase tracking-widest">Risk</span>
            <span className="text-2xl font-bold tnum text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">{risk}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Strategy Dot Chart ---
const STRATEGY_DATA = Array.from({ length: 50 }, (_, i) => ({
  x: i,
  y: (Math.random() - 0.4) * 100, // PnL
  z: Math.random() * 50 + 10,     // Volume/Size
  strategy: Math.random() > 0.5 ? 'Momentum' : 'Mean Reversion'
}));

export const StrategyDotChartWidget = () => {
  return (
    <div className="h-full w-full bg-bg-card/60 backdrop-blur-md rounded-xl border border-white/10 p-6 flex flex-col gap-4 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden group cursor-move">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-widest text-slate-100 uppercase">策略胜率分布 (Strategy PnL Scatter)</h2>
        <TrendingUp className="text-emerald-400" size={16} />
      </div>
      <div className="flex-1 -ml-6 -mb-6 mt-2 relative">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F1F27" vertical={false} />
            <XAxis dataKey="x" type="number" hide />
            <YAxis dataKey="y" type="number" stroke="#4B5565" fontSize={10} fontFamily="JetBrains Mono" axisLine={false} tickLine={false} />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }} 
              contentStyle={{ backgroundColor: 'rgba(19,19,24,0.8)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
              itemStyle={{ color: '#F1F5F9', fontFamily: 'JetBrains Mono', fontSize: '12px' }}
            />
            <Scatter name="Momentum" data={STRATEGY_DATA.filter(d => d.strategy === 'Momentum')} fill="#4D7CFF">
               {STRATEGY_DATA.filter(d => d.strategy === 'Momentum').map((entry, index) => (
                  <Cell key={`cell-${index}`} fill="rgba(77,124,255,0.8)" />
               ))}
            </Scatter>
             <Scatter name="Mean Reversion" data={STRATEGY_DATA.filter(d => d.strategy === 'Mean Reversion')} fill="#10B981">
                {STRATEGY_DATA.filter(d => d.strategy === 'Mean Reversion').map((entry, index) => (
                  <Cell key={`cell-${index}`} fill="rgba(16,185,129,0.8)" />
               ))}
             </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// --- Bento Card Widget ---
export const BentoCardWidget = ({ title, value, trend, icon: Icon, color }: any) => {
  const [loading, setLoading] = useState(true);

  // Simulate server component data fetching
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800 + Math.random() * 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="h-full w-full bg-bg-card/60 backdrop-blur-md rounded-xl border border-white/10 p-4 flex flex-col justify-between shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:bg-white/[0.04] transition-colors duration-300 cursor-move group">
      <div className="flex items-center justify-between text-slate-400">
        <span className="text-[11px] font-bold uppercase tracking-wider">{title}</span>
        <div className={cn("p-1.5 rounded-lg bg-white/5 group-hover:scale-110 transition-transform", color)}>
           <Icon size={16} />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {loading ? (
          <div className="h-8 w-24 bg-white/5 animate-pulse rounded" />
        ) : (
          <span className="text-2xl font-bold font-mono tracking-tight tnum text-white drop-shadow-sm">{value}</span>
        )}
        {loading ? (
           <div className="h-3 w-12 bg-white/5 animate-pulse rounded mt-1" />
        ) : (
          <span className={cn("text-[11px] font-bold tnum", trend.startsWith('+') ? 'text-emerald-400' : 'text-rose-400')}>
            {trend} vs Yesterday
          </span>
        )}
      </div>
    </div>
  );
};
