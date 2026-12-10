import { executeCallerAnalysis } from '../services/analysisService.js';

export function analyzeCall(req, res, next) {
  try {
    const {
      phoneNumber,
      transcript = '',
      behaviorData = null,
      overrideMetrics = null,
      disabledSignals = {},
      callerNameOverride = null,
      source = 'Manual Forensic Scan',
      persist = true,
    } = req.body || {};

    const analysis = executeCallerAnalysis({
      phoneNumber,
      transcript,
      behaviorData,
      overrideMetrics,
      disabledSignals,
      callerNameOverride,
      source,
      persist,
    });

    res.status(persist ? 201 : 200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    next(error);
  }
}
