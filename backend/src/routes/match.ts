import { Router } from 'express';
import { DiscoveryController } from '../controllers/DiscoveryController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
const controller = new DiscoveryController();

router.get('/feed', requireAuth, controller.feed.bind(controller));
router.post('/like', requireAuth, controller.like.bind(controller));
router.get('/list', requireAuth, controller.matches.bind(controller));

export default router;
