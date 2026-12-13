import { Router } from 'express';
import {
  createNominee,
  deleteNominee,
  listAdminNominees,
  updateNominee,
} from '../controllers/nomineeController.js';
import { requireAdmin } from '../middleware/authAdmin.js';
import { uploadNomineePhoto } from '../config/upload.js';

const router = Router();

router.use(requireAdmin);
router.get('/', listAdminNominees);
router.post('/', uploadNomineePhoto.single('photo'), createNominee);
router.put('/:id', uploadNomineePhoto.single('photo'), updateNominee);
router.delete('/:id', deleteNominee);

export default router;
