import { getDb, seedInitialData } from '../database.js';

function mapRowToAnalysis(row) {
  try {
    return JSON.parse(row.analysis_payload);
  } catch {
    return {
      id: row.id,
      timestamp: row.created_at,
      phoneNumber: row.phone_number,
      normalizedKey: row.normalized_key,
      callerName: row.caller_name,
      source: row.source,
      transcript: row.transcript,
      assessment: {
        finalScore: row.final_score,
        classification: {
          level: row.risk_level,
          label: row.risk_category,
          summary: '',
        },
        detectionReasons: JSON.parse(row.detection_reasons || '[]'),
      },
    };
  }
}

export function listCalls({ riskLevel = 'ALL', search = '' } = {}) {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM calls ORDER BY created_at DESC')
    .all();

  let calls = rows.map(mapRowToAnalysis);

  if (riskLevel && riskLevel !== 'ALL') {
    const target = riskLevel.toUpperCase();
    calls = calls.filter((c) => c.assessment?.classification?.level === target);
  }

  const q = (search || '').trim().toLowerCase();
  if (q) {
    calls = calls.filter((item) => {
      const haystack = [
        item.phoneNumber,
        item.callerName,
        item.source,
        ...(item.assessment?.detectionReasons || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  return calls;
}

export function getCallById(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM calls WHERE id = ?').get(id);
  if (!row) return null;
  return mapRowToAnalysis(row);
}

export function deleteCallById(id) {
  const db = getDb();
  const info = db.prepare('DELETE FROM calls WHERE id = ?').run(id);
  return info.changes > 0;
}

export function clearAllCalls() {
  const db = getDb();
  const info = db.prepare('DELETE FROM calls').run();
  return info.changes;
}

export function resetDemoDatabase() {
  const db = getDb();
  seedInitialData(db, { force: true });
  return listCalls();
}
