import {
  DEMO_SCENARIOS,
  INITIAL_BEHAVIOR_DB,
  INITIAL_REPUTATION_DB,
} from '../data/seedData';
import { normalizePhoneKey, runFullAnalysis } from './forensicsEngine';

const STORAGE_KEYS = {
  REPUTATION_DB: 'scamshield_reputation_db_v1',
  BEHAVIOR_DB: 'scamshield_behavior_db_v1',
  CALL_HISTORY: 'scamshield_call_history_v1',
};

function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadReputationDB() {
  const existing = safeReadJSON(STORAGE_KEYS.REPUTATION_DB, null);
  if (existing && typeof existing === 'object' && Object.keys(existing).length > 0) {
    return existing;
  }
  safeWriteJSON(STORAGE_KEYS.REPUTATION_DB, INITIAL_REPUTATION_DB);
  return { ...INITIAL_REPUTATION_DB };
}

export function saveReputationDB(db) {
  safeWriteJSON(STORAGE_KEYS.REPUTATION_DB, db);
}

export function loadBehaviorDB() {
  const existing = safeReadJSON(STORAGE_KEYS.BEHAVIOR_DB, null);
  if (existing && typeof existing === 'object' && Object.keys(existing).length > 0) {
    return existing;
  }
  safeWriteJSON(STORAGE_KEYS.BEHAVIOR_DB, INITIAL_BEHAVIOR_DB);
  return { ...INITIAL_BEHAVIOR_DB };
}

export function buildSeededHistory(reputationDB, behaviorDB) {
  const baseTime = Date.now();
  // Create initial history by running actual detection functions on the 5 demo scenarios
  return DEMO_SCENARIOS.map((scenario, idx) => {
    const result = runFullAnalysis({
      phoneNumber: scenario.phoneNumber,
      transcript: scenario.transcript,
      reputationDB,
      behaviorDB,
      source: `Demo Scenario: ${scenario.title}`,
      callerNameOverride: scenario.callerName,
    });
    return {
      ...result,
      id: `SEED-${idx + 1}`,
      // Stagger timestamps realistically over the past few hours
      timestamp: new Date(baseTime - (DEMO_SCENARIOS.length - idx) * 42 * 60 * 1000).toISOString(),
    };
  }).reverse();
}

export function loadCallHistory(reputationDB, behaviorDB) {
  const existing = safeReadJSON(STORAGE_KEYS.CALL_HISTORY, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  const seeded = buildSeededHistory(reputationDB, behaviorDB);
  safeWriteJSON(STORAGE_KEYS.CALL_HISTORY, seeded);
  return seeded;
}

export function saveCallHistory(history) {
  safeWriteJSON(STORAGE_KEYS.CALL_HISTORY, history);
}

export function addOrUpdateCallerReport({
  reputationDB,
  phoneNumber,
  category,
  notes = '',
  callerAlias = '',
}) {
  const key = normalizePhoneKey(phoneNumber);
  const existing = reputationDB[key];
  const now = new Date().toISOString();

  const updatedRecord = existing
    ? {
        ...existing,
        phoneNumber: existing.phoneNumber || phoneNumber.trim(),
        callerName: callerAlias.trim() || existing.callerName || 'Reported Caller',
        reportCount: (existing.reportCount || 0) + 1,
        fraudCategory: category,
        trusted: false,
        reputation:
          (existing.reportCount || 0) + 1 >= 10
            ? 'Confirmed Fraudster'
            : 'Suspicious / Community Reported',
        lastReportedAt: now,
        notes: notes.trim() || existing.notes || '',
      }
    : {
        phoneNumber: phoneNumber.trim(),
        callerName: callerAlias.trim() || 'Community Reported Caller',
        reportCount: 1,
        fraudCategory: category,
        trusted: false,
        reputation: 'Suspicious / Community Reported',
        carrier: 'Unverified Carrier',
        region: 'User Reported',
        lastReportedAt: now,
        notes: notes.trim(),
      };

  const nextDB = {
    ...reputationDB,
    [key]: updatedRecord,
  };
  saveReputationDB(nextDB);
  return { nextDB, updatedRecord, normalizedKey: key };
}

export function resetAllDemoData() {
  safeWriteJSON(STORAGE_KEYS.REPUTATION_DB, INITIAL_REPUTATION_DB);
  safeWriteJSON(STORAGE_KEYS.BEHAVIOR_DB, INITIAL_BEHAVIOR_DB);
  const seeded = buildSeededHistory(INITIAL_REPUTATION_DB, INITIAL_BEHAVIOR_DB);
  safeWriteJSON(STORAGE_KEYS.CALL_HISTORY, seeded);
  return {
    reputationDB: { ...INITIAL_REPUTATION_DB },
    behaviorDB: { ...INITIAL_BEHAVIOR_DB },
    history: seeded,
  };
}
