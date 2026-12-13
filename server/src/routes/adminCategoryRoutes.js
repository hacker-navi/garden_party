import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { requireAdmin } from '../middleware/authAdmin.js';

const router = Router();

router.use(requireAdmin);
router.get('/', listAdminCategories);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

export default router;
