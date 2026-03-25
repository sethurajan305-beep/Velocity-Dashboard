import { Response } from 'express';
import { prisma } from '../server';
import { AuthRequest } from '../middleware/auth.middleware';

export const createProject = async (req: AuthRequest, res: Response) => {
    try {
        const { name, description, clientId } = req.body;
        
        // Ensure client exists
        const client = await prisma.client.findUnique({ where: { id: clientId } });
        if (!client) {
            return res.status(404).json({ success: false, error: 'Client not found' });
        }

        const project = await prisma.project.create({
            data: {
                name,
                description,
                clientId,
                createdById: req.user!.id
            }
        });

        res.status(201).json({ success: true, data: project });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create project' });
    }
};

export const getProjects = async (req: AuthRequest, res: Response) => {
    try {
        const user = req.user!;
        let projects;

        if (user.role === 'ADMIN') {
            projects = await prisma.project.findMany({ include: { client: true, createdBy: { select: { name: true }} } });
        } else if (user.role === 'PROJECT_MANAGER') {
            // PM can only manage their own projects
            projects = await prisma.project.findMany({
                where: { createdById: user.id },
                include: { client: true, createdBy: { select: { name: true }} }
            });
        } else {
            // DEVELOPER can only see projects they have tasks in
            projects = await prisma.project.findMany({
                where: { tasks: { some: { assignedToId: user.id } } },
                include: { client: true }
            });
        }

        res.json({ success: true, data: projects });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch projects' });
    }
};

export const getProjectById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const project = await prisma.project.findUnique({
            where: { id },
            include: { client: true, tasks: { include: { assignedTo: { select: { name: true, email: true } } } } }
        });

        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

        // Authorization checks
        // Admin -> full access
        // PM -> only their own projects
        if (req.user!.role === 'PROJECT_MANAGER' && project.createdById !== req.user!.id) {
            return res.status(403).json({ success: false, error: 'Forbidden: Cannot access projects you did not create' });
        }
        // Developer -> only assigned tasks
        if (req.user!.role === 'DEVELOPER') {
             const hasTasks = project.tasks.some(t => t.assignedToId === req.user!.id);
             if (!hasTasks) return res.status(403).json({ success: false, error: 'Forbidden: You have no assigned tasks in this project' });
        }

        res.json({ success: true, data: project });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch project' });
    }
};
