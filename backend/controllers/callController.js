import {
  clearAllCalls,
  deleteCallById,
  getCallById,
  listCalls,
  resetDemoDatabase,
} from '../services/callService.js';

export function getCalls(req, res, next) {
  try {
    const { riskLevel = 'ALL', search = '' } = req.query;
    const calls = listCalls({ riskLevel, search });
    res.json({
      success: true,
      count: calls.length,
      calls,
    });
  } catch (error) {
    next(error);
  }
}

export function getCallDetails(req, res, next) {
  try {
    const { id } = req.params;
    const call = getCallById(id);
    if (!call) {
      return res.status(404).json({
        success: false,
        error: `Call record with ID "${id}" was not found.`,
      });
    }
    return res.json({
      success: true,
      call,
    });
  } catch (error) {
    return next(error);
  }
}

export function removeCall(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = deleteCallById(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: `Call record with ID "${id}" was not found.`,
      });
    }
    return res.json({
      success: true,
      deletedId: id,
    });
  } catch (error) {
    return next(error);
  }
}

export function clearCalls(req, res, next) {
  try {
    const deletedCount = clearAllCalls();
    res.json({
      success: true,
      deletedCount,
    });
  } catch (error) {
    next(error);
  }
}

export function resetDemoData(req, res, next) {
  try {
    const calls = resetDemoDatabase();
    res.json({
      success: true,
      message: 'SQLite demo scenarios and reputation records restored.',
      calls,
    });
  } catch (error) {
    next(error);
  }
}
