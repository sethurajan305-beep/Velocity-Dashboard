import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';

let io: SocketServer;

export const initializeSocket = (httpServer: HttpServer) => {
    io = new SocketServer(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            credentials: true
        }
    });

    // Socket auth middleware
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) return next(new Error('Authentication error'));
        
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret') as any;
            socket.data.user = decoded;
            next();
        } catch (error) {
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`Socket connected: ${socket.id}, User: ${socket.data.user.id}`);

        // Join personal room for notifications
        socket.join(`user_${socket.data.user.id}`);
        
        // If admin, join global admin room
        if (socket.data.user.role === 'ADMIN') {
            socket.join('global_admin');
        }

        socket.on('join_project', (projectId: string) => {
            socket.join(`project_${projectId}`);
            console.log(`User ${socket.data.user.id} joined project_${projectId}`);
        });

        socket.on('leave_project', (projectId: string) => {
            socket.leave(`project_${projectId}`);
        });

        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });

    return io;
};

export const getIO = () => {
    if (!io) throw new Error('Socket.io not initialized');
    return io;
};
