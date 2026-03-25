import { Response } from 'express';
import { prisma } from '../server';
import { AuthRequest } from '../middleware/auth.middleware';
import { getIO } from '../socket';

export const createTask = async (req: AuthRequest, res: Response) => {
    try {
        const { title, description, projectId, assignedToId, status, priority, dueDate } = req.body;
        
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) {
            return res.status(404).json({ success: false, error: 'Project not found' });
        }

        // Authorization: Admin -> full access; PM -> only their own projects
        if (req.user!.role === 'PROJECT_MANAGER' && project.createdById !== req.user!.id) {
            return res.status(403).json({ success: false, error: 'Forbidden: You can only assign tasks to your own projects' });
        }

        const task = await prisma.task.create({
            data: { title, description, projectId, assignedToId, status, priority, dueDate }
        });

        // Emit notification if assigned
        if (assignedToId) {
            await prisma.notification.create({
                data: { userId: assignedToId, message: `You have been assigned to task: ${title}` }
            });
            getIO().to(`user_${assignedToId}`).emit('new_notification', { message: `You have been assigned to task: ${title}` });
        }

        res.status(201).json({ success: true, data: task });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create task' });
    }
};

export const updateTaskStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const task = await prisma.task.findUnique({ where: { id }, include: { project: true } });
        if (!task) return res.status(404).json({ success: false, error: 'Task not found' });

        // Authorization checks
        // Admin -> full access
        // PM -> only their own projects
        // Developer -> only assigned tasks
        if (req.user!.role === 'DEVELOPER' && task.assignedToId !== req.user!.id) {
            return res.status(403).json({ success: false, error: 'Forbidden: Can only update assigned tasks' });
        }
        if (req.user!.role === 'PROJECT_MANAGER' && task.project.createdById !== req.user!.id) {
            return res.status(403).json({ success: false, error: 'Forbidden: Can only update tasks in your projects' });
        }

        const oldStatus = task.status;
        const updatedTask = await prisma.task.update({
            where: { id },
            data: { status }
        });

        // Activity Log for Real-time feed
        const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
        const actionStr = `moved Task "${task.title}" from ${oldStatus.replace('_', ' ')} → ${status.replace('_', ' ')}`;
        
        const activity = await prisma.activityLog.create({
            data: {
                taskId: task.id,
                projectId: task.projectId,
                userId: req.user!.id,
                action: actionStr
            },
            include: { user: { select: { name: true } } }
        });

        // WebSocket Emit
        getIO().to(`project_${task.projectId}`).emit('task_updated', updatedTask);
        getIO().to(`project_${task.projectId}`).emit('new_activity', activity);
        
        // Notify PM if moved to In Review
        if (status === 'IN_REVIEW') {
            const pmId = task.project.createdById;
            await prisma.notification.create({
                data: { userId: pmId, message: `Task "${task.title}" is ready for Review.` }
            });
            getIO().to(`user_${pmId}`).emit('new_notification', { message: `Task "${task.title}" is ready for Review.` });
        }

        res.json({ success: true, data: updatedTask });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update task' });
    }
};

export const getTasks = async (req: AuthRequest, res: Response) => {
    try {
        const { status, priority, projectId } = req.query;
        let whereClause: any = {};
        
        if (status) whereClause.status = status;
        if (priority) whereClause.priority = priority;
        if (projectId) whereClause.projectId = projectId;

        // Authorization: 
        // Admin -> full access (whereClause stays empty/unrestricted)
        // PM -> only their own projects
        // Developer -> only assigned tasks
        if (req.user!.role === 'DEVELOPER') {
            whereClause.assignedToId = req.user!.id;
        } else if (req.user!.role === 'PROJECT_MANAGER') {
            whereClause.project = { createdById: req.user!.id };
        }

        const tasks = await prisma.task.findMany({
            where: whereClause,
            include: { project: { select: { name: true } } },
            orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }]
        });

        res.json({ success: true, data: tasks });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch tasks' });
    }
};
