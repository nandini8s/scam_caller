import { getDb } from '../database.js';
import { listCalls } from './callService.js';

export function getDashboardMetrics() {
  const db = getDb();

  const summary = db
    .prepare(`
      SELECT
        COUNT(*) AS totalCalls,
        SUM(CASE WHEN risk_level = 'LOW' THEN 1 ELSE 0 END) AS safeCalls,
        SUM(CASE WHEN risk_level = 'MEDIUM' THEN 1 ELSE 0 END) AS mediumRiskCalls,
        SUM(CASE WHEN risk_level = 'HIGH' THEN 1 ELSE 0 END) AS highRiskCalls,
        COALESCE(ROUND(AVG(final_score)), 0) AS averageRiskScore
      FROM calls
    `)
    .get();

  const flagged = db
    .prepare(
      'SELECT COUNT(*) AS count FROM caller_reputation WHERE trusted = 0 AND report_count > 0'
    )
    .get();

  const totalReports = db
    .prepare('SELECT COUNT(*) AS count FROM scam_reports')
    .get();

  const recentCalls = listCalls().slice(0, 5);

  return {
    totalCalls: summary.totalCalls || 0,
    safeCalls: summary.safeCalls || 0,
    mediumRiskCalls: summary.mediumRiskCalls || 0,
    highRiskCalls: summary.highRiskCalls || 0,
    averageRiskScore: summary.averageRiskScore || 0,
    flaggedNumbersCount: flagged.count || 0,
    totalReportsCount: totalReports.count || 0,
    recentCalls,
  };
}
