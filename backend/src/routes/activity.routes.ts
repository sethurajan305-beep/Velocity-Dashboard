import { Router } from 'express';
import { getActivityFeed, getNotifications, markNotificationRead } from '../controllers/activity.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/feed', requireAuth, getActivityFeed);
router.get('/notifications', requireAuth, getNotifications);
router.patch('/notifications/:id/read', requireAuth, markNotificationRead);

export default router;
