import React, { useState, useMemo, useEffect } from 'react';
import {
  PhoneIncoming,
  Phone,
  PhoneOff,
  SearchCode,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  MapPin,
  Volume2,
  Loader2,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/seedData';
import { analyzeCallerApi } from '../utils/api';
import { RiskBadge, getRiskTheme } from './RiskBadge';

export default function IncomingCallView({
  onLogSimulationAction,
  onViewFullAnalysis,
}) {
  const [selectedScenarioId, setSelectedScenarioId] = useState(DEMO_SCENARIOS[2].id);
  const [callState, setCallState] = useState('idle'); // idle | ringing | active | rejected
  const [liveAnalysis, setLiveAnalysis] = useState(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [simError, setSimError] = useState('');

  const selectedScenario = useMemo(
    () => DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId) || DEMO_SCENARIOS[0],
    [selectedScenarioId]
  );

  // Fetch dynamic risk assessment from Express backend (persist: false for preview)
  useEffect(() => {
    let cancelled = false;
    async function loadPreview() {
      setIsLoadingPreview(true);
      setSimError('');
      try {
        const res = await analyzeCallerApi({
          phoneNumber: selectedScenario.phoneNumber,
          transcript: selectedScenario.transcript,
          callerNameOverride: selectedScenario.callerName,
          source: `Incoming Call Preview (${selectedScenario.title})`,
          persist: false,
        });
        if (!cancelled) {
          setLiveAnalysis(res.analysis);
        }
      } catch (err) {
        if (!cancelled) {
          setSimError(err.message || 'Unable to compute call preview from backend API.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPreview(false);
        }
      }
    }
    loadPreview();
    return () => {
      cancelled = true;
    };
  }, [selectedScenario]);

  const primaryScenarios = DEMO_SCENARIOS.filter((s) => s.inCallSimulation);
  const extraScenarios = DEMO_SCENARIOS.filter((s) => !s.inCallSimulation);

  const handleInitiate = () => {
    setCallState('ringing');
  };

  const handleAccept = async () => {
    setIsSavingAction(true);
    try {
      await onLogSimulationAction(selectedScenario, 'Simulated Accept / Continue');
      setCallState('active');
    } catch (err) {
      setSimError(err.message || 'Failed to log simulated call acceptance.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleReject = async () => {
    setIsSavingAction(true);
    try {
      await onLogSimulationAction(selectedScenario, 'Simulated Reject / Block');
      setCallState('rejected');
    } catch (err) {
      setSimError(err.message || 'Failed to log simulated call rejection.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleInspect = async () => {
    setIsSavingAction(true);
    try {
      await onViewFullAnalysis(selectedScenario);
    } catch (err) {
      setSimError(err.message || 'Failed to open detailed backend analysis.');
    } finally {
      setIsSavingAction(false);
    }
  };

  const riskLevel = liveAnalysis?.assessment?.classification?.level || 'MEDIUM';
  const theme = getRiskTheme(riskLevel);

  const riskIconMap = {
    LOW: ShieldCheck,
    MEDIUM: ShieldAlert,
    HIGH: ShieldOff,
  };
  const StatusIcon = riskIconMap[riskLevel] || ShieldAlert;

  return (
    <div className="space-y-4 animate-fade-slide">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Controls: Scenario Selection */}
        <div className="lg:col-span-6 bg-[#0E182D] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Incoming Call Simulation
            </h2>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Demo Scenarios
            </div>
            {primaryScenarios.map((sc, index) => {
              const active = sc.id === selectedScenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedScenarioId(sc.id);
                    setCallState('ringing');
                  }}
                  className={`w-full text-left rounded-xl p-4 border transition cursor-pointer flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#132240] border-cyan-400/60 shadow-md shadow-cyan-500/10'
                      : 'bg-[#091122] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-cyan-400">
                        0{index + 1}
                      </span>
                      <span className="text-sm font-bold text-white">{sc.title}</span>
                    </div>
                    <div className="text-xs font-mono text-slate-300 mt-1">
                      {sc.phoneNumber}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700 shrink-0">
                    {sc.badgeHint.replace('Expected: ', '')}
                  </span>
                </button>
              );
            })}
          </div>

          {extraScenarios.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {extraScenarios.map((sc) => {
                const active = sc.id === selectedScenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setSelectedScenarioId(sc.id);
                      setCallState('ringing');
                    }}
                    className={`text-left rounded-xl p-3 border transition cursor-pointer ${
                      active
                        ? 'bg-[#132240] border-cyan-400/60'
                        : 'bg-[#091122] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{sc.title}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {sc.phoneNumber}
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleInitiate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#070D19] font-bold text-sm hover:bg-slate-100 transition cursor-pointer"
            >
              <PhoneIncoming className="w-4 h-4" />
              Initiate Incoming Call
            </button>
            {callState !== 'idle' && (
              <button
                type="button"
                onClick={() => setCallState('idle')}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition cursor-pointer"
              >
                Reset Screen
              </button>
            )}
          </div>

          {simError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-200">
              {simError}
            </div>
          )}

          <div className="text-[11px] text-slate-400">
            Simulated call – no real phone call is placed.
          </div>
        </div>

        {/* Right Panel: Smartphone Mockup */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-[390px] rounded-[2.6rem] bg-[#060B15] border-[6px] border-slate-800 shadow-2xl shadow-black/70 overflow-hidden relative">
            {/* Phone Notch / Status Bar */}
            <div className="px-6 pt-3 pb-2 flex items-center justify-between text-[11px] font-mono text-slate-300 bg-[#080F1E]">
              <span>ScamShield OS</span>
              <div className="w-20 h-4 rounded-full bg-black border border-slate-800" />
              <span>5G · HD</span>
            </div>

            <div className="p-5 min-h-[580px] flex flex-col justify-between bg-gradient-to-b from-[#0A1326] via-[#081020] to-[#060C18]">
              {callState === 'idle' ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <PhoneIncoming className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-white">Ready</h3>
                    <p className="text-xs text-slate-200 font-semibold">
                      {selectedScenario.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInitiate}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500 text-[#070D19] font-bold text-xs hover:bg-cyan-400 transition cursor-pointer"
                  >
                    Start Simulation
                  </button>
                </div>
              ) : (
                <>
                  {/* Caller Header + Pulsing Ring */}
                  <div className="text-center pt-2 space-y-3">
                    <div className="text-[11px] uppercase tracking-widest font-semibold text-cyan-400">
                      {callState === 'ringing' && 'Incoming Call (Simulated)'}
                      {callState === 'active' && 'Call Active · Live NLP Monitor'}
                      {callState === 'rejected' && 'Call Rejected & Blocked (Simulated)'}
                    </div>

                    <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                      {callState === 'ringing' && (
                        <span
                          className={`absolute inset-0 rounded-full border-2 ${theme.badgeBorder} animate-pulse-ring`}
                        />
                      )}
                      <div
                        className={`w-20 h-20 rounded-full border-2 flex items-center justify-center ${theme.panelBg} ${theme.badgeBorder}`}
                      >
                        <StatusIcon className={`w-9 h-9 ${theme.badgeText}`} />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-extrabold text-white tracking-tight">
                        {selectedScenario.callerName}
                      </h3>
                      <p className="text-sm font-mono text-slate-300 mt-0.5">
                        {selectedScenario.phoneNumber}
                      </p>
                      <p className="text-xs text-slate-400 inline-flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {selectedScenario.location}
                      </p>
                    </div>
                  </div>

                  {/* Real-Time ScamShield Risk Banner */}
                  {isLoadingPreview || !liveAnalysis ? (
                    <div className="rounded-2xl border border-slate-800 bg-[#091122] p-6 my-4 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                      <span>Querying Backend Risk Engine...</span>
                    </div>
                  ) : (
                    <div
                      className={`rounded-2xl border p-4 space-y-2.5 my-4 ${theme.panelBg} ${theme.panelBorder}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <RiskBadge
                          level={liveAnalysis.assessment.classification.level}
                          size="sm"
                        />
                        <span
                          className={`font-mono text-sm font-extrabold ${theme.badgeText}`}
                        >
                          Score: {liveAnalysis.assessment.finalScore}/100
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
                        <div className="bg-black/30 rounded-lg py-1.5 px-1">
                          <div className="text-[10px] text-slate-400">Behavior</div>
                          <div className="font-mono text-xs font-bold text-white">
                            {liveAnalysis.behaviorResult.score}
                          </div>
                        </div>
                        <div className="bg-black/30 rounded-lg py-1.5 px-1">
                          <div className="text-[10px] text-slate-400">Reputation</div>
                          <div className="font-mono text-xs font-bold text-white">
                            {liveAnalysis.reputationResult.score}
                          </div>
                        </div>
                        <div className="bg-black/30 rounded-lg py-1.5 px-1">
                          <div className="text-[10px] text-slate-400">Speech</div>
                          <div className="font-mono text-xs font-bold text-white">
                            {liveAnalysis.speechResult.score}
                          </div>
                        </div>
                      </div>

                      {/* Live Speech Intercept Preview */}
                      <div className="bg-black/35 border border-white/10 rounded-xl p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
                          <span className="flex items-center gap-1">
                            <Volume2 className="w-3 h-3 text-cyan-400" />
                            Simulated Speech Intercept
                          </span>
                          <span>
                            {liveAnalysis.speechResult.matchedPhrases.length} flags
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-200 leading-relaxed line-clamp-3">
                          &ldquo;{selectedScenario.transcript}&rdquo;
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Simulated Call Action Buttons */}
                  <div className="space-y-2.5 pt-2">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={isSavingAction}
                        onClick={handleReject}
                        className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer shadow-lg shadow-rose-900/40 disabled:opacity-60"
                      >
                        <PhoneOff className="w-4 h-4" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isSavingAction}
                        onClick={handleAccept}
                        className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-lg shadow-emerald-900/40 disabled:opacity-60"
                      >
                        <Phone className="w-4 h-4" />
                        Accept / Continue
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isSavingAction}
                      onClick={handleInspect}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition cursor-pointer disabled:opacity-60"
                    >
                      <SearchCode className="w-4 h-4 text-cyan-300" />
                      View Analysis
                    </button>

                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
