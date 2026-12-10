import {
  listAllReputations,
  lookupCallerReputation,
} from '../services/reputationService.js';

export function getAllReputations(req, res, next) {
  try {
    const records = listAllReputations();
    res.json({
      success: true,
      count: Object.keys(records).length,
      records,
    });
  } catch (error) {
    next(error);
  }
}

export function getReputationByNumber(req, res, next) {
  try {
    const rawNumber = decodeURIComponent(req.params.number || '');
    const result = lookupCallerReputation(rawNumber);
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
