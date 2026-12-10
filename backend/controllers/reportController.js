import { listReports, submitScamReport } from '../services/reportService.js';

export function createReport(req, res, next) {
  try {
    const result = submitScamReport(req.body || {});
    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export function getReports(req, res, next) {
  try {
    const reports = listReports();
    res.json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
}
