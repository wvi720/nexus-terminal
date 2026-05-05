import React, { memo, useEffect, useState } from 'react';
import { cn } from '../App';

const OrderRow = memo(({ price, amount, type }: { price: string, amount: string, type: 'buy' | 'sell' }) => {
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    setFlash(true);
    const timer = setTimeout(() => setFlash(false), 300);
    return () => clearTimeout(timer);
  }, [amount]); // simple flash on amount change

  return (
    <div className={cn(
      "flex justify-between text-[11px] tnum font-mono transition-colors duration-300",
      type === 'buy' ? "text-emerald-400" : "text-rose-400",
      flash && (type === 'buy' ? "bg-emerald-500/20" : "bg-rose-500/20")
    )}>
      <span>{price}</span>
      <span className="text-slate-400">{amount}</span>
    </div>
  );
});

export const OrderBookVisualization = () => {
  const [bids, setBids] = useState(Array.from({ length: 8 }, (_, i) => ({
    price: `64,1${(9-i*1.2).toFixed(1)}`,
    amount: (Math.random() * 2).toFixed(3)
  })));
  
  const [asks, setAsks] = useState(Array.from({ length: 8 }, (_, i) => ({
    price: `64,2${(i*1.5).toFixed(1)}`,
    amount: (Math.random() * 2).toFixed(3)
  })));

  // Simulate high frequency updates
  useEffect(() => {
    const timer = setInterval(() => {
      // Randomly update one bid and one ask
      setBids(prev => {
        const next = [...prev];
        const idx = Math.floor(Math.random() * next.length);
        next[idx] = { ...next[idx], amount: (Math.random() * 2).toFixed(3) };
        return next;
      });
      setAsks(prev => {
        const next = [...prev];
        const idx = Math.floor(Math.random() * next.length);
        next[idx] = { ...next[idx], amount: (Math.random() * 2).toFixed(3) };
        return next;
      });
    }, 500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="h-full bg-bg-card/80 backdrop-blur-md border border-border-subtle rounded-xl p-3 flex flex-col gap-4">
      <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between">
        <span>Order Book</span>
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      </h3>
      <div className="flex-1 flex flex-col gap-1 overflow-hidden">
        {asks.slice().reverse().map((ask, i) => (
          <OrderRow key={`sell-${ask.price}`} price={ask.price} amount={ask.amount} type="sell" />
        ))}
        <div className="h-px bg-border-subtle my-2" />
        {bids.map((bid, i) => (
          <OrderRow key={`buy-${bid.price}`} price={bid.price} amount={bid.amount} type="buy" />
        ))}
      </div>
    </div>
  );
};
