import { Router } from 'express';
import {
  enterVoterPortal,
  getPublicCategories,
  getPublicCategoryDetails,
  getPublicResults,
  getVoterMe,
  logoutVoter,
} from '../controllers/voterController.js';
import { optionalVoter } from '../middleware/authVoter.js';

const router = Router();

router.post('/enter', enterVoterPortal);
router.post('/logout', logoutVoter);
router.get('/me', optionalVoter, getVoterMe);
router.get('/categories', optionalVoter, getPublicCategories);
router.get('/categories/:id', optionalVoter, getPublicCategoryDetails);
router.get('/results', getPublicResults);

export default router;
