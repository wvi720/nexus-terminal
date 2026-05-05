import React, { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, CrosshairMode, CandlestickSeries } from 'lightweight-charts';

export const TradingChart = ({ symbol = 'BTCUSDT' }: { symbol?: string }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#64748B',
      },
      grid: {
        vertLines: { color: '#1F1F27', style: 1 },
        horzLines: { color: '#1F1F27', style: 1 },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
            width: 1,
            color: '#4D7CFF',
            style: 1,
        },
        horzLine: {
            width: 1,
            color: '#4D7CFF',
            style: 1,
        },
      },
      timeScale: {
        borderColor: '#2F2F38',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#2F2F38',
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#10B981',
      downColor: '#F43F5E',
      borderVisible: false,
      wickUpColor: '#10B981',
      wickDownColor: '#F43F5E',
    });

    // Mock data
    const data = [];
    let time = Math.floor(Date.now() / 1000) - 86400 * 30; // 30 days ago
    let lastClose = 62000;
    
    for (let i = 0; i < 300; i++) {
        time += 3600 * 4; // 4H intervals
        const open = lastClose;
        const close = open + (Math.random() - 0.5) * 1000;
        const high = Math.max(open, close) + Math.random() * 500;
        const low = Math.min(open, close) - Math.random() * 500;
        data.push({ time: time as any, open, high, low, close });
        lastClose = close;
    }

    series.setData(data);

    chartRef.current = chart;
    seriesRef.current = series;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth, height: chartContainerRef.current.clientHeight });
      }
    };

    window.addEventListener('resize', handleResize);
    
    // Initial size
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  return (
    <div className="w-full h-full relative">
      <div ref={chartContainerRef} className="absolute inset-0" />
    </div>
  );
};
