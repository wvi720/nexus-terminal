import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { cn } from '../App';

const DRAWDOWN_DATA = Array.from({ length: 60 }, (_, i) => ({
  day: i,
  drawdown: Math.min(0, (Math.sin(i / 5) * 5) - Math.random() * 2)
}));

const PROFIT_DISTRIBUTION = [
  { range: '-$1000+', count: 2 },
  { range: '-$500~-$1000', count: 8 },
  { range: '-$100~-$500', count: 24 },
  { range: '-$0~-$100', count: 45 },
  { range: '$0~$100', count: 52 },
  { range: '$100~$500', count: 31 },
  { range: '$500~$1000', count: 12 },
  { range: '$1000+', count: 5 },
];

export const PerformanceStats = () => {
  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[300px]">
        {/* Max Drawdown Step Chart */}
        <div className="bg-[#131318] border border-[#2F2F38] rounded-xl p-6 flex flex-col gap-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">最大回撤阶梯图 (Max Drawdown)</h3>
          <div className="flex-1 -ml-6 -mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DRAWDOWN_DATA} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="colorDrawdown" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F1F27" vertical={false} />
                <XAxis dataKey="day" hide />
                <YAxis 
                  domain={['auto', 0]} 
                  stroke="#4B5565" 
                  fontSize={10} 
                  fontFamily="JetBrains Mono"
                  tickFormatter={(v) => `${v.toFixed(1)}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#131318', border: '1px solid #2F2F38', borderRadius: '8px' }}
                  itemStyle={{ color: '#F1F5F9', fontFamily: 'JetBrains Mono', fontSize: '12px' }}
                />
                <Area 
                  type="stepAfter" 
                  dataKey="drawdown" 
                  stroke="#F43F5E" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorDrawdown)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit Distribution Histogram */}
        <div className="bg-[#131318] border border-[#2F2F38] rounded-xl p-6 flex flex-col gap-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">收益分布直方图 (Profit Distribution)</h3>
          <div className="flex-1 -ml-6 -mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PROFIT_DISTRIBUTION} margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F1F27" vertical={false} />
                <XAxis 
                  dataKey="range" 
                  stroke="#4B5565" 
                  fontSize={8} 
                  fontFamily="JetBrains Mono"
                  axisLine={false}
                  tickLine={false}
                  angle={-45}
                  textAnchor="end"
                  dy={10}
                />
                <YAxis 
                  stroke="#4B5565" 
                  fontSize={10} 
                  fontFamily="JetBrains Mono"
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  contentStyle={{ backgroundColor: '#131318', border: '1px solid #2F2F38', borderRadius: '8px' }}
                  itemStyle={{ color: '#F1F5F9', fontFamily: 'JetBrains Mono', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {PROFIT_DISTRIBUTION.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.range.includes('-') ? '#F43F5E' : '#10B981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Existing KPI section could go here or we could just leave it below */}
    </div>
  );
};
