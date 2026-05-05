import React, { useActionState } from 'react';
import { cn } from '../App';
import { Loader2 } from 'lucide-react';

async function closePositionAction(prevState: any, formData: FormData) {
  const symbol = formData.get('symbol');
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  if (Math.random() > 0.8) {
      return { success: false, message: 'Failed to close position' };
  }
  return { success: true, message: `Position ${symbol} closed` };
}

export const ClosePositionButton = ({ symbol }: { symbol: string }) => {
  const [state, formAction, isPending] = useActionState(closePositionAction, null);

  return (
    <form action={formAction} className="inline-block relative">
      <input type="hidden" name="symbol" value={symbol} />
      <button 
        type="submit" 
        disabled={isPending || state?.success}
        className={cn(
          "px-4 py-1.5 rounded-[6px] transition-all duration-[120ms] ease-[cubic-bezier(0.22,1,0.36,1)] font-bold flex items-center justify-center min-w-[70px]",
          state?.success ? "bg-emerald-500/20 text-emerald-500" : 
          isPending ? "bg-rose-500/50 text-white cursor-not-allowed" : 
          "bg-rose-500/20 hover:bg-rose-500 text-rose-500 hover:text-white"
        )}
      >
        {isPending ? <Loader2 size={14} className="animate-spin" /> : 
         state?.success ? '已平仓' : '平仓'}
      </button>
      {state?.message && !state.success && (
          <div className="absolute top-full mt-1 right-0 text-[10px] text-rose-400 whitespace-nowrap">
              {state.message}
          </div>
      )}
    </form>
  );
};
