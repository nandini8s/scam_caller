import React, { useState } from 'react';
import {
  Flag,
  CheckCircle2,
  AlertCircle,
  Database,
  SearchCode,
  ShieldAlert,
  Search,
  Loader2,
} from 'lucide-react';
import { SCAM_CATEGORIES } from '../data/seedData';
import { validatePhoneNumber } from '../utils/forensicsEngine';
import { lookupReputationApi } from '../utils/api';

export default function ReportCallerView({
  reputationDB,
  onSubmitReport,
  onAnalyzeNumber,
}) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [callerAlias, setCallerAlias] = useState('');
  const [category, setCategory] = useState(SCAM_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validatePhoneNumber(phoneNumber);
    if (!check.valid) {
      setError(check.error);
      setSuccessInfo(null);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await onSubmitReport({
        phoneNumber,
        category,
        notes,
        callerAlias,
      });

      setSuccessInfo({
        phoneNumber: result.updatedRecord.phoneNumber,
        reportCount: result.updatedRecord.reportCount,
        category: result.updatedRecord.fraudCategory,
        reputation: result.updatedRecord.reputation,
      });
      setPhoneNumber('');
      setCallerAlias('');
      setNotes('');
    } catch (err) {
      setError(err.message || 'Failed to submit fraud report to backend.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    const check = validatePhoneNumber(lookupInput);
    if (!check.valid) {
      setLookupError(check.error);
      setLookupResult(null);
      return;
    }

    setLookupError('');
    setIsLookingUp(true);
    try {
      const res = await lookupReputationApi(lookupInput);
      setLookupResult(res);
    } catch (err) {
      setLookupError(err.message || 'Failed to query reputation API.');
      setLookupResult(null);
    } finally {
      setIsLookingUp(false);
    }
  };

  const registryEntries = Object.entries(reputationDB).sort(
    (a, b) => (b[1].reportCount || 0) - (a[1].reportCount || 0)
  );

  return (
    <div className="space-y-4 animate-fade-slide">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Report Submission Form */}
        <div className="lg:col-span-5 bg-[#0E182D] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
              <Flag className="w-5 h-5 text-rose-400" />
              Report Caller
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="report-phone"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Phone Number <span className="text-rose-400">*</span>
              </label>
              <input
                id="report-phone"
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter phone number"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="report-alias"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Caller Identity (Optional)
              </label>
              <input
                id="report-alias"
                type="text"
                value={callerAlias}
                onChange={(e) => setCallerAlias(e.target.value)}
                placeholder="Name or alias"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="report-category"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Scam Category <span className="text-rose-400">*</span>
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm text-white outline-none transition"
              >
                {SCAM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-notes"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Incident Notes (Optional)
              </label>
              <textarea
                id="report-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Incident details"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition resize-none"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successInfo && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Report Submitted
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  <span className="font-mono font-semibold">{successInfo.phoneNumber}</span> now has{' '}
                  <strong>{successInfo.reportCount}</strong>{' '}
                  {successInfo.reportCount === 1 ? 'report' : 'reports'} under{' '}
                  <span className="text-cyan-300">{successInfo.category}</span> ({successInfo.reputation}).
                </p>
                <button
                  type="button"
                  onClick={() => onAnalyzeNumber(successInfo.phoneNumber)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <SearchCode className="w-3.5 h-3.5" />
                  Analyze Number
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition cursor-pointer shadow-lg shadow-rose-900/30 disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Flag className="w-4 h-4" />
              )}
              {isSubmitting ? 'Saving Report...' : 'Submit Fraud Report'}
            </button>
          </form>
        </div>

        {/* Right: Reputation Lookup + SQLite Registry */}
        <div className="lg:col-span-7 bg-[#0E182D] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Database className="w-4.5 h-4.5 text-indigo-400" />
                Caller Reputation Registry
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
              {registryEntries.length} Records
            </span>
          </div>

          {/* Direct Reputation Lookup Form */}
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Phone number"
                className="w-full rounded-xl bg-[#091122] border border-slate-700 focus:border-indigo-400 pl-10 pr-4 py-2 text-xs font-mono text-white placeholder:text-slate-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isLookingUp}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isLookingUp ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Lookup
            </button>
          </form>

          {lookupError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200">
              {lookupError}
            </div>
          )}

          {lookupResult && (
            <div className="rounded-xl bg-[#091122] border border-indigo-500/40 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-sm font-bold text-white">
                  {lookupResult.phoneNumber}
                </div>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  Score: {lookupResult.evaluation.score}/100
                </span>
              </div>
              <div className="text-xs text-slate-300">
                Status:{' '}
                <strong className="text-white">
                  {lookupResult.evaluation.reputationLabel}
                </strong>{' '}
                · Category:{' '}
                <span className="text-cyan-300">{lookupResult.evaluation.fraudCategory}</span> ·
                Reports: <strong>{lookupResult.evaluation.reportCount}</strong>
              </div>
            </div>
          )}

          <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
            {registryEntries.map(([key, rec]) => {
              const isTrusted = rec.trusted && rec.reportCount === 0;
              const isHighReports = rec.reportCount >= 10;
              return (
                <div
                  key={key}
                  className="bg-[#091122] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white">
                        {rec.phoneNumber}
                      </span>
                      <span className="text-xs text-slate-300 font-medium">
                        {rec.callerName}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isTrusted
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : isHighReports
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                        }`}
                      >
                        {rec.reputation}
                      </span>
                      <span className="text-slate-400">{rec.fraudCategory}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        Reports
                      </div>
                      <div className="font-mono text-sm font-bold text-white flex items-center gap-1 justify-end">
                        {!isTrusted && <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
                        {rec.reportCount}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAnalyzeNumber(rec.phoneNumber)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 border border-slate-700 transition cursor-pointer"
                    >
                      Analyze
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
