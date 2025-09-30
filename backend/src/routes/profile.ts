import { Router } from 'express';
import { ProfileController } from '../controllers/ProfileController';

const router = Router();
const profileController = new ProfileController();

// Get user profile
router.get('/', profileController.getProfile.bind(profileController));

// Update profile
router.put('/', profileController.updateProfile.bind(profileController));

// Upload profile picture
router.post('/picture', profileController.uploadProfilePicture.bind(profileController));

// Get other user's profile
router.get('/:profileId', profileController.getOtherProfile.bind(profileController));

// Verify profile
router.post('/:profileId/verify', profileController.verifyProfile.bind(profileController));

export default router;
