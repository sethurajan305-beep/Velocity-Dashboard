import { Router } from 'express';
import { createTask, updateTaskStatus, getTasks } from '../controllers/task.controller';
import { requireAuth, allowRoles } from '../middleware/auth.middleware';

const router = Router();

// Only ADMIN and PM can assign/create tasks
router.post('/', requireAuth, allowRoles("Admin", "ProjectManager"), createTask);

// Developer only their tasks | PM only their projects | Admin full access
router.get('/', requireAuth, getTasks);

// Everyone can update task status (developers update their own)
router.patch('/:id/status', requireAuth, allowRoles("Admin", "ProjectManager", "Developer"), updateTaskStatus);

export default router;
