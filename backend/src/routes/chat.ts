import { Router } from 'express';
import { ChatController } from '../controllers/ChatController';

const router = Router();
const chatController = new ChatController();

// Get chat history
router.get('/:matchId/messages', chatController.getMessages.bind(chatController));

// Send message
router.post('/:matchId/messages', chatController.sendMessage.bind(chatController));

// Mark messages as read
router.put('/:matchId/read', chatController.markAsRead.bind(chatController));

// Get chat list
router.get('/', chatController.getChatList.bind(chatController));

export default router;
