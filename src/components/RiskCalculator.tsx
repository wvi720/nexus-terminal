import React, { useState } from 'react';
import { cn } from '../App';

// Assume 1R = 1% of total equity (e.g. $680)
const ACCOUNT_EQUITY = 68124.20;
const ONE_R_VALUE = ACCOUNT_EQUITY * 0.01;

export const RiskCalculator = ({ entryPrice, qty }: { entryPrice: string, qty: string }) => {
  const [stopLoss, setStopLoss] = useState('');
  
  const entryNum = parseFloat(entryPrice.replace(/,/g, ''));
  const qtyNum = parseFloat(qty);
  const slNum = parseFloat(stopLoss);

  let riskR = 0;
  let riskAmount = 0;

  if (!isNaN(slNum) && slNum > 0) {
    riskAmount = Math.abs(entryNum - slNum) * qtyNum;
    riskR = riskAmount / ONE_R_VALUE;
  }

  return (
    <div className="flex flex-col gap-1 w-32">
      <div className="relative flex items-center">
        <span className="absolute left-2 text-slate-500 text-[10px]">SL</span>
        <input 
          type="number" 
          value={stopLoss}
          onChange={(e) => setStopLoss(e.target.value)}
          placeholder="0.00"
          className="w-full bg-[#131318] border border-[#2F2F38] focus:border-brand-blue rounded p-1 pl-6 text-xs text-slate-100 font-mono focus:outline-none transition-colors"
        />
      </div>
      {riskR > 0 && (
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-500">Risk:</span>
          <span className={cn(
            "font-mono font-bold", 
            riskR > 2 ? "text-rose-400" : riskR > 1 ? "text-amber-400" : "text-emerald-400"
          )}>
            -{riskR.toFixed(2)} R
          </span>
        </div>
      )}
    </div>
  );
};
