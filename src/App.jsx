import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  LayoutDashboard,
  SearchCode,
  PhoneIncoming,
  History,
  Flag,
  Menu,
  X,
  Database,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  analyzeCallerApi,
  checkBackendHealth,
  clearCallsApi,
  deleteCallApi,
  fetchAllReputationsApi,
  fetchCallByIdApi,
  fetchCallsApi,
  fetchDashboardStats,
  resetDemoDataApi,
  submitReportApi,
} from './utils/api';
import DashboardView from './components/DashboardView';
import CallerAnalysisView from './components/CallerAnalysisView';
import IncomingCallView from './components/IncomingCallView';
import CallHistoryView from './components/CallHistoryView';
import ReportCallerView from './components/ReportCallerView';
import AnalysisResultPanel from './components/AnalysisResultPanel';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'Caller Analysis', icon: SearchCode },
  { id: 'simulation', label: 'Incoming Call Sim', icon: PhoneIncoming },
  { id: 'history', label: 'Call History', icon: History },
  { id: 'report', label: 'Report Caller', icon: Flag },
];

export default function App() {
  const [reputationDB, setReputationDB] = useState({});
  const [history, setHistory] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);

  const [backendStatus, setBackendStatus] = useState('connecting'); // connecting | connected | error
  const [backendError, setBackendError] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [historyFilter, setHistoryFilter] = useState('ALL');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [prefillRequest, setPrefillRequest] = useState(null);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [dashboardInspectItem, setDashboardInspectItem] = useState(null);

  const syncFromBackend = useCallback(async () => {
    setBackendStatus('connecting');
    setBackendError('');
    try {
      const [healthRes, dashRes, callsRes, repRes] = await Promise.all([
        checkBackendHealth(),
        fetchDashboardStats(),
        fetchCallsApi(),
        fetchAllReputationsApi(),
      ]);

      if (healthRes?.status === 'ok') {
        setBackendStatus('connected');
      }
      setDashboardStats(dashRes.dashboard);
      setHistory(callsRes.calls || []);
      setReputationDB(repRes.records || {});
      setCurrentAnalysis((prev) => prev || callsRes.calls?.[0] || null);
    } catch (err) {
      setBackendStatus('error');
      setBackendError(
        err.message ||
          'Cannot reach Express backend. Start the backend server with "npm run server" or "npm run dev:full".'
      );
    }
  }, []);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const refreshDashboardAndCalls = async () => {
    const [dashRes, callsRes] = await Promise.all([
      fetchDashboardStats(),
      fetchCallsApi(),
    ]);
    setDashboardStats(dashRes.dashboard);
    setHistory(callsRes.calls || []);
  };

  const handleNavigate = (tabId, filter = 'ALL') => {
    if (tabId === 'history') {
      setHistoryFilter(filter);
    }
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleRunAnalysis = async ({
    phoneNumber,
    transcript,
    callerNameOverride,
    source,
    disabledSignals,
    overrideMetrics,
  }) => {
    const res = await analyzeCallerApi({
      phoneNumber,
      transcript,
      callerNameOverride,
      source,
      disabledSignals,
      overrideMetrics,
      persist: true,
    });
    const result = res.analysis;
    setCurrentAnalysis(result);
    await refreshDashboardAndCalls();
    return result;
  };

  const handleRunDemoScenario = async (scenario) => {
    setPrefillRequest({
      phoneNumber: scenario.phoneNumber,
      transcript: scenario.transcript,
      callerName: scenario.callerName,
      nonce: Date.now(),
    });
    setActiveTab('analysis');
    setMobileMenuOpen(false);
    try {
      await handleRunAnalysis({
        phoneNumber: scenario.phoneNumber,
        transcript: scenario.transcript,
        callerNameOverride: scenario.callerName,
        source: `Scenario: ${scenario.title}`,
        disabledSignals: { behavior: false, reputation: false, speech: false },
        overrideMetrics: null,
      });
    } catch (err) {
      setBackendError(err.message || 'Scenario execution failed.');
    }
  };

  const handleLogSimulationAction = async (scenario, actionLabel) => {
    await handleRunAnalysis({
      phoneNumber: scenario.phoneNumber,
      transcript: scenario.transcript,
      callerNameOverride: scenario.callerName,
      source: actionLabel,
      disabledSignals: { behavior: false, reputation: false, speech: false },
      overrideMetrics: null,
    });
  };

  const handleViewSimulationAnalysis = async (scenario) => {
    const result = await handleRunAnalysis({
      phoneNumber: scenario.phoneNumber,
      transcript: scenario.transcript,
      callerNameOverride: scenario.callerName,
      source: 'Incoming Call Simulation -> Detailed Analysis',
      disabledSignals: { behavior: false, reputation: false, speech: false },
      overrideMetrics: null,
    });
    setPrefillRequest({
      phoneNumber: result.phoneNumber,
      transcript: result.transcript,
      callerName: result.callerName,
      nonce: Date.now(),
    });
    setCurrentAnalysis(result);
    setActiveTab('analysis');
  };

  const handleSubmitReport = async ({ phoneNumber, category, notes, callerAlias }) => {
    const res = await submitReportApi({
      phoneNumber,
      category,
      notes,
      callerAlias,
    });
    const [repRes, dashRes] = await Promise.all([
      fetchAllReputationsApi(),
      fetchDashboardStats(),
    ]);
    setReputationDB(repRes.records || {});
    setDashboardStats(dashRes.dashboard);
    return res;
  };

  const handleAnalyzeReportedNumber = async (phone) => {
    setPrefillRequest({
      phoneNumber: phone,
      transcript: '',
      callerName: '',
      nonce: Date.now(),
    });
    setActiveTab('analysis');
    try {
      const result = await handleRunAnalysis({
        phoneNumber: phone,
        transcript: '',
        callerNameOverride: null,
        source: 'Post-Report Verification',
        disabledSignals: { behavior: false, reputation: false, speech: false },
        overrideMetrics: null,
      });
      setCurrentAnalysis(result);
    } catch (err) {
      setBackendError(err.message || 'Verification analysis failed.');
    }
  };

  const handleDeleteHistoryEntry = async (id) => {
    try {
      await deleteCallApi(id);
      await refreshDashboardAndCalls();
    } catch (err) {
      setBackendError(err.message || 'Failed to delete call record.');
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearCallsApi();
      await refreshDashboardAndCalls();
    } catch (err) {
      setBackendError(err.message || 'Failed to clear call records.');
    }
  };

  const handleResetDemoData = async () => {
    try {
      await resetDemoDataApi();
      await syncFromBackend();
    } catch (err) {
      setBackendError(err.message || 'Failed to reset demo data.');
    }
  };

  const handleInspectDashboardItem = async (item) => {
    setDashboardInspectItem(item);
    try {
      const res = await fetchCallByIdApi(item.id);
      if (res?.call) {
        setDashboardInspectItem(res.call);
      }
    } catch {
      // Keep existing item preview if single fetch fails
    }
  };

  const handleReanalyzeHistoryItem = (item) => {
    setPrefillRequest({
      phoneNumber: item.phoneNumber,
      transcript: item.transcript || '',
      callerName: item.callerName || '',
      nonce: Date.now(),
    });
    setCurrentAnalysis(item);
    setActiveTab('analysis');
  };

  return (
    <div className="min-h-screen bg-[#F2EFE8] text-[#30343A] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D5D8D0] bg-[#FAF8F4]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#30343A] border border-[#30343A] flex items-center justify-center shadow-sm">
              <Shield className="w-5 h-5 text-[#21C6D8] stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#30343A]">
                  ScamShield AI
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#B9A9D3]/45 text-[#4937AC] border border-[#B9A9D3]">
                  Forensics Lab
                </span>
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#EAE6DC] p-1 rounded-xl border border-[#D5D8D0]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#30343A] text-white shadow-sm'
                      : 'text-[#30343A] hover:bg-[#FAF8F4]/80'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? 'text-[#21C6D8]' : 'text-[#747B82]'
                    }`}
                  />
                  <span>{item.label}</span>
                  {item.id === 'history' && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? 'bg-[#21C6D8]/20 text-[#21C6D8]'
                          : 'bg-[#DCE5DF] text-[#30343A] border border-[#D5D8D0]'
                      }`}
                    >
                      {history.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Backend Status Pill + Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={syncFromBackend}
              title="Refresh data from Express + SQLite backend"
              className={`hidden md:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border cursor-pointer transition font-semibold ${
                backendStatus === 'connected'
                  ? 'text-[#274B34] bg-[#79A98A]/20 border-[#79A98A]/65'
                  : backendStatus === 'connecting'
                    ? 'text-[#6A4A10] bg-[#D6A64D]/20 border-[#D6A64D]/65'
                    : 'text-[#7A2729] bg-[#D47779]/22 border-[#D47779]/75'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                {backendStatus === 'connected'
                  ? 'SQLite API Connected'
                  : backendStatus === 'connecting'
                    ? 'Connecting API...'
                    : 'API Offline (Retry)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="lg:hidden p-2 rounded-xl bg-[#DCE5DF] border border-[#D5D8D0] text-[#30343A] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#D5D8D0] bg-[#FAF8F4] px-4 py-3 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#30343A] text-white'
                      : 'text-[#30343A] hover:bg-[#DCE5DF]/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-[#21C6D8]' : 'text-[#747B82]'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.id === 'history' && (
                    <span className="font-mono text-xs">{history.length}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {backendError && (
          <div className="rounded-2xl bg-[#D47779]/18 border border-[#D47779]/75 px-4 py-3 text-xs text-[#7A2729] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-[#7A2729] shrink-0" />
              <span>{backendError}</span>
            </div>
            <button
              type="button"
              onClick={syncFromBackend}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FAF8F4] hover:bg-white border border-[#D47779] text-[#30343A] font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            dashboardStats={dashboardStats}
            history={history}
            reputationDB={reputationDB}
            onNavigate={handleNavigate}
            onRunScenario={handleRunDemoScenario}
            onInspectHistoryItem={handleInspectDashboardItem}
          />
        )}

        {activeTab === 'analysis' && (
          <CallerAnalysisView
            prefillRequest={prefillRequest}
            currentAnalysis={currentAnalysis}
            onRunAnalysis={handleRunAnalysis}
          />
        )}

        {activeTab === 'simulation' && (
          <IncomingCallView
            onLogSimulationAction={handleLogSimulationAction}
            onViewFullAnalysis={handleViewSimulationAnalysis}
          />
        )}

        {activeTab === 'history' && (
          <CallHistoryView
            history={history}
            initialFilter={historyFilter}
            onDeleteEntry={handleDeleteHistoryEntry}
            onClearHistory={handleClearHistory}
            onResetDemoData={handleResetDemoData}
            onReanalyzeInTab={handleReanalyzeHistoryItem}
          />
        )}

        {activeTab === 'report' && (
          <ReportCallerView
            reputationDB={reputationDB}
            onSubmitReport={handleSubmitReport}
            onAnalyzeNumber={handleAnalyzeReportedNumber}
          />
        )}
      </main>

      {/* Quick Inspect Modal from Dashboard Recent Activity */}
      {dashboardInspectItem && (
        <div
          className="fixed inset-0 z-50 bg-[#30343A]/45 backdrop-blur-xs flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setDashboardInspectItem(null)}
        >
          <div
            className="w-full max-w-5xl bg-[#F2EFE8] border border-[#D5D8D0] rounded-2xl p-5 sm:p-6 my-8 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#D5D8D0] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#30343A]">
                  Recent Call Forensic Details
                </h3>
                <p className="text-xs text-[#747B82] font-mono">
                  {dashboardInspectItem.id} · {dashboardInspectItem.source}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = dashboardInspectItem;
                    setDashboardInspectItem(null);
                    handleReanalyzeHistoryItem(target);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#30343A] text-white text-xs font-bold hover:bg-[#1F2328] transition cursor-pointer"
                >
                  Open in Caller Analysis
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardInspectItem(null)}
                  className="p-1.5 rounded-lg bg-[#DCE5DF] border border-[#D5D8D0] text-[#30343A] hover:bg-[#CFDAD3] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <AnalysisResultPanel analysis={dashboardInspectItem} />
          </div>
        </div>
      )}

    </div>
  );
}
