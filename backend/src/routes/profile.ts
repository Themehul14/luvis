import { Router } from 'express';
import { ProfileController } from '../controllers/ProfileController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
const controller = new ProfileController();

router.post('/', requireAuth, controller.upsert.bind(controller));
router.get('/me', requireAuth, controller.me.bind(controller));

export default router;
