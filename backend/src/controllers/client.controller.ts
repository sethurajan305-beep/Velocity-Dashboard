import { Response } from 'express';
import { prisma } from '../server';
import { AuthRequest } from '../middleware/auth.middleware';

export const getClients = async (req: AuthRequest, res: Response) => {
    try {
        const clients = await prisma.client.findMany();
        res.json({ success: true, data: clients });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch clients' });
    }
};

export const createClient = async (req: AuthRequest, res: Response) => {
    try {
        const { name, email } = req.body;
        const client = await prisma.client.create({ data: { name, email } });
        res.status(201).json({ success: true, data: client });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to create client' });
    }
};
