import VisitRepository from '../repositories/VisitRepository.js';

class VisitService {
  async getVisitById(id) {
    const visit = await VisitRepository.findById(id);
    if (!visit) {
      throw new Error('Visit not found');
    }
    return visit;
  }

  async createVisit(visitData, userId) {
    const payload = {
      ...visitData,
      createdBy: userId,
      lastUpdatedBy: userId,
      version: 1, // initialize version
    };
    return await VisitRepository.create(payload);
  }

  async updateVisit(id, updateData, userId) {
    const visit = await VisitRepository.findById(id);
    if (!visit) {
      throw new Error('Visit not found');
    }

    // Increment document version on save
    const payload = {
      ...updateData,
      lastUpdatedBy: userId,
      version: (visit.version || 1) + 1,
    };

    return await VisitRepository.update(id, payload);
  }

  async getVisits(filters) {
    return await VisitRepository.findWithFilters(filters);
  }

  async getDashboardAnalytics() {
    const visitStats = await VisitRepository.getAggregatedStats();
    return {
      metrics: {
        totalVisits: visitStats.totalVisits,
        pendingVisits: visitStats.pendingVisits,
        completedVisits: visitStats.completedVisits,
        cancelledVisits: visitStats.cancelledVisits,
      },
    };
  }
}

export default new VisitService();
