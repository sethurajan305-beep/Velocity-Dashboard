import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthRequest extends Request {
    user?: { id: string, role: string };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, error: 'Unauthorized: No token provided' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyAccessToken(token);
        
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or expired token' });
    }
};

export const allowRoles = (...allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ success: false, error: 'Unauthorized: No token provided' });
        }

        const dbRole = req.user.role;
        // Normalize requested roles to match DB enum (e.g. "Admin" -> "ADMIN", "ProjectManager" -> "PROJECT_MANAGER")
        const normalizedRoles = allowedRoles.map(r => {
            const lower = r.toLowerCase();
            if (lower === 'admin') return 'ADMIN';
            if (lower === 'projectmanager' || lower === 'project_manager') return 'PROJECT_MANAGER';
            if (lower === 'developer') return 'DEVELOPER';
            return r;
        });

        if (!normalizedRoles.includes(dbRole)) {
            return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions to access this route' });
        }

        next();
    };
};
