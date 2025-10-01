import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

const router = Router();
const controller = new AuthController();

router.post('/google/verify', controller.verifyGoogleToken.bind(controller));
router.post('/zklogin/complete', controller.completeZkLogin.bind(controller));

export default router;
