import React, { useState, useEffect } from 'react';
import {
  SearchCode,
  Sparkles,
  SlidersHorizontal,
  AlertCircle,
  Trash2,
  Play,
  ChevronDown,
  ChevronUp,
  Database,
  Loader2,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/seedData';
import { validatePhoneNumber } from '../utils/forensicsEngine';
import { lookupReputationApi } from '../utils/api';
import AnalysisResultPanel from './AnalysisResultPanel';

export default function CallerAnalysisView({
  prefillRequest,
  currentAnalysis,
  onRunAnalysis,
}) {
  const [phoneNumber, setPhoneNumber] = useState(
    prefillRequest?.phoneNumber || '+91 98201 14422'
  );
  const [transcript, setTranscript] = useState(
    prefillRequest?.transcript || DEMO_SCENARIOS[2].transcript
  );
  const [callerNameOverride, setCallerNameOverride] = useState(
    prefillRequest?.callerName || ''
  );
  const [error, setError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [repPreview, setRepPreview] = useState(null);
  const [isCheckingRep, setIsCheckingRep] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Signal availability toggles to demonstrate proportional weight redistribution
  const [disabledSignals, setDisabledSignals] = useState({
    behavior: false,
    reputation: false,
    speech: false,
  });

  // Optional behavior telemetry override for custom demo testing
  const [useCustomBehavior, setUseCustomBehavior] = useState(false);
  const [customBehavior, setCustomBehavior] = useState({
    repeatedCalls24h: 8,
    callingAttempts1h: 4,
    avgCallDurationSec: 20,
    shortDurationCallsRatio: 0.75,
    unusualHoursCalls: 3,
    voipSpoofIndicators: true,
    callPatternLabel: 'Custom simulated behavior telemetry',
  });

  useEffect(() => {
    if (prefillRequest) {
      setPhoneNumber(prefillRequest.phoneNumber || '');
      setTranscript(prefillRequest.transcript || '');
      setCallerNameOverride(prefillRequest.callerName || '');
      setError('');
      setRepPreview(null);
    }
  }, [prefillRequest]);

  const handleLoadScenario = async (scenario) => {
    setPhoneNumber(scenario.phoneNumber);
    setTranscript(scenario.transcript);
    setCallerNameOverride(scenario.callerName);
    setError('');
    setRepPreview(null);
    setDisabledSignals({ behavior: false, reputation: false, speech: false });
    setUseCustomBehavior(false);
    setIsAnalyzing(true);
    try {
      await onRunAnalysis({
        phoneNumber: scenario.phoneNumber,
        transcript: scenario.transcript,
        callerNameOverride: scenario.callerName,
        source: `Scenario: ${scenario.title}`,
        disabledSignals: { behavior: false, reputation: false, speech: false },
        overrideMetrics: null,
      });
    } catch (err) {
      setError(err.message || 'Failed to execute scenario analysis on backend.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleQuickReputationLookup = async () => {
    const check = validatePhoneNumber(phoneNumber);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError('');
    setIsCheckingRep(true);
    try {
      const data = await lookupReputationApi(phoneNumber);
      setRepPreview(data);
    } catch (err) {
      setError(err.message || 'Reputation lookup failed.');
    } finally {
      setIsCheckingRep(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validatePhoneNumber(phoneNumber);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    if (
      disabledSignals.behavior &&
      disabledSignals.reputation &&
      (disabledSignals.speech || !transcript.trim())
    ) {
      setError(
        'At least one detection signal (Behavior, Reputation, or Speech transcript) must be active.'
      );
      return;
    }

    setError('');
    setIsAnalyzing(true);
    try {
      await onRunAnalysis({
        phoneNumber,
        transcript,
        callerNameOverride: callerNameOverride.trim() || null,
        source: 'Manual Forensic Scan',
        disabledSignals,
        overrideMetrics: useCustomBehavior ? customBehavior : null,
      });
    } catch (err) {
      setError(err.message || 'Failed to analyze caller on backend.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const samplePhrases = [
    'Share your OTP immediately.',
    'Your KYC has expired and your bank account will be blocked.',
    'Transfer money immediately and do not tell anyone.',
    'You have won a lottery prize! Your account will be suspended if unclaimed.',
  ];

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Header & Quick Demo Scenarios */}
      <div className="bg-[#0E182D] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
              <SearchCode className="w-5 h-5 text-cyan-400" />
              Caller Analysis
            </h2>
          </div>
        </div>

        {/* 5 Demo Scenario Quick-Load Buttons */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Demo Scenarios
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => handleLoadScenario(sc)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#091122] hover:bg-cyan-500/15 text-slate-200 hover:text-cyan-200 border border-slate-700/90 hover:border-cyan-500/40 transition cursor-pointer disabled:opacity-50"
              >
                {sc.title}
              </button>
            ))}
          </div>
        </div>

        {/* Analysis Input Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="phone-input"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Phone Number <span className="text-rose-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleQuickReputationLookup}
                  disabled={isCheckingRep}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer disabled:opacity-50"
                >
                  {isCheckingRep ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Database className="w-3 h-3" />
                  )}
                  Check Registry
                </button>
              </div>
              <input
                id="phone-input"
                type="text"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setRepPreview(null);
                  if (callerNameOverride) setCallerNameOverride('');
                }}
                placeholder="Enter phone number"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="caller-label-input"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Caller Label (Optional)
              </label>
              <input
                id="caller-label-input"
                type="text"
                value={callerNameOverride}
                onChange={(e) => setCallerNameOverride(e.target.value)}
                placeholder="Name or label"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition"
              />
            </div>
          </div>

          {repPreview && (
            <div className="rounded-xl bg-[#091122] border border-indigo-500/35 p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  Registry Result
                </div>
                <div className="text-slate-200">
                  {repPreview.evaluation.reputationLabel} ·{' '}
                  <span className="text-cyan-300">{repPreview.evaluation.fraudCategory}</span> ·{' '}
                  {repPreview.evaluation.reportCount} community reports
                </div>
              </div>
              <span className="font-mono font-bold text-indigo-300 shrink-0">
                Rep Score: {repPreview.evaluation.score}/100
              </span>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="transcript-input"
                className="block text-xs font-semibold text-slate-300"
              >
                Transcript
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTranscript('')}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="transcript-input"
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Enter call transcript"
              className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition resize-y leading-relaxed"
            />
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[11px] text-slate-400 mr-1">Test phrases:</span>
              {samplePhrases.map((phrase, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    setTranscript((prev) =>
                      prev.trim() ? `${prev.trim()} ${phrase}` : phrase
                    )
                  }
                  className="text-[11px] px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
                >
                  + {phrase.slice(0, 26)}…
                </button>
              ))}
            </div>
          </div>

          {/* Collapsible Advanced Forensic Controls */}
          <div className="border border-slate-800 rounded-xl bg-[#091122]/80">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                Advanced Controls
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-4 pb-4 pt-2 border-t border-slate-800 space-y-4">
                <div>
                  <div className="text-[11px] text-slate-400 mb-2">
                    Signal availability
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-200">
                    {[
                      { key: 'behavior', label: 'Behavior Signal Active (30%)' },
                      { key: 'reputation', label: 'Reputation Signal Active (35%)' },
                      { key: 'speech', label: 'Speech Signal Active (35%)' },
                    ].map((sig) => (
                      <label
                        key={sig.key}
                        className="inline-flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={!disabledSignals[sig.key]}
                          onChange={() =>
                            setDisabledSignals((prev) => ({
                              ...prev,
                              [sig.key]: !prev[sig.key],
                            }))
                          }
                          className="accent-cyan-400 rounded"
                        />
                        <span>{sig.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCustomBehavior}
                      onChange={(e) => setUseCustomBehavior(e.target.checked)}
                      className="accent-cyan-400 rounded"
                    />
                    Use custom behavior telemetry
                  </label>

                  {useCustomBehavior && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-400 mb-1">Calls (24h)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={customBehavior.repeatedCalls24h}
                          onChange={(e) =>
                            setCustomBehavior((p) => ({
                              ...p,
                              repeatedCalls24h: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg bg-[#0E182D] border border-slate-700 px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Attempts / hr</label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={customBehavior.callingAttempts1h}
                          onChange={(e) =>
                            setCustomBehavior((p) => ({
                              ...p,
                              callingAttempts1h: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg bg-[#0E182D] border border-slate-700 px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Avg Duration (s)</label>
                        <input
                          type="number"
                          min="1"
                          max="1200"
                          value={customBehavior.avgCallDurationSec}
                          onChange={(e) =>
                            setCustomBehavior((p) => ({
                              ...p,
                              avgCallDurationSec: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg bg-[#0E182D] border border-slate-700 px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="inline-flex items-center gap-2 text-slate-300 pb-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={customBehavior.voipSpoofIndicators}
                            onChange={(e) =>
                              setCustomBehavior((p) => ({
                                ...p,
                                voipSpoofIndicators: e.target.checked,
                              }))
                            }
                            className="accent-cyan-400"
                          />
                          VOIP Spoof Flag
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-[#070D19] font-bold text-sm hover:bg-slate-100 active:scale-[0.99] transition cursor-pointer shadow-lg shadow-cyan-500/10 disabled:opacity-60"
            >
              {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              {isAnalyzing ? 'Analyzing...' : 'Run Forensic Risk Assessment'}
            </button>
          </div>
        </form>
      </div>

      {/* Results Display */}
      {currentAnalysis && <AnalysisResultPanel analysis={currentAnalysis} />}
    </div>
  );
}
