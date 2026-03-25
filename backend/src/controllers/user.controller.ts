import { Response } from 'express';
import { prisma } from '../server';
import { AuthRequest } from '../middleware/auth.middleware';
import { getIO } from '../socket';

export const getDashboardStats = async (req: AuthRequest, res: Response) => {
    try {
        const user = req.user!;
        let stats: any = {};

        if (user.role === 'ADMIN') {
            stats.totalProjects = await prisma.project.count();
            stats.tasksByStatus = await prisma.task.groupBy({ by: ['status'], _count: true });
            stats.overdueCount = await prisma.task.count({ where: { status: 'OVERDUE' } });

            // Active users from Socket.io
            const sockets = await getIO().fetchSockets();
            const uniqueUsers = new Set();
            sockets.forEach(s => {
                if (s.data.user?.id) uniqueUsers.add(s.data.user.id);
            });
            stats.activeUsersOnline = uniqueUsers.size;

        } else if (user.role === 'PROJECT_MANAGER') {
            const projects = await prisma.project.findMany({ where: { createdById: user.id } });
            stats.totalProjects = projects.length;
            stats.tasksByPriority = await prisma.task.groupBy({
                by: ['priority'],
                where: { project: { createdById: user.id } },
                _count: true
            });
            
            const nextWeek = new Date();
            nextWeek.setDate(nextWeek.getDate() + 7);
            stats.upcomingDeadlines = await prisma.task.count({
                where: { project: { createdById: user.id }, dueDate: { lte: nextWeek, gte: new Date() }, status: { notIn: ['DONE'] } }
            });
        } else if (user.role === 'DEVELOPER') {
            stats.assignedTasks = await prisma.task.count({ where: { assignedToId: user.id } });
            stats.completedTasks = await prisma.task.count({ where: { assignedToId: user.id, status: 'DONE' } });
            stats.upcomingDeadlines = await prisma.task.count({
                where: { assignedToId: user.id, dueDate: { lt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }, status: { notIn: ['DONE'] } }
            });
        }

        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to load dashboard stats' });
    }
};

export const getUsers = async (req: AuthRequest, res: Response) => {
    try {
        // PMs and Admins can see users to assign tasks
        const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true } });
        res.json({ success: true, data: users });
    } catch (error) {
         res.status(500).json({ success: false, error: 'Failed to fetch users' });
    }
};
