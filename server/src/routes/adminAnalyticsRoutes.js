import { Router } from 'express';
import {
  getAdminAnalytics,
  updateAdminSettings,
} from '../controllers/analyticsController.js';
import { requireAdmin } from '../middleware/authAdmin.js';

const router = Router();

router.use(requireAdmin);
router.get('/', getAdminAnalytics);
router.patch('/settings', updateAdminSettings);

export default router;
