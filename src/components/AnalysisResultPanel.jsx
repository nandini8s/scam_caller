import React from 'react';
import {
  Activity,
  Database,
  MessageSquareWarning,
  AlertTriangle,
  CheckCircle2,
  Scale,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { RiskBadge, RiskScoreGauge, getRiskTheme } from './RiskBadge';

function getScoreBarColor(score) {
  if (score === null || score === undefined) return 'bg-[#D5D8D0]';
  if (score <= 30) return 'bg-[#79A98A]';
  if (score <= 65) return 'bg-[#D6A64D]';
  return 'bg-[#D47779]';
}

function getScoreTextColor(score) {
  if (score === null || score === undefined) return 'text-[#747B82]';
  if (score <= 30) return 'text-[#274B34]';
  if (score <= 65) return 'text-[#6A4A10]';
  return 'text-[#7A2729]';
}

export default function AnalysisResultPanel({ analysis }) {
  if (!analysis) return null;

  const {
    phoneNumber,
    callerName,
    timestamp,
    behaviorResult,
    reputationResult,
    speechResult,
    assessment,
  } = analysis;

  const theme = getRiskTheme(assessment.classification.level);
  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Top Risk Assessment Engine Banner */}
      <div
        className={`rounded-2xl border p-6 bg-[#DCE5DF] ${theme.panelBorder} shadow-sm`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <RiskScoreGauge
              score={assessment.finalScore}
              level={assessment.classification.level}
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <RiskBadge level={assessment.classification.level} size="lg" />
                {assessment.redistributed && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#7763E8]/15 text-[#4937AC] border border-[#7763E8]/35">
                    <Scale className="w-3.5 h-3.5 text-[#7763E8]" />
                    Weights Adjusted
                  </span>
                )}
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#30343A] tracking-tight">
                  {callerName}
                </h3>
                <p className="text-sm font-mono text-[#747B82] font-medium">
                  {phoneNumber}
                </p>
              </div>
            </div>
          </div>

          {/* AI Risk Formula Card (Lavender Accent Surface) */}
          <div className="bg-[#B9A9D3]/28 border border-[#B9A9D3] rounded-xl p-4 min-w-[260px] space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-[#4B399E] font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#7763E8]" />
              Risk Assessment Formula
            </div>
            <div className="font-mono text-xs text-[#30343A] space-y-1">
              {assessment.breakdown.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <span className="text-[#565C63]">
                    {item.key === 'behavior'
                      ? 'Behavior'
                      : item.key === 'reputation'
                        ? 'Reputation'
                        : 'Speech'}{' '}
                    ({Math.round(item.effectiveWeight * 100)}%)
                  </span>
                  <span className="font-semibold">
                    {item.available
                      ? `${item.rawScore} × ${item.effectiveWeight.toFixed(2)} = ${item.weightedContribution}`
                      : 'Unavailable'}
                  </span>
                </div>
              ))}
              <div className="border-t border-[#B9A9D3] pt-1.5 mt-1.5 flex items-center justify-between font-bold text-[#30343A]">
                <span>Final Score</span>
                <span className={theme.badgeText}>{assessment.finalScore} / 100</span>
              </div>
            </div>
            {timestamp && (
              <div className="text-[11px] text-[#5F666D] pt-1">
                Analyzed: {new Date(timestamp).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Visual Score Breakdown Bars */}
        <div className="mt-4 pt-4 border-t border-[#C7D1CA]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#30343A]">
              Score Breakdown
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {assessment.breakdown.map((item) => (
              <div
                key={item.key}
                className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-xl p-3.5"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#30343A]">{item.name}</span>
                  <span className={`font-mono font-bold ${getScoreTextColor(item.rawScore)}`}>
                    {item.available ? `${item.rawScore}/100` : 'N/A'}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#E6E3DA] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(
                      item.rawScore
                    )}`}
                    style={{ width: `${item.available ? item.rawScore : 0}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#747B82]">
                  <span>
                    Weight: {Math.round(item.effectiveWeight * 100)}%
                    {assessment.redistributed && item.available
                      ? ` (base ${Math.round(item.baseWeight * 100)}%)`
                      : ''}
                  </span>
                  <span className="font-mono font-semibold text-[#30343A]">
                    +{item.weightedContribution} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Three Independent Analysis Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Module A: Call Behavior Analysis */}
        <div className="bg-[#DCE5DF] border border-[#D5D8D0] rounded-2xl p-5 flex flex-col shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF8F4] border border-[#21C6D8]/50 flex items-center justify-center text-[#0D8A98]">
                <Activity className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#30343A]">
                  Call Behavior
                </h4>
                <p className="text-xs text-[#747B82]">Base Weight: 30%</p>
              </div>
            </div>
            <span
              className={`font-mono text-lg font-extrabold ${getScoreTextColor(
                behaviorResult.score
              )}`}
            >
              {behaviorResult.available ? behaviorResult.score : '—'}
            </span>
          </div>

          {behaviorResult.available && behaviorResult.metrics ? (
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Repeated Calls (24h)</div>
                <div className="font-mono text-sm font-bold text-[#30343A] mt-0.5">
                  {behaviorResult.metrics.repeatedCalls24h} calls
                </div>
              </div>
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Attempts / Hour</div>
                <div className="font-mono text-sm font-bold text-[#30343A] mt-0.5">
                  {behaviorResult.metrics.callingAttempts1h} / hr
                </div>
              </div>
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Avg Duration</div>
                <div className="font-mono text-sm font-bold text-[#30343A] mt-0.5">
                  {behaviorResult.metrics.avgCallDurationSec}s
                </div>
              </div>
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Short-Drop Ratio</div>
                <div className="font-mono text-sm font-bold text-[#30343A] mt-0.5">
                  {Math.round(behaviorResult.metrics.shortDurationCallsRatio * 100)}%
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-xl p-3 mb-4 text-xs text-[#747B82] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#0D8A98] shrink-0" />
              Telemetry unavailable — weight redistributed across active signals.
            </div>
          )}

          <details className="mt-auto border-t border-[#C7D1CA] pt-3">
            <summary className="text-xs font-semibold text-[#30343A] cursor-pointer">
              Behavioral Findings ({behaviorResult.reasons.length})
            </summary>
            <ul className="space-y-1.5 text-xs text-[#30343A] mt-3">
              {behaviorResult.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#21C6D8] mt-1.5 shrink-0" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>

        {/* Module B: Caller Reputation Analysis (Soft Lavender Surface) */}
        <div className="bg-[#B9A9D3]/30 border border-[#B9A9D3] rounded-2xl p-5 flex flex-col shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF8F4] border border-[#7763E8]/45 flex items-center justify-center text-[#7763E8]">
                <Database className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#30343A]">
                  Caller Reputation
                </h4>
                <p className="text-xs text-[#5E586B]">Base Weight: 35%</p>
              </div>
            </div>
            <span
              className={`font-mono text-lg font-extrabold ${getScoreTextColor(
                reputationResult.score
              )}`}
            >
              {reputationResult.available ? reputationResult.score : '—'}
            </span>
          </div>

          {reputationResult.available ? (
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Report Count</div>
                <div className="font-mono text-sm font-bold text-[#30343A] mt-0.5">
                  {reputationResult.reportCount} reports
                </div>
              </div>
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">Registry Match</div>
                <div className="text-xs font-semibold text-[#30343A] mt-1">
                  {reputationResult.isKnown ? 'Known Record' : 'Unknown Number'}
                </div>
              </div>
              <div className="col-span-2 bg-[#FAF8F4] border border-[#D5D8D0] rounded-lg p-2.5">
                <div className="text-[11px] text-[#747B82]">
                  Reputation &amp; Fraud Category
                </div>
                <div className="text-xs font-bold text-[#30343A] mt-0.5">
                  {reputationResult.reputationLabel}
                </div>
                <div className="text-xs text-[#5E656C] mt-0.5">
                  Category:{' '}
                  <span className="font-semibold text-[#5A45C6]">
                    {reputationResult.fraudCategory}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-xl p-3 mb-4 text-xs text-[#747B82] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#7763E8] shrink-0" />
              Reputation lookup skipped — weight redistributed proportionally.
            </div>
          )}

          <details className="mt-auto border-t border-[#B9A9D3] pt-3">
            <summary className="text-xs font-semibold text-[#30343A] cursor-pointer">
              Reputation Findings ({reputationResult.reasons.length})
            </summary>
            <ul className="space-y-1.5 text-xs text-[#30343A] mt-3">
              {reputationResult.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7763E8] mt-1.5 shrink-0" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>

        {/* Module C: Speech Analysis (NLP - AI Electric Violet Accent) */}
        <div className="bg-[#DCE5DF] border border-[#D5D8D0] rounded-2xl p-5 flex flex-col shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF8F4] border border-[#7763E8]/50 flex items-center justify-center text-[#7763E8]">
                <MessageSquareWarning className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#30343A]">
                  Speech NLP
                </h4>
                <p className="text-xs text-[#747B82]">Base Weight: 35%</p>
              </div>
            </div>
            <span
              className={`font-mono text-lg font-extrabold ${getScoreTextColor(
                speechResult.score
              )}`}
            >
              {speechResult.available ? speechResult.score : '—'}
            </span>
          </div>

          {speechResult.available ? (
            <div className="space-y-3 mb-3">
              <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-xl p-3.5">
                <div className="text-[11px] text-[#747B82] mb-1.5 flex items-center justify-between font-medium">
                  <span>Forensic Highlighted Transcript</span>
                  <span className="font-mono font-bold text-[#7763E8]">
                    {speechResult.matchedPhrases.length} flags
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#30343A]">
                  {speechResult.highlightedSegments.map((seg, i) =>
                    seg.isSuspicious ? (
                      <mark
                        key={i}
                        title={`${seg.category}: ${seg.label}`}
                        className="bg-[#D47779]/28 text-[#6E2224] border border-[#D47779] rounded px-1 py-0.5 font-semibold mx-0.5"
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-[#FAF8F4] border border-[#D5D8D0] rounded-xl p-3 mb-4 text-xs text-[#747B82] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#7763E8] shrink-0" />
              No transcript supplied — Speech signal unavailable and weights adjusted.
            </div>
          )}

          <div className="mt-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A6168]">
              Summary
            </div>
            <p className="text-xs text-[#30343A] leading-relaxed flex items-start gap-2">
              {speechResult.available && speechResult.matchedPhrases.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-[#9B3639] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#2E6240] shrink-0 mt-0.5" />
              )}
              <span>{speechResult.summary}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Suspicious Phrases & Forensic Explanations */}
      {speechResult.available && speechResult.matchedPhrases.length > 0 && (
        <details className="bg-[#FAF8F4] border border-[#D47779]/70 rounded-2xl p-4 shadow-sm">
          <summary className="text-sm font-bold text-[#30343A] cursor-pointer flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#7A2729]" />
            Suspicious Phrases ({speechResult.matchedPhrases.length})
          </summary>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
            {speechResult.matchedPhrases.map((phrase) => (
              <div
                key={phrase.id}
                className="bg-[#F2EFE8] border border-[#D5D8D0] rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A2729]">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#D47779]" />
                    &ldquo;{phrase.matchedText}&rdquo;
                  </span>
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#D47779]/22 text-[#7A2729] border border-[#D47779]/60">
                    +{phrase.points} pts
                  </span>
                </div>
                <div className="text-[11px] uppercase tracking-wider text-[#7763E8] font-bold">
                  {phrase.category}
                </div>
                <p className="text-xs text-[#30343A] leading-relaxed">
                  {phrase.explanation}
                </p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
