import { getDashboardMetrics } from '../services/dashboardService.js';

export function getDashboard(req, res, next) {
  try {
    const dashboard = getDashboardMetrics();
    res.json({
      success: true,
      dashboard,
    });
  } catch (error) {
    next(error);
  }
}
