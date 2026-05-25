import SyncEngine from '../sync-engine/syncEngine.js';
import SyncLogRepository from '../repositories/SyncLogRepository.js';

class SyncController {
  // Bulk Sync endpoint - POST /api/sync
  async bulkSync(req, res, next) {
    try {
      const actions = req.body;
      
      if (!Array.isArray(actions)) {
        res.status(400);
        return next(new Error('Sync request payload must be an array of queued actions'));
      }

      // Collect client metadata for telemetry logging
      const deviceInfo = {
        userAgent: req.headers['user-agent'] || 'unknown',
        osName: req.headers['sec-ch-ua-platform'] || 'unknown',
        deviceId: req.headers['x-device-id'] || 'unknown',
      };

      const syncResult = await SyncEngine.processSyncQueue(actions, req.user._id, deviceInfo);
      
      // We always return 200 even for partial failures as specified.
      // The body details successes, failures, and retry flags.
      res.status(200).json(syncResult);
    } catch (error) {
      next(error);
    }
  }

  // Get Sync Telemetry Logs (Admin only)
  async getSyncLogs(req, res, next) {
    try {
      const logs = await SyncLogRepository.findRecent(100);
      const aggregates = await SyncLogRepository.getAggregatedStats();
      
      res.status(200).json({
        success: true,
        aggregates,
        data: logs
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new SyncController();
