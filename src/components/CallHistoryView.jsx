import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  Trash2,
  Eye,
  RotateCcw,
  X,
  Clock,
  Filter,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { fetchCallByIdApi } from '../utils/api';
import { RiskBadge, getRiskTheme } from './RiskBadge';
import AnalysisResultPanel from './AnalysisResultPanel';

export default function CallHistoryView({
  history,
  initialFilter = 'ALL',
  onDeleteEntry,
  onClearHistory,
  onResetDemoData,
  onReanalyzeInTab,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState(initialFilter);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailError, setDetailError] = useState('');

  React.useEffect(() => {
    setRiskFilter(initialFilter || 'ALL');
  }, [initialFilter]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      const levelMatch =
        riskFilter === 'ALL' || item.assessment.classification.level === riskFilter;
      if (!levelMatch) return false;

      if (!q) return true;
      const haystack = [
        item.phoneNumber,
        item.callerName,
        item.source,
        ...(item.assessment.detectionReasons || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [history, searchQuery, riskFilter]);

  const counts = useMemo(
    () => ({
      ALL: history.length,
      LOW: history.filter((h) => h.assessment.classification.level === 'LOW').length,
      MEDIUM: history.filter((h) => h.assessment.classification.level === 'MEDIUM').length,
      HIGH: history.filter((h) => h.assessment.classification.level === 'HIGH').length,
    }),
    [history]
  );

  const handleInspect = async (item) => {
    setDetailError('');
    setSelectedItem(item);
    setIsLoadingDetails(true);
    try {
      const res = await fetchCallByIdApi(item.id);
      if (res?.call) {
        setSelectedItem(res.call);
      }
    } catch (err) {
      setDetailError(err.message || 'Could not refresh record from backend.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Header & Controls */}
      <div className="bg-[#0E182D] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
              <History className="w-5 h-5 text-cyan-400" />
              Call History
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Demo Data
            </button>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Logs
              </button>
            )}
          </div>
        </div>

        {/* Search + Filter Pills */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search caller or phone number"
              className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 mr-1 hidden sm:inline" />
            {[
              { id: 'ALL', label: 'All' },
              { id: 'LOW', label: 'Low Risk' },
              { id: 'MEDIUM', label: 'Medium Risk' },
              { id: 'HIGH', label: 'High Risk' },
            ].map((tab) => {
              const active = riskFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRiskFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#070D19] border-white'
                      : 'bg-[#091122] text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {tab.label} ({counts[tab.id]})
                </button>
              );
            })}
          </div>
        </div>

        {/* History List */}
        {filteredHistory.length === 0 ? (
          <div className="rounded-xl bg-[#091122] border border-slate-800 p-6 text-center">
            <p className="text-sm font-semibold text-slate-200">
              No matching call logs found
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredHistory.map((item) => {
              const theme = getRiskTheme(item.assessment.classification.level);
              return (
                <div
                  key={item.id}
                  className="bg-[#091122] border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2.5 transition flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-white">
                        {item.phoneNumber}
                      </span>
                      <span className="text-xs font-semibold text-slate-300">
                        {item.callerName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(item.timestamp).toLocaleString()}</span>
                    </div>

                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                    <div className={`font-mono text-sm font-extrabold ${theme.badgeText}`}>
                      {item.assessment.finalScore}/100
                    </div>

                    <RiskBadge level={item.assessment.classification.level} />

                    <button
                      type="button"
                      onClick={() => handleInspect(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(item.id)}
                      aria-label="Delete log"
                      className="p-2 rounded-xl bg-slate-800/70 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inspection Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-5xl bg-[#0A1222] border border-slate-700 rounded-2xl p-5 sm:p-6 my-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  Forensic Record Inspection
                  {isLoadingDetails && (
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                  )}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {selectedItem.phoneNumber}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedItem;
                    setSelectedItem(null);
                    onReanalyzeInTab(target);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white text-[#070D19] text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Open in Analyzer
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {detailError && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{detailError}</span>
              </div>
            )}

            <AnalysisResultPanel analysis={selectedItem} />
          </div>
        </div>
      )}
    </div>
  );
}
