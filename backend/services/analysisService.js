import { INITIAL_BEHAVIOR_DB } from '../../src/data/seedData.js';
import {
  runFullAnalysis,
  validatePhoneNumber,
} from '../../src/utils/forensicsEngine.js';
import {
  getDb,
  getReputationMapFromDb,
  insertCallRecord,
} from '../database.js';

export function executeCallerAnalysis({
  phoneNumber,
  transcript = '',
  behaviorData = null,
  overrideMetrics = null,
  disabledSignals = {},
  callerNameOverride = null,
  source = 'API Forensic Analysis',
  persist = true,
}) {
  const validation = validatePhoneNumber(phoneNumber);
  if (!validation.valid) {
    const err = new Error(validation.error);
    err.statusCode = 400;
    throw err;
  }

  const trimmedTranscript = typeof transcript === 'string' ? transcript.trim() : '';
  const effectiveDisabled = {
    behavior: Boolean(disabledSignals?.behavior),
    reputation: Boolean(disabledSignals?.reputation),
    speech: Boolean(disabledSignals?.speech),
  };

  if (
    effectiveDisabled.behavior &&
    effectiveDisabled.reputation &&
    (effectiveDisabled.speech || !trimmedTranscript)
  ) {
    const err = new Error(
      'At least one detection signal (Behavior, Reputation, or Speech transcript) must be active.'
    );
    err.statusCode = 400;
    throw err;
  }

  const db = getDb();
  const reputationDB = getReputationMapFromDb(db);
  const metricsOverride = overrideMetrics || behaviorData || null;

  const analysis = runFullAnalysis({
    phoneNumber,
    transcript: trimmedTranscript,
    reputationDB,
    behaviorDB: INITIAL_BEHAVIOR_DB,
    overrideMetrics: metricsOverride,
    disabledSignals: effectiveDisabled,
    source,
    callerNameOverride,
  });

  if (persist) {
    insertCallRecord(db, analysis);
  }

  return analysis;
}
