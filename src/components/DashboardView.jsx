
import React, { useMemo } from 'react';
import {
  PhoneCall,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  ArrowRight,
  PhoneIncoming,
  Flag,
  SearchCode,
  Sparkles,
  Clock,
} from 'lucide-react';

import { DEMO_SCENARIOS } from '../data/seedData';
import { RiskBadge, getRiskTheme } from './RiskBadge';

export default function DashboardView({
  dashboardStats,
  history,
  reputationDB,
  onNavigate,
  onRunScenario,
  onInspectHistoryItem,
}) {
  const stats = useMemo(() => {
    if (dashboardStats) {
      return {
        total: dashboardStats.totalCalls ?? 0,
        safe: dashboardStats.safeCalls ?? 0,
        suspicious: dashboardStats.mediumRiskCalls ?? 0,
        highRisk: dashboardStats.highRiskCalls ?? 0,
        avgScore: dashboardStats.averageRiskScore ?? 0,
        flaggedNumbers: dashboardStats.flaggedNumbersCount ?? 0,
      };
    }

    const total = history.length;
    const safe = history.filter(
      (h) => h.assessment.classification.level === 'LOW'
    ).length;
    const suspicious = history.filter(
      (h) => h.assessment.classification.level === 'MEDIUM'
    ).length;
    const highRisk = history.filter(
      (h) => h.assessment.classification.level === 'HIGH'
    ).length;

    const avgScore =
      total > 0
        ? Math.round(
            history.reduce(
              (sum, item) => sum + item.assessment.finalScore,
              0
            ) / total
          )
        : 0;

    const flaggedNumbers = Object.values(reputationDB).filter(
      (r) => !r.trusted && r.reportCount > 0
    ).length;

    return {
      total,
      safe,
      suspicious,
      highRisk,
      avgScore,
      flaggedNumbers,
    };
  }, [dashboardStats, history, reputationDB]);

  const donutSegments = useMemo(() => {
    const total = Math.max(1, stats.total);
    const circumference = 2 * Math.PI * 52;

    const raw = [
      {
        key: 'safe',
        label: 'Safe',
        count: stats.safe,
        color: '#79A98A',
      },
      {
        key: 'suspicious',
        label: 'Suspicious',
        count: stats.suspicious,
        color: '#D6A64D',
      },
      {
        key: 'high',
        label: 'High Risk',
        count: stats.highRisk,
        color: '#D47779',
      },
    ];

    let offsetAcc = 0;

    return raw.map((seg) => {
      const length = (seg.count / total) * circumference;
      const dashOffset = -offsetAcc;
      offsetAcc += length;

      return {
        ...seg,
        length,
        circumference,
        dashOffset,
        pct:
          stats.total > 0
            ? Math.round((seg.count / stats.total) * 100)
            : 0,
      };
    });
  }, [stats]);

  const recentActivity =
    dashboardStats?.recentCalls || history.slice(0, 5);

  const statCards = [
    {
      label: 'Total Calls',
      value: stats.total,
      icon: PhoneCall,
      iconStyle:
        'text-[#0D8A98] bg-[#FAF8F4] border-[#21C6D8]/50',
      cardSurface: 'bg-[#DCE5DF]',
      filterTarget: 'ALL',
    },
    {
      label: 'Safe Calls',
      value: stats.safe,
      icon: ShieldCheck,
      iconStyle:
        'text-[#274B34] bg-[#79A98A]/22 border-[#79A98A]/70',
      cardSurface: 'bg-[#FAF8F4]',
      filterTarget: 'LOW',
    },
    {
      label: 'Suspicious Calls',
      value: stats.suspicious,
      icon: ShieldAlert,
      iconStyle:
        'text-[#6A4A10] bg-[#D6A64D]/22 border-[#D6A64D]/75',
      cardSurface: 'bg-[#FAF8F4]',
      filterTarget: 'MEDIUM',
    },
    {
      label: 'High-Risk Calls',
      value: stats.highRisk,
      icon: ShieldOff,
      iconStyle:
        'text-[#7A2729] bg-[#D47779]/22 border-[#D47779]/75',
      cardSurface: 'bg-[#FAF8F4]',
      filterTarget: 'HIGH',
    },
  ];

  return (
    <div className="space-y-4 animate-fade-slide">

      {/* Compact Dashboard Header */}
      <div className="rounded-2xl bg-[#DCE5DF] border border-[#D5D8D0] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">

        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#30343A] tracking-tight">
            Security Dashboard
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('analysis')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#30343A] text-white font-bold text-sm hover:bg-[#1F2328] transition cursor-pointer"
          >
            <SearchCode className="w-4 h-4 text-[#21C6D8]" />
            Analyze
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulation')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8F4] text-[#30343A] border border-[#21C6D8] font-semibold text-sm hover:bg-white transition cursor-pointer"
          >
            <PhoneIncoming className="w-4 h-4 text-[#0D8A98]" />
            Simulate
          </button>

          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B9A9D3]/45 text-[#30343A] border border-[#B9A9D3] font-semibold text-sm hover:bg-[#B9A9D3]/65 transition cursor-pointer"
          >
            <Flag className="w-4 h-4 text-[#7763E8]" />
            Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate('history', card.filterTarget)}
              className={`text-left ${card.cardSurface} hover:border-[#21C6D8] border border-[#D5D8D0] rounded-2xl p-3 sm:p-4 transition group cursor-pointer shadow-sm`}
            >
              <div className="flex items-center justify-between mb-2">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.iconStyle}`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <ArrowRight className="w-4 h-4 text-[#747B82] group-hover:text-[#0D8A98] group-hover:translate-x-0.5 transition" />
              </div>

              <div className="text-3xl font-extrabold text-[#30343A] font-mono">
                {card.value}
              </div>

              <div className="text-sm font-semibold text-[#30343A] mt-1">
                {card.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Risk Distribution and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">

        {/* Risk Distribution */}
        <div className="lg:col-span-5 bg-[#B9A9D3]/26 border border-[#B9A9D3] rounded-2xl p-4 flex flex-col justify-between shadow-sm">

          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#30343A]">
                Risk Distribution
              </h3>

              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF8F4] text-[#4937AC] border border-[#7763E8]/35">
                {stats.flaggedNumbers} Flagged
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">

              {/* Donut Chart */}
              <div className="relative w-32 h-32 shrink-0 rounded-full bg-[#FAF8F4] border border-[#D5D8D0] p-1 shadow-sm">

                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 132 132"
                >
                  <circle
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke="#E5E1D8"
                    strokeWidth="14"
                  />

                  {stats.total > 0 &&
                    donutSegments.map((seg) =>
                      seg.count > 0 ? (
                        <circle
                          key={seg.key}
                          cx="66"
                          cy="66"
                          r="52"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="14"
                          strokeDasharray={`${seg.length} ${seg.circumference}`}
                          strokeDashoffset={seg.dashOffset}
                        />
                      ) : null
                    )}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold font-mono text-[#30343A]">
                    {stats.avgScore}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#747B82] font-semibold">
                    Avg Risk
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="flex-1 w-full space-y-2.5">
                {donutSegments.map((seg) => (
                  <div key={seg.key} className="space-y-1">

                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-[#30343A] font-semibold">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>

                      <span className="font-mono text-[#30343A]">
                        {seg.count} ({seg.pct}%)
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-[#FAF8F4] border border-[#D5D8D0] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${seg.pct}%`,
                          backgroundColor: seg.color,
                        }}
                      />
                    </div>

                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-7 bg-[#DCE5DF] border border-[#D5D8D0] rounded-2xl p-4 flex flex-col shadow-sm">

          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#30343A]">
              Recent Activity
            </h3>

            <button
              type="button"
              onClick={() => onNavigate('history', 'ALL')}
              className="text-xs font-bold text-[#0D8A98] hover:text-[#086772] inline-flex items-center gap-1 cursor-pointer"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentActivity.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-center text-[#747B82] text-sm">
              No activity yet.
            </div>
          ) : (
            <div className="space-y-2">

              {recentActivity.map((item) => {
                const theme = getRiskTheme(
                  item.assessment.classification.level
                );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInspectHistoryItem(item)}
                    className="w-full text-left bg-[#FAF8F4] hover:bg-white border border-[#D5D8D0] hover:border-[#21C6D8] rounded-xl px-3 py-2 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                  >

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#30343A] truncate">
                          {item.callerName}
                        </span>

                        <span className="font-mono text-xs text-[#747B82]">
                          {item.phoneNumber}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className={`font-mono text-sm font-extrabold ${theme.badgeText}`}>
                          {item.assessment.finalScore}/100
                        </div>

                        <div className="text-[11px] text-[#747B82] flex items-center gap-1 justify-end whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          {new Date(item.timestamp).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      <RiskBadge
                        level={item.assessment.classification.level}
                        size="sm"
                      />
                    </div>
                  </button>
                );
              })}

            </div>
          )}
        </div>
      </div>

      {/* Quick Demo Scenarios */}
      <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-2xl p-4 shadow-sm">

        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-[#7763E8]" />
          <h3 className="text-base font-bold text-[#30343A]">
            Quick Demo Scenarios
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">

          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => onRunScenario(sc)}
              className="text-left bg-[#DCE5DF]/65 hover:bg-[#DCE5DF] border border-[#D5D8D0] hover:border-[#21C6D8] rounded-xl p-3 transition flex flex-col justify-between gap-2 cursor-pointer group"
            >
              <div>
                <div className="text-[11px] font-mono font-semibold text-[#7763E8] mb-1">
                  {sc.phoneNumber}
                </div>

                <div className="text-xs font-bold text-[#30343A] group-hover:text-[#0D8A98] transition">
                  {sc.title}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#D5D8D0] text-[10px] text-[#30343A] font-semibold">
                <span>Run Analysis</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#0D8A98] group-hover:translate-x-0.5 transition" />
              </div>
            </button>
          ))}

        </div>
      </div>

    </div>
  );
}
