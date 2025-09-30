import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AuthController } from '../controllers/AuthController';

const router = Router();
const authController = new AuthController();

// Validation middleware
const validateRequest = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        details: errors.array(),
      },
    });
  }
  next();
};

// Google OAuth routes
router.post(
  '/google/verify',
  [
    body('idToken').notEmpty().withMessage('ID token is required'),
    body('provider').equals('google').withMessage('Provider must be google'),
  ],
  validateRequest,
  authController.verifyGoogleToken.bind(authController)
);

// Email authentication routes
router.post(
  '/email/register',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  authController.registerWithEmail.bind(authController)
);

router.post(
  '/email/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.loginWithEmail.bind(authController)
);

// Profile creation route
router.post(
  '/profile/create',
  [
    body('username').isLength({ min: 3, max: 20 }).withMessage('Username must be 3-20 characters'),
    body('displayName').isLength({ min: 1, max: 50 }).withMessage('Display name is required'),
    body('age').isInt({ min: 18, max: 100 }).withMessage('Age must be between 18 and 100'),
    body('gender').isIn(['Male', 'Female', 'Non-binary', 'Prefer not to say']).withMessage('Invalid gender'),
    body('bio').isLength({ min: 10, max: 500 }).withMessage('Bio must be 10-500 characters'),
    body('location').optional().isLength({ max: 100 }).withMessage('Location too long'),
  ],
  validateRequest,
  authController.createProfile.bind(authController)
);

// Token refresh route
router.post('/refresh', authController.refreshToken.bind(authController));

// Logout route
router.post('/logout', authController.logout.bind(authController));

export default router;
