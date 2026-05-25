import Visit from '../models/Visit.js';

class VisitRepository {
  async findById(id) {
    return await Visit.findById(id).populate('createdBy', 'name email').populate('lastUpdatedBy', 'name email');
  }

  async create(visitData) {
    const visit = new Visit(visitData);
    return await visit.save();
  }

  async update(id, updateData) {
    // Return modified doc, running schema validations and populating relations
    return await Visit.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
      .populate('createdBy', 'name email')
      .populate('lastUpdatedBy', 'name email');
  }

  async findWithFilters({ agentId, status, dateStart, dateEnd, search, skip = 0, limit = 50 }) {
    const query = {};

    // Filter by field agent
    if (agentId) {
      query.createdBy = agentId;
    }

    // Filter by visitStatus
    if (status) {
      query.visitStatus = status;
    }

    // Filter by date range (created date)
    if (dateStart || dateEnd) {
      query.createdAt = {};
      if (dateStart) {
        query.createdAt.$gte = new Date(dateStart);
      }
      if (dateEnd) {
        query.createdAt.$lte = new Date(dateEnd);
      }
    }

    // Free text search on customer name or purpose
    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { purpose: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Visit.countDocuments(query);
    const data = await Visit.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email')
      .populate('lastUpdatedBy', 'name email');

    return { total, data };
  }

  async getAggregatedStats() {
    const stats = await Visit.aggregate([
      {
        $group: {
          _id: null,
          totalVisits: { $sum: 1 },
          pendingVisits: { $sum: { $cond: [{ $eq: ['$visitStatus', 'pending'] }, 1, 0] } },
          completedVisits: { $sum: { $cond: [{ $eq: ['$visitStatus', 'completed'] }, 1, 0] } },
          cancelledVisits: { $sum: { $cond: [{ $eq: ['$visitStatus', 'cancelled'] }, 1, 0] } }
        }
      }
    ]);

    return stats[0] || {
      totalVisits: 0,
      pendingVisits: 0,
      completedVisits: 0,
      cancelledVisits: 0
    };
  }
}

export default new VisitRepository();
