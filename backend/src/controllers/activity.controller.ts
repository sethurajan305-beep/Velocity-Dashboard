import { Response } from 'express';
import { prisma } from '../server';
import { AuthRequest } from '../middleware/auth.middleware';

export const getActivityFeed = async (req: AuthRequest, res: Response) => {
    try {
        const user = req.user!;
        const { projectId } = req.query; // optional for catching up on a specific project

        let filter: any = {};
        
        if (projectId) {
            filter.projectId = projectId;
        }

        if (user.role === 'ADMIN') {
            // Admin sees all activity
        } else if (user.role === 'PROJECT_MANAGER') {
            // PM sees activity from their own projects
            filter.project = { createdById: user.id };
        } else if (user.role === 'DEVELOPER') {
            // Dev sees activity only on tasks assigned to them
            filter.task = { assignedToId: user.id };
        }

        const activities = await prisma.activityLog.findMany({
            where: filter,
            orderBy: { createdAt: 'desc' },
            take: 20, // Fetch last 20 events
            include: { user: { select: { name: true } }, project: { select: { name: true } }, task: { select: { title: true } } }
        });

        res.json({ success: true, data: activities });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch activity feed' });
    }
};

export const getNotifications = async (req: AuthRequest, res: Response) => {
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.user!.id },
            orderBy: { createdAt: 'desc' },
            take: 50
        });
        res.json({ success: true, data: notifications });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
    }
};

export const markNotificationRead = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.notification.update({
            where: { id },
            data: { isRead: true }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to update notification' });
    }
};
