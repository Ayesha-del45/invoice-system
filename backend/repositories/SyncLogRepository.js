import SyncLog from '../models/SyncLog.js';

class SyncLogRepository {
  async create(logData) {
    const log = new SyncLog(logData);
    return await log.save();
  }

  async findRecent(limit = 100) {
    return await SyncLog.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('syncedBy', 'name email');
  }

  async getAggregatedStats() {
    const stats = await SyncLog.aggregate([
      {
        $group: {
          _id: null,
          totalRuns: { $sum: 1 },
          failedRuns: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
          partialFailedRuns: { $sum: { $cond: [{ $eq: ['$status', 'partial_failure'] }, 1, 0] } },
          successRuns: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } }
        }
      }
    ]);

    return stats[0] || {
      totalRuns: 0,
      failedRuns: 0,
      partialFailedRuns: 0,
      successRuns: 0
    };
  }
}

export default new SyncLogRepository();
