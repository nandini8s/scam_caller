import React from 'react';
import { ShieldCheck, ShieldAlert, ShieldOff } from 'lucide-react';

export function getRiskTheme(level) {
  switch (level) {
    case 'LOW':
      return {
        label: 'LOW RISK',
        badgeBg: 'bg-[#79A98A]/20',
        badgeText: 'text-[#274B34]',
        badgeBorder: 'border-[#79A98A]/70',
        solidBg: 'bg-[#79A98A]',
        panelBg: 'bg-[#79A98A]/14',
        panelBorder: 'border-[#79A98A]/70',
        stroke: '#79A98A',
        glow: 'shadow-sm',
        Icon: ShieldCheck,
      };
    case 'MEDIUM':
      return {
        label: 'MEDIUM RISK',
        badgeBg: 'bg-[#D6A64D]/20',
        badgeText: 'text-[#6A4A10]',
        badgeBorder: 'border-[#D6A64D]/75',
        solidBg: 'bg-[#D6A64D]',
        panelBg: 'bg-[#D6A64D]/14',
        panelBorder: 'border-[#D6A64D]/75',
        stroke: '#D6A64D',
        glow: 'shadow-sm',
        Icon: ShieldAlert,
      };
    case 'HIGH':
    default:
      return {
        label: 'HIGH RISK',
        badgeBg: 'bg-[#D47779]/22',
        badgeText: 'text-[#7A2729]',
        badgeBorder: 'border-[#D47779]/80',
        solidBg: 'bg-[#D47779]',
        panelBg: 'bg-[#D47779]/14',
        panelBorder: 'border-[#D47779]/80',
        stroke: '#D47779',
        glow: 'shadow-sm',
        Icon: ShieldOff,
      };
  }
}

export function RiskBadge({ level, size = 'md', showIcon = true }) {
  const theme = getRiskTheme(level);
  const Icon = theme.Icon;
  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] gap-1'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm gap-2'
        : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold tracking-wide rounded-full border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder} ${sizeClasses}`}
    >
      {showIcon && <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />}
      {theme.label}
    </span>
  );
}

export function RiskScoreGauge({ score, level, size = 148 }) {
  const theme = getRiskTheme(level);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 rounded-full bg-[#FAF8F4] border border-[#D5D8D0] p-1.5 shadow-sm"
      style={{ width: size, height: size }}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="#D5D8D0"
          strokeWidth="10"
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={theme.stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold text-[#30343A] font-mono leading-none">
          {clamped}
        </span>
        <span className="text-[11px] uppercase tracking-widest text-[#747B82] mt-1 font-medium">
          / 100 Risk
        </span>
      </div>
    </div>
  );
}
