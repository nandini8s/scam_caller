import {
  analyzeCallerReputation,
  normalizePhoneKey,
  validatePhoneNumber,
} from '../../src/utils/forensicsEngine.js';
import { getDb, getReputationMapFromDb } from '../database.js';

export function listAllReputations() {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM caller_reputation ORDER BY report_count DESC, updated_at DESC')
    .all();

  const records = {};
  for (const row of rows) {
    records[row.normalized_key] = {
      id: row.id,
      normalizedKey: row.normalized_key,
      phoneNumber: row.phone_number,
      callerName: row.caller_name,
      reputation: row.reputation,
      reportCount: row.report_count,
      fraudCategory: row.fraud_category,
      carrier: row.carrier,
      region: row.region,
      trusted: Boolean(row.trusted),
      lastReportedAt: row.last_reported_at,
      notes: row.notes || '',
    };
  }
  return records;
}

export function lookupCallerReputation(rawNumber) {
  const validation = validatePhoneNumber(rawNumber);
  if (!validation.valid) {
    const err = new Error(validation.error);
    err.statusCode = 400;
    throw err;
  }

  const db = getDb();
  const repMap = getReputationMapFromDb(db);
  const key = normalizePhoneKey(rawNumber);
  const dbRecord = repMap[key] || null;
  const evaluation = analyzeCallerReputation(rawNumber, repMap);

  return {
    phoneNumber: rawNumber.trim(),
    normalizedKey: key,
    foundInDatabase: Boolean(dbRecord),
    record: dbRecord,
    evaluation,
  };
}
