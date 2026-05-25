import express from 'express';
import VisitController from '../controllers/VisitController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// All visit routes are protected by JWT authentication
router.use(protect);

router.get('/', VisitController.getVisits);
router.get('/analytics', authorizeRoles('admin'), VisitController.getAnalytics);
router.get('/:id', VisitController.getVisitById);
router.post('/', VisitController.createVisit);
router.put('/:id', VisitController.updateVisit);

export default router;
