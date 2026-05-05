import React, { useState } from 'react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../App';
import { Camera, Send, Smile, Frown } from 'lucide-react';

export const TradingJournal = () => {
  const [content, setContent] = useState('');
  const [psyState, setPsyState] = useState(5);
  const liveTickers = useWorkspaceStore(state => state.liveTickers);
  
  const handleSnapshot = () => {
    const btc = liveTickers.find(t => t.symbol === 'BTCUSDT');
    const eth = liveTickers.find(t => t.symbol === 'ETHUSDT');
    
    const snapshotText = `
> **Market Snapshot**
> BTC: ${btc?.price || 'N/A'} (${btc?.change || 'N/A'})
> ETH: ${eth?.price || 'N/A'} (${eth?.change || 'N/A'})
> Psy State: ${psyState}/10

`;
    setContent(prev => prev + snapshotText);
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="bg-[#131318] border border-[#2F2F38] rounded-xl p-4 flex flex-col gap-4">
        <div className="flex justify-between items-center">
            <h4 className="text-sm font-bold text-slate-100">新增日志 (New Entry)</h4>
            <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase">心理状态 (Psy State)</span>
                <div className="flex items-center gap-2">
                    <Smile size={14} className="text-emerald-400" />
                    <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        value={psyState}
                        onChange={(e) => setPsyState(parseInt(e.target.value))}
                        className="w-24 accent-brand-blue"
                    />
                    <Frown size={14} className="text-rose-400" />
                    <span className={cn(
                        "font-mono font-bold w-4 text-center",
                        psyState > 7 ? "text-rose-400" : psyState > 4 ? "text-slate-300" : "text-emerald-400"
                    )}>
                        {psyState}
                    </span>
                </div>
            </div>
        </div>
        
        <div className="relative flex-1 min-h-[120px]">
          <textarea 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="支持 Markdown 格式... (Support Markdown)"
            className="w-full h-full bg-[#1C1C24] border border-[#2F2F38] focus:border-brand-blue rounded-lg p-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none resize-none font-mono"
          />
        </div>

        <div className="flex justify-between items-center mt-2">
          <button 
            onClick={handleSnapshot}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-200 hover:bg-[#1C1C24] rounded transition-colors"
          >
            <Camera size={14} />
            抓取当前行情快照
          </button>
          
          <button className="flex items-center gap-2 px-4 py-1.5 bg-brand-blue hover:bg-brand-blue/80 text-white text-xs font-bold rounded shadow-lg transition-colors">
            <Send size={14} />
            保存日志
          </button>
        </div>
      </div>
    </div>
  );
};
