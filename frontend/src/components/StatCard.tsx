import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatProps {
  label: string;
  value: string | number;
  unit: string;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'red' | 'amber' | 'purple';
  isAlert?: boolean;
  isSafe?: boolean;
}

const StatCard: React.FC<StatProps> = ({ label, value, unit, icon: Icon, color, isAlert, isSafe }) => {
  // Dynamic border and glow for Alert / Safe State
  const getBorderStyle = () => {
    if (isAlert) {
      return {
        borderColor: 'var(--status-critical-border)',
        borderWidth: '2px',
        boxShadow: 'var(--glow-critical)',
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      };
    }
    if (isSafe) {
      return {
        borderColor: 'var(--status-success-border)',
        borderWidth: '2px',
        boxShadow: 'var(--glow-success)',
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      };
    }
    return {
      borderColor: 'var(--border-default)',
      borderWidth: '1px',
      boxShadow: 'var(--shadow-sm)'
    };
  };

  const getIconColor = () => {
    const colors = {
      blue: 'var(--brand-primary)',
      green: 'var(--status-success-text)',
      red: 'var(--status-critical-text)',
      amber: 'var(--status-warning)',
      purple: '#A855F7'
    };
    return colors[color];
  };

  return (
    <div 
      className="p-3 sm:p-4 md:p-5 rounded-xl flex flex-col justify-between transition-all duration-300 relative overflow-hidden group h-full border"
      style={{
        backgroundColor: 'var(--bg-tertiary)',
        ...getBorderStyle()
      }}
    >
      {/* Premium gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#38BDF8]/0 to-[#38BDF8]/0 group-hover:from-[#38BDF8]/10 group-hover:to-transparent transition-all duration-500 pointer-events-none"></div>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <span 
            className="text-xs sm:text-sm md:text-base uppercase tracking-wider font-bold"
            style={{ color: 'var(--text-secondary)' }}
          >
            {label}
          </span>
          <Icon 
            className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 transition-transform duration-300 group-hover:scale-110" 
            style={{ color: getIconColor() }}
          />
        </div>
        <div className="flex items-end gap-1 sm:gap-2">
          <span 
            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black transition-all duration-300"
            style={{ color: 'var(--text-primary)' }}
          >
            {value}
          </span>
          <span 
            className="text-sm sm:text-base md:text-lg mb-1 font-bold"
            style={{ color: 'var(--text-secondary)' }}
          >
            {unit}
          </span>
        </div>
      </div>
    </div>
  );
};

export default StatCard;