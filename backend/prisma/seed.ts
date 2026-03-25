import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting seed...');

    // Clear existing data to prevent unique constraint errors
    await prisma.activityLog.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.task.deleteMany();
    await prisma.project.deleteMany();
    await prisma.client.deleteMany();
    await prisma.user.deleteMany();

    const pass = await bcrypt.hash('password123', 10);

    // Create 1 Admin
    const admin = await prisma.user.create({
        data: { name: 'Alex Admin', email: 'admin@velocity.com', password: pass, role: 'ADMIN' }
    });

    // Create 2 PMs
    const pm1 = await prisma.user.create({
        data: { name: 'Alice', email: 'alice.pm@velocity.com', password: pass, role: 'PROJECT_MANAGER' }
    });
    const pm2 = await prisma.user.create({
        data: { name: 'Bob', email: 'bob.pm@velocity.com', password: pass, role: 'PROJECT_MANAGER' }
    });

    // Create 4 Developers
    const dev1 = await prisma.user.create({ data: { name: 'Charlie', email: 'charlie@velocity.com', password: pass, role: 'DEVELOPER' } });
    const dev2 = await prisma.user.create({ data: { name: 'David', email: 'david@velocity.com', password: pass, role: 'DEVELOPER' } });
    const dev3 = await prisma.user.create({ data: { name: 'Eve', email: 'eve@velocity.com', password: pass, role: 'DEVELOPER' } });
    const dev4 = await prisma.user.create({ data: { name: 'Frank', email: 'frank@velocity.com', password: pass, role: 'DEVELOPER' } });

    // Create Client
    const client = await prisma.client.create({ data: { name: 'Acme Corp', email: 'contact@acme.com' } });

    // Create 3 Projects (2 for PM1, 1 for PM2)
    const p1 = await prisma.project.create({ data: { name: 'Website Redesign', description: 'Main site', clientId: client.id, createdById: pm1.id } });
    const p2 = await prisma.project.create({ data: { name: 'Mobile App', description: 'iOS and Android app', clientId: client.id, createdById: pm1.id } });
    const p3 = await prisma.project.create({ data: { name: 'Internal Dashboard', description: 'Agency tool', clientId: client.id, createdById: pm2.id } });

    const now = new Date();
    const pastDue = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000); // 2 days ago
    const futureDue = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days from now

    // Helper to create task
    const createTask = async (title: string, projectId: string, assignTo: string, status: any, priority: any, dueDate: Date) => {
        return await prisma.task.create({
            data: { title, projectId, assignedToId: assignTo, status, priority, dueDate }
        });
    };

    // P1: 5 Tasks (1 OVERDUE)
    const t1 = await createTask('Setup React', p1.id, dev1.id, 'DONE', 'HIGH', futureDue);
    const t2 = await createTask('Create Auth', p1.id, dev2.id, 'IN_REVIEW', 'CRITICAL', futureDue);
    const t3 = await createTask('Build Header', p1.id, dev1.id, 'IN_PROGRESS', 'MEDIUM', futureDue);
    const t4 = await createTask('Footer', p1.id, dev2.id, 'TODO', 'LOW', futureDue);
    const t5 = await createTask('Old feature', p1.id, dev3.id, 'OVERDUE', 'MEDIUM', pastDue);

    // P2: 5 Tasks (1 OVERDUE)
    const t6 = await createTask('Setup React Native', p2.id, dev3.id, 'DONE', 'HIGH', futureDue);
    const t7 = await createTask('Login Screen', p2.id, dev4.id, 'IN_PROGRESS', 'HIGH', futureDue);
    const t8 = await createTask('Profile API', p2.id, dev3.id, 'TODO', 'MEDIUM', futureDue);
    const t9 = await createTask('Settings', p2.id, dev1.id, 'TODO', 'LOW', futureDue);
    const t10 = await createTask('Push Notification Fix', p2.id, dev4.id, 'OVERDUE', 'CRITICAL', pastDue);

    // P3: 5 Tasks
    await createTask('DB Schema', p3.id, dev2.id, 'DONE', 'HIGH', futureDue);
    const t12 = await createTask('API Setup', p3.id, dev1.id, 'IN_REVIEW', 'HIGH', futureDue);
    await createTask('Sockets', p3.id, dev4.id, 'IN_PROGRESS', 'CRITICAL', futureDue);
    await createTask('UI Mockops', p3.id, dev3.id, 'TODO', 'MEDIUM', futureDue);
    await createTask('Tests', p3.id, dev2.id, 'TODO', 'LOW', futureDue);

    // Generate Pre-existing Activity Log
    await prisma.activityLog.create({
        data: { taskId: t1.id, projectId: p1.id, userId: dev1.id, action: `moved Task "${t1.title}" from IN_REVIEW → DONE` }
    });
    await prisma.activityLog.create({
        data: { taskId: t2.id, projectId: p1.id, userId: dev2.id, action: `moved Task "${t2.title}" from IN_PROGRESS → IN_REVIEW` }
    });
    await prisma.activityLog.create({
        data: { taskId: t7.id, projectId: p2.id, userId: dev4.id, action: `moved Task "${t7.title}" from TODO → IN_PROGRESS` }
    });
    await prisma.activityLog.create({
        data: { taskId: t12.id, projectId: p3.id, userId: dev1.id, action: `moved Task "${t12.title}" from IN_PROGRESS → IN_REVIEW` }
    });

    // Generate Notifications
    await prisma.notification.create({
        data: { userId: pm1.id, message: `Task "${t2.title}" is ready for Review.` }
    });
    await prisma.notification.create({
        data: { userId: pm2.id, message: `Task "${t12.title}" is ready for Review.` }
    });

    console.log('Seed completed successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
