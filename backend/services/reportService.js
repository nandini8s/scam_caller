import { SCAM_CATEGORIES } from '../../src/data/seedData.js';
import {
  normalizePhoneKey,
  validatePhoneNumber,
} from '../../src/utils/forensicsEngine.js';
import { getDb } from '../database.js';

export function submitScamReport({
  phoneNumber,
  category,
  scamCategory,
  notes = '',
  description = '',
  callerAlias = '',
}) {
  const validation = validatePhoneNumber(phoneNumber);
  if (!validation.valid) {
    const err = new Error(validation.error);
    err.statusCode = 400;
    throw err;
  }

  const chosenCategory = (scamCategory || category || '').trim();
  if (!chosenCategory) {
    const err = new Error('Please select a scam category.');
    err.statusCode = 400;
    throw err;
  }

  if (!SCAM_CATEGORIES.includes(chosenCategory)) {
    const err = new Error(
      `Invalid scam category. Allowed categories: ${SCAM_CATEGORIES.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  const db = getDb();
  const normalizedKey = normalizePhoneKey(phoneNumber);
  const cleanPhone = phoneNumber.trim();
  const cleanAlias = (callerAlias || '').trim();
  const cleanDesc = (description || notes || '').trim();
  const now = new Date().toISOString();
  const reportId = `RPT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT INTO scam_reports (
        id, normalized_key, phone_number, caller_alias, scam_category, description, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      reportId,
      normalizedKey,
      cleanPhone,
      cleanAlias,
      chosenCategory,
      cleanDesc,
      now
    );

    const existing = db
      .prepare('SELECT * FROM caller_reputation WHERE normalized_key = ?')
      .get(normalizedKey);

    let updatedRow;
    if (existing) {
      const nextCount = (existing.report_count || 0) + 1;
      const nextRep =
        nextCount >= 10
          ? 'Confirmed Fraudster'
          : 'Suspicious / Community Reported';
      const nextName = cleanAlias || existing.caller_name || 'Reported Caller';
      const nextNotes = cleanDesc || existing.notes || '';

      db.prepare(`
        UPDATE caller_reputation
        SET caller_name = ?,
            reputation = ?,
            report_count = ?,
            fraud_category = ?,
            trusted = 0,
            last_reported_at = ?,
            notes = ?,
            updated_at = ?
        WHERE normalized_key = ?
      `).run(
        nextName,
        nextRep,
        nextCount,
        chosenCategory,
        now,
        nextNotes,
        now,
        normalizedKey
      );

      updatedRow = db
        .prepare('SELECT * FROM caller_reputation WHERE normalized_key = ?')
        .get(normalizedKey);
    } else {
      const repId = `REP-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      db.prepare(`
        INSERT INTO caller_reputation (
          id, normalized_key, phone_number, caller_name, reputation,
          report_count, fraud_category, carrier, region, trusted,
          last_reported_at, notes, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        repId,
        normalizedKey,
        cleanPhone,
        cleanAlias || 'Community Reported Caller',
        'Suspicious / Community Reported',
        1,
        chosenCategory,
        'Unverified Carrier',
        'User Reported',
        0,
        now,
        cleanDesc,
        now
      );

      updatedRow = db
        .prepare('SELECT * FROM caller_reputation WHERE normalized_key = ?')
        .get(normalizedKey);
    }

    db.exec('COMMIT');

    return {
      report: {
        id: reportId,
        normalizedKey,
        phoneNumber: cleanPhone,
        callerAlias: cleanAlias,
        scamCategory: chosenCategory,
        description: cleanDesc,
        createdAt: now,
      },
      updatedRecord: {
        id: updatedRow.id,
        normalizedKey: updatedRow.normalized_key,
        phoneNumber: updatedRow.phone_number,
        callerName: updatedRow.caller_name,
        reputation: updatedRow.reputation,
        reportCount: updatedRow.report_count,
        fraudCategory: updatedRow.fraud_category,
        carrier: updatedRow.carrier,
        region: updatedRow.region,
        trusted: Boolean(updatedRow.trusted),
        lastReportedAt: updatedRow.last_reported_at,
        notes: updatedRow.notes || '',
      },
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function listReports() {
  const db = getDb();
  return db
    .prepare('SELECT * FROM scam_reports ORDER BY created_at DESC')
    .all();
}
