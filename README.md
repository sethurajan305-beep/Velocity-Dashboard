# VelocityHQ - Real-Time Client Project Dashboard

A full-stack web application for internal agency use to manage client projects, track task progress, and monitor team activity in real time.

## Requirements Checklist
- [x] Role-Based Access Control (Admin, PM, Developer) enforced at API level
- [x] JWT Authentication with HttpOnly Refresh Tokens
- [x] Project & Task Management APIs (w/ automated overdue background job)
- [x] Real-time live Activity Feed using WebSockets (Socket.io)
- [x] Role-filtered feeds and dashboards
- [x] Missed activity catchup via DB
- [x] React + TypeScript + Tailwind Frontend
- [x] Node.js + Express + TypeScript + Prisma Backend
- [x] MySQL database (fully relational schema with enums)
- [x] DB Seed script (1 Admin, 2 PMs, 4 Devs, active & overdue tasks, activity logs)

---

## Local Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- NPM or Yarn
- Local MySQL Server (e.g., standard MySQL installation, XAMPP, or WAMP) running on port 3306

### 1. Database Setup
Create an empty database named `velocity_db` in your MySQL server.

### 2. Backend Setup
Open a terminal in the `backend` directory.

```bash
cd backend
npm install

# Setup environment variables (or copy .env.example to .env)
# The default values in .env.example will work out of the box with the provided docker-compose.

# Run Prisma migrations
npx prisma db push

# Run the seed script to populate users, projects, tasks, and activity logs
npm run seed

# Start the development server
npm run dev
```
The backend server will start on `http://localhost:5000`.

### 3. Frontend Setup
Open another terminal in the `frontend` directory.

```bash
cd frontend
npm install
npm run dev
```
The frontend will be available at `http://localhost:5173`.

### 4. Demo Accounts
Use the following accounts to test role-based access. Password for all is `password123`.
- **Admin**: `admin@velocity.com`
- **Project Manager**: `alice.pm@velocity.com`
- **Developer**: `charlie@velocity.com`

---

## Database Schema Highlights

The database is designed relationally using MySQL and Prisma:
- **User**: Stores authentication and role (`ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`).
- **Project**: Belongs to a Client, created by a PM or Admin.
- **Task**: Belongs to a Project, assigned to a Developer. Indexed by `status`, `dueDate`, and `priority` for fast dashboard queries.
- **ActivityLog**: Tracks every task status change. Foreign keys to `Task`, `Project`, and `User`. Indexed intentionally to allow `projectId` filtering without complex joins.
- **Notification**: User-specific unread counters.

---

## Architectural Decisions

1. **WebSocket Library: Socket.io**
   - **Justification**: Socket.io natively supports "rooms" (`socket.join('project_123')`). This made implementing role-filtered, project-specific real-time feeds extremely straightforward compared to native WebSockets, which would require manually maintaining maps of `Set<WebSocket>` connections per project in memory. It also provides built-in reconnection logic and auth handshakes.
   
2. **Job Queue: node-cron**
   - **Justification**: For marking tasks overdue, `node-cron` running in the Express server was chosen over Bull. Since this is an assessment project, requiring a Redis instance for Bull adds unnecessary local setup complexity. `node-cron` efficiently handles the scheduled periodic query. If this were a multi-instance production environment, Bull + Redis would be preferred to avoid race conditions.

3. **Token Storage: HttpOnly Cookies**
   - **Justification**: Refresh tokens are stored in strict `HttpOnly` cookies to protect against XSS attacks. The short-lived access token is returned in the JSON payload and kept in React memory/`localStorage`. The Axios interceptor seamlessly calls `/api/auth/refresh` when the access token expires.

4. **API-Level Role Enforcement**
   - Every protected route uses the `requireAuth` and `requireRole` middleware. Controllers also verify ownership (e.g., Developers can only update status if `task.assignedToId === req.user.id`).

---

## Explanation Field (Assessment Requirement)

**The Hardest Problem Solved**
The most challenging aspect was decoupling the real-time activity feed from the REST API while ensuring strict role-based visibility. Emitting a status change to everyone is easy, but making sure a Developer only sees logs for their assigned tasks, while a PM sees logs for all tasks in their projects, required a hybrid approach. 

**Handling the Real-Time Role-Filtered Feed**
I solved this by using Socket.io Rooms. When a PM views a project, they explicitly join `project_{id}`. When a task updates, the backend emits `new_activity` solely to that specific `project_{id}` room. For the initial load (and catchup of missed events), the frontend fetches the last 20 logs via a REST endpoint `GET /api/activity/feed`. The backend controller dynamically builds a Prisma `where` clause based on the `req.user.role` (e.g., `filter.project = { createdById: user.id }` for PMs) to ensure secure data fetching from the database before handing over to WebSockets for live updates.

**What I'd Do Differently**
If I had more time, I would implement pessimistic locking or a queuing system for task updates to prevent race conditions if two PMs edit the same project concurrently. Additionally, I would extract the Socket.io logic into a dedicated microservice using a Redis adapter if scaling horizontally.

## Limitations
- UI does not have comprehensive forms for *creating* tasks/projects (only backend APIs exist for creation based on assessment focus prioritizing dashboards and feeds).
