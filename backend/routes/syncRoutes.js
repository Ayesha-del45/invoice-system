import express from 'express';
import SyncController from '../controllers/SyncController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/', SyncController.bulkSync);
router.get('/logs', authorizeRoles('admin'), SyncController.getSyncLogs);

export default router;
