import { Router } from 'express';
import { AdminController } from '../controllers/AdminController';

const router = Router();
const adminController = new AdminController();

// Get platform stats
router.get('/stats', adminController.getStats.bind(adminController));

// Get all users
router.get('/users', adminController.getUsers.bind(adminController));

// Ban/unban user
router.put('/users/:userId/status', adminController.updateUserStatus.bind(adminController));

// Get reported content
router.get('/reports', adminController.getReports.bind(adminController));

// Handle report
router.put('/reports/:reportId', adminController.handleReport.bind(adminController));

export default router;
