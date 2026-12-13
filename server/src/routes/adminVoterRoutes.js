import { Router } from 'express';
import multer from 'multer';
import {
  bulkUploadVoters,
  createAdminVoters,
  deleteAdminVoter,
  listAdminVoters,
  updateAdminVoter,
} from '../controllers/adminVoterController.js';
import { requireAdmin } from '../middleware/authAdmin.js';

const router = Router();

const uploadVoterSheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/csv',
      'text/plain',
    ];
    const nameLower = (file.originalname || '').toLowerCase();
    if (
      allowed.includes(file.mimetype) ||
      nameLower.endsWith('.csv') ||
      nameLower.endsWith('.xlsx') ||
      nameLower.endsWith('.xls')
    ) {
      return cb(null, true);
    }
    const err = new Error('Only CSV or Excel (.xlsx, .xls) files are allowed');
    err.statusCode = 400;
    return cb(err);
  },
});

router.use(requireAdmin);
router.get('/', listAdminVoters);
router.post('/', createAdminVoters);
router.post('/bulk', uploadVoterSheet.single('file'), bulkUploadVoters);
router.put('/:id', updateAdminVoter);
router.delete('/:id', deleteAdminVoter);

export default router;
