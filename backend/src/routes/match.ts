import { Router } from 'express';
import { MatchController } from '../controllers/MatchController';

const router = Router();
const matchController = new MatchController();

// Like a profile
router.post('/like', matchController.likeProfile.bind(matchController));

// Pass on a profile
router.post('/pass', matchController.passProfile.bind(matchController));

// Get matches
router.get('/', matchController.getMatches.bind(matchController));

// Get potential matches
router.get('/discover', matchController.getPotentialMatches.bind(matchController));

export default router;
