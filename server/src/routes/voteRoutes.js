import { Router } from 'express';
import { castVote } from '../controllers/voteController.js';
import { requireVoter } from '../middleware/authVoter.js';

const router = Router();

router.post('/', requireVoter, castVote);

export default router;
