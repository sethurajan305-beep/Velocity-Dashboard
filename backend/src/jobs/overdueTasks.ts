import cron from 'node-cron';
import { prisma } from '../server';
import { getIO } from '../socket';

export const startCronJobs = () => {
    // Run every minute
    cron.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            const overdueTasks = await prisma.task.findMany({
                where: {
                    dueDate: { lt: now },
                    status: { notIn: ['DONE', 'OVERDUE'] }
                }
            });

            if (overdueTasks.length > 0) {
                const taskIds = overdueTasks.map(t => t.id);
                
                await prisma.task.updateMany({
                    where: { id: { in: taskIds } },
                    data: { status: 'OVERDUE' }
                });

                console.log(`Marked ${overdueTasks.length} tasks as OVERDUE.`);

                // Emit real-time events for each project affected
                const projectIds = [...new Set(overdueTasks.map(t => t.projectId))];
                for (const projectId of projectIds) {
                    getIO().to(`project_${projectId}`).emit('tasks_overdue', { updatedTaskIds: overdueTasks.filter(t => t.projectId === projectId).map(t => t.id) });
                }
            }
        } catch (error) {
            console.error('Error running overdue tasks cron job:', error);
        }
    });
};
