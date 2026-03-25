import { Router } from 'express';
import { getDashboardStats, getUsers } from '../controllers/user.controller';
import { requireAuth, allowRoles } from '../middleware/auth.middleware';

const router = Router();

router.get('/dashboard', requireAuth, getDashboardStats);
router.get('/', requireAuth, allowRoles("Admin", "ProjectManager"), getUsers);

export default router;
