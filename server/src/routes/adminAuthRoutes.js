import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getAdminMe, loginAdmin, logoutAdmin } from '../controllers/adminAuthController.js';
import { requireAdmin } from '../middleware/authAdmin.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Too many login attempts. Please try again later.' },
});

router.post('/login', loginLimiter, loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/me', requireAdmin, getAdminMe);

export default router;
