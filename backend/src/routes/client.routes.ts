import { Router } from 'express';
import { getClients, createClient } from '../controllers/client.controller';
import { requireAuth, allowRoles } from '../middleware/auth.middleware';

const router = Router();

// PMs and Admins can create and view clients
router.get('/', requireAuth, allowRoles('ADMIN', 'PROJECT_MANAGER'), getClients);
router.post('/', requireAuth, allowRoles('ADMIN', 'PROJECT_MANAGER'), createClient);

export default router;
