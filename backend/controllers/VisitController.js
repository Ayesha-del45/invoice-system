import VisitService from '../services/VisitService.js';
import { validateCreateVisit, validateUpdateVisit } from '../validators/visitValidator.js';

class VisitController {
  // Get all visits with active search / date / agent filters
  async getVisits(req, res, next) {
    try {
      const { agentId, status, dateStart, dateEnd, search, page = 1, limit = 50 } = req.query;
      
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      const filters = {
        agentId: req.user.role === 'field_agent' ? req.user._id : agentId, // agents can only view their own
        status,
        dateStart,
        dateEnd,
        search,
        skip,
        limit: parseInt(limit)
      };

      const result = await VisitService.getVisits(filters);
      res.status(200).json({
        success: true,
        page: parseInt(page),
        limit: parseInt(limit),
        ...result
      });
    } catch (error) {
      next(error);
    }
  }

  // Get single visit by ID
  async getVisitById(req, res, next) {
    try {
      const visit = await VisitService.getVisitById(req.params.id);
      
      // Agent-level authorization check
      if (req.user.role === 'field_agent' && visit.createdBy._id.toString() !== req.user._id.toString()) {
        res.status(403);
        return next(new Error('Access forbidden: You did not create this visit'));
      }

      res.status(200).json({ success: true, data: visit });
    } catch (error) {
      next(error);
    }
  }

  // Create a new visit (Online/Direct)
  async createVisit(req, res, next) {
    try {
      const validation = validateCreateVisit(req.body);
      if (!validation.success) {
        res.status(400);
        return next(new Error(validation.error.errors.map(e => e.message).join(', ')));
      }

      const visit = await VisitService.createVisit(req.body, req.user._id);
      res.status(201).json({ success: true, data: visit });
    } catch (error) {
      next(error);
    }
  }

  // Update an existing visit (Online/Direct)
  async updateVisit(req, res, next) {
    try {
      const validation = validateUpdateVisit(req.body);
      if (!validation.success) {
        res.status(400);
        return next(new Error(validation.error.errors.map(e => e.message).join(', ')));
      }

      const visitId = req.params.id;
      const visit = await VisitService.getVisitById(visitId);

      // Authorization guard for field agents
      if (req.user.role === 'field_agent' && visit.createdBy._id.toString() !== req.user._id.toString()) {
        res.status(403);
        return next(new Error('Access forbidden: You cannot modify this visit'));
      }

      const updatedVisit = await VisitService.updateVisit(visitId, req.body, req.user._id);
      res.status(200).json({ success: true, data: updatedVisit });
    } catch (error) {
      next(error);
    }
  }

  // Get aggregate dashboard statistics
  async getAnalytics(req, res, next) {
    try {
      const stats = await VisitService.getDashboardAnalytics();
      res.status(200).json(stats);
    } catch (error) {
      next(error);
    }
  }
}

export default new VisitController();
