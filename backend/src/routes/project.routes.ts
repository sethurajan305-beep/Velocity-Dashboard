import { Router } from 'express';
import { createProject, getProjects, getProjectById } from '../controllers/project.controller';
import { requireAuth, allowRoles } from '../middleware/auth.middleware';

const router = Router();

// Only ADMIN and PM can create projects
router.post('/', requireAuth, allowRoles("Admin", "ProjectManager"), createProject);

// Everyone can view projects (with implicit role-based filtering in controller)
router.get('/', requireAuth, allowRoles("Admin", "ProjectManager", "Developer"), getProjects);

// View specific project
router.get('/:id', requireAuth, allowRoles("Admin", "ProjectManager", "Developer"), getProjectById);

export default router;
