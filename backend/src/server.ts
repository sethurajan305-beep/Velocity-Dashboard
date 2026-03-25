import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { initializeSocket } from './socket';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.routes';
import projectRoutes from './routes/project.routes';
import taskRoutes from './routes/task.routes';
import activityRoutes from './routes/activity.routes';
import userRoutes from './routes/user.routes';
import clientRoutes from './routes/client.routes';
import { startCronJobs } from './jobs/overdueTasks';

export const prisma = new PrismaClient();

const app = express();
const httpServer = createServer(app);

// Express Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true, // required for HttpOnly cookies
}));
app.use(express.json());
app.use(cookieParser());

// Initialize Socket.io
initializeSocket(httpServer);

// Start Cron Jobs
startCronJobs();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err);
    const status = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    res.status(status).json({ success: false, error: message });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
