import express from 'express';
import {
  createDemoRequest,
  getDemoRequests,
  updateDemoRequest,
  deleteDemoRequest,
} from '../controllers/demoRequestController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public submission
router.post('/', createDemoRequest);

// Super Admin management routes
router.get('/', protect, authorize('Super Admin', 'SuperAdmin', 'superadmin', 'super_admin'), getDemoRequests);
router.patch('/:id', protect, authorize('Super Admin', 'SuperAdmin', 'superadmin', 'super_admin'), updateDemoRequest);
router.delete('/:id', protect, authorize('Super Admin', 'SuperAdmin', 'superadmin', 'super_admin'), deleteDemoRequest);

export default router;
