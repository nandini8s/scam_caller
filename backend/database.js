import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  DEMO_SCENARIOS,
  INITIAL_BEHAVIOR_DB,
  INITIAL_REPUTATION_DB,
} from '../src/data/seedData.js';
import { normalizePhoneKey, runFullAnalysis } from '../src/utils/forensicsEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, 'database');
export const DB_PATH = path.join(DB_DIR, 'scamshield.db');

let dbInstance = null;

export function getDb() {
  if (!dbInstance) {
    initDatabase();
  }
  return dbInstance;
}

export function initDatabase() {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS calls (
      id TEXT PRIMARY KEY,
      phone_number TEXT NOT NULL,
      normalized_key TEXT NOT NULL,
      caller_name TEXT NOT NULL,
      source TEXT NOT NULL,
      transcript TEXT DEFAULT '',
      behavior_score INTEGER,
      reputation_score INTEGER,
      speech_score INTEGER,
      final_score INTEGER NOT NULL,
      risk_level TEXT NOT NULL,
      risk_category TEXT NOT NULL,
      detection_reasons TEXT NOT NULL,
      analysis_payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS caller_reputation (
      id TEXT PRIMARY KEY,
      normalized_key TEXT UNIQUE NOT NULL,
      phone_number TEXT NOT NULL,
      caller_name TEXT NOT NULL,
      reputation TEXT NOT NULL,
      report_count INTEGER NOT NULL DEFAULT 0,
      fraud_category TEXT NOT NULL,
      carrier TEXT DEFAULT 'Unverified Carrier',
      region TEXT DEFAULT 'Unknown',
      trusted INTEGER NOT NULL DEFAULT 0,
      last_reported_at TEXT,
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scam_reports (
      id TEXT PRIMARY KEY,
      normalized_key TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      caller_alias TEXT DEFAULT '',
      scam_category TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_calls_created_at ON calls(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_calls_risk_level ON calls(risk_level);
    CREATE INDEX IF NOT EXISTS idx_reputation_key ON caller_reputation(normalized_key);
    CREATE INDEX IF NOT EXISTS idx_reports_key ON scam_reports(normalized_key);
  `);

  dbInstance = db;
  seedInitialData(db);
  return dbInstance;
}

export function getReputationMapFromDb(db = getDb()) {
  const rows = db.prepare('SELECT * FROM caller_reputation').all();
  const map = {};
  for (const row of rows) {
    map[row.normalized_key] = {
      id: row.id,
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
  return map;
}

export function insertCallRecord(db, analysis) {
  const stmt = db.prepare(`
    INSERT INTO calls (
      id, phone_number, normalized_key, caller_name, source, transcript,
      behavior_score, reputation_score, speech_score,
      final_score, risk_level, risk_category,
      detection_reasons, analysis_payload, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    analysis.id,
    analysis.phoneNumber,
    analysis.normalizedKey || normalizePhoneKey(analysis.phoneNumber),
    analysis.callerName,
    analysis.source,
    analysis.transcript || '',
    analysis.behaviorResult?.available ? analysis.behaviorResult.score : null,
    analysis.reputationResult?.available ? analysis.reputationResult.score : null,
    analysis.speechResult?.available ? analysis.speechResult.score : null,
    analysis.assessment.finalScore,
    analysis.assessment.classification.level,
    analysis.assessment.classification.label,
    JSON.stringify(analysis.assessment.detectionReasons || []),
    JSON.stringify(analysis),
    analysis.timestamp
  );
}

export function seedInitialData(db = getDb(), { force = false } = {}) {
  const repCountRow = db.prepare('SELECT COUNT(*) AS count FROM caller_reputation').get();
  const callsCountRow = db.prepare('SELECT COUNT(*) AS count FROM calls').get();

  if (force) {
    db.exec('DELETE FROM calls; DELETE FROM caller_reputation; DELETE FROM scam_reports;');
  }

  if (force || repCountRow.count === 0) {
    const insertRep = db.prepare(`
      INSERT INTO caller_reputation (
        id, normalized_key, phone_number, caller_name, reputation,
        report_count, fraud_category, carrier, region, trusted,
        last_reported_at, notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertSeedReport = db.prepare(`
      INSERT INTO scam_reports (
        id, normalized_key, phone_number, caller_alias, scam_category, description, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();
    let idx = 1;
    for (const [key, rec] of Object.entries(INITIAL_REPUTATION_DB)) {
      insertRep.run(
        `REP-SEED-${idx}`,
        key,
        rec.phoneNumber,
        rec.callerName,
        rec.reputation,
        rec.reportCount,
        rec.fraudCategory,
        rec.carrier || 'Unverified Carrier',
        rec.region || 'Unknown',
        rec.trusted ? 1 : 0,
        rec.lastReportedAt,
        '',
        now
      );

      if (!rec.trusted && rec.reportCount > 0) {
        insertSeedReport.run(
          `RPT-SEED-${idx}`,
          key,
          rec.phoneNumber,
          rec.callerName,
          rec.fraudCategory,
          `Seeded community intelligence summary (${rec.reportCount} aggregated reports).`,
          rec.lastReportedAt || now
        );
      }
      idx += 1;
    }
  }

  if (force || callsCountRow.count === 0) {
    const repMap = getReputationMapFromDb(db);
    const baseTime = Date.now();

    DEMO_SCENARIOS.forEach((scenario, idx) => {
      const analysis = runFullAnalysis({
        phoneNumber: scenario.phoneNumber,
        transcript: scenario.transcript,
        reputationDB: repMap,
        behaviorDB: INITIAL_BEHAVIOR_DB,
        source: `Demo Scenario: ${scenario.title}`,
        callerNameOverride: scenario.callerName,
      });

      const staggered = {
        ...analysis,
        id: `SEED-${idx + 1}`,
        timestamp: new Date(
          baseTime - (DEMO_SCENARIOS.length - idx) * 42 * 60 * 1000
        ).toISOString(),
      };
      insertCallRecord(db, staggered);
    });
  }
}
