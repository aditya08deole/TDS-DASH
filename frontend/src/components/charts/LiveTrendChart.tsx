import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

interface ChartProps {
  data: any[];
}

const LiveTrendChart: React.FC<ChartProps> = ({ data }) => {
  const [chartColors, setChartColors] = useState({
    grid: '#334155',
    axis: '#64748b',
    tooltipBg: '#1e293b',
    tooltipBorder: '#334155',
    tooltipText: '#f1f5f9',
    labelColor: '#94a3b8',
    lineColor: '#3b82f6'
  });

  // Update colors when CSS variables change
  useEffect(() => {
    const updateColors = () => {
      const root = document.documentElement;
      const computedStyle = getComputedStyle(root);
      
      setChartColors({
        grid: computedStyle.getPropertyValue('--chart-grid').trim() || '#334155',
        axis: computedStyle.getPropertyValue('--chart-axis').trim() || '#64748b',
        tooltipBg: computedStyle.getPropertyValue('--chart-tooltip-bg').trim() || '#1e293b',
        tooltipBorder: computedStyle.getPropertyValue('--border-default').trim() || '#334155',
        tooltipText: computedStyle.getPropertyValue('--text-primary').trim() || '#f1f5f9',
        labelColor: computedStyle.getPropertyValue('--text-secondary').trim() || '#94a3b8',
        lineColor: computedStyle.getPropertyValue('--brand-primary').trim() || '#3b82f6'
      });
    };

    updateColors();
    
    // Listen for theme changes
    const observer = new MutationObserver(updateColors);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  const formattedData = data.map(item => ({
    time: format(new Date(item.created_at), 'HH:mm'),
    raw_time: item.created_at,
    tds: item.tds
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formattedData}>
          <defs>
            <linearGradient id="colorTds" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartColors.lineColor} stopOpacity={0.4}/>
              <stop offset="95%" stopColor={chartColors.lineColor} stopOpacity={0}/>
            </linearGradient>
          </defs>

          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke={chartColors.grid} 
            vertical={false} 
          />

          <XAxis 
            dataKey="time" 
            stroke={chartColors.axis} 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
            minTickGap={30} 
          />

          <YAxis 
            stroke={chartColors.axis} 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
            domain={[0, 'auto']} 
          />

          <Tooltip 
            contentStyle={{ 
              backgroundColor: chartColors.tooltipBg, 
              border: `1px solid ${chartColors.tooltipBorder}`, 
              borderRadius: '12px', 
              color: chartColors.tooltipText 
            }} 
            labelStyle={{ color: chartColors.labelColor }} 
          />

          <Area 
            type="monotone" 
            dataKey="tds" 
            stroke={chartColors.lineColor} 
            strokeWidth={3} 
            fillOpacity={1} 
            fill="url(#colorTds)" 
            animationDuration={1500} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LiveTrendChart;
