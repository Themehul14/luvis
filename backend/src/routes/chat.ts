import { Router } from 'express';
import { ChatController } from '../controllers/ChatController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
const controller = new ChatController();

router.get('/threads', requireAuth, controller.threads.bind(controller));
router.get('/history', requireAuth, controller.history.bind(controller));
router.post('/send', requireAuth, controller.send.bind(controller));

export default router;
