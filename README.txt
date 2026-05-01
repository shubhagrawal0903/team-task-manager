================================================================
TASKFLOW - TEAM TASK MANAGER
Full-Stack Web Application Assignment Submission
================================================================

LIVE URL: [https://team-task-manager-production-49f6.up.railway.app]
GITHUB REPO: [https://github.com/shubhagrawal0903/team-task-manager]

----------------------------------------------------------------
PROJECT OVERVIEW
----------------------------------------------------------------
TaskFlow is a full-stack Team Task Manager built with React.js
(frontend) and Node.js/Express (backend) with PostgreSQL database.
It supports role-based access control (Admin/Member), project
management, task tracking, and a real-time dashboard.

----------------------------------------------------------------
FEATURES IMPLEMENTED
----------------------------------------------------------------

AUTHENTICATION:
  - User Signup with role selection (Admin / Member)
  - Secure Login with JWT tokens (7-day expiry)
  - Protected routes - automatic redirect if not logged in
  - Password hashing with bcryptjs (12 rounds)
  - Input validation on both frontend and backend

PROJECT MANAGEMENT:
  - Create, view, update, delete projects
  - Any user can create a project and becomes its Admin
  - Add/remove team members by email
  - View project progress (% completion)
  - Task count and member count per project

TASK MANAGEMENT:
  - Create tasks with title, description, priority, due date
  - Assign tasks to project members
  - Status tracking: To Do -> In Progress -> Done
  - Inline status update for assigned members
  - Admin can fully edit/delete tasks
  - Members can only update status of their own tasks
  - Overdue detection (highlighted in red)
  - Filter tasks by status

DASHBOARD:
  - Summary stats: projects, total tasks, in-progress, overdue
  - Your assigned tasks with priority and due dates
  - Project list with progress bars
  - Overdue tasks highlighted

ROLE-BASED ACCESS CONTROL:
  - Project Admin: full CRUD on project, tasks, and members
  - Member: can view tasks, update status of assigned tasks only
  - Middleware enforces permissions on every API endpoint

----------------------------------------------------------------
TECH STACK
----------------------------------------------------------------

Frontend:
  - React 18 (Vite build tool)
  - React Router v6 (client-side routing)
  - Tailwind CSS (styling)
  - Axios (API calls with auto token injection)
  - Context API (global auth state)

Backend:
  - Node.js + Express.js
  - PostgreSQL (Railway managed database)
  - JWT (jsonwebtoken) for authentication
  - bcryptjs for password hashing
  - CORS enabled for frontend communication
  - dotenv for environment variables

Database:
  - PostgreSQL hosted on Railway
  - Tables: users, projects, project_members, tasks
  - Foreign key relationships with CASCADE deletes
  - Auto-initialized on server startup

Deployment:
  - Railway (both frontend and backend)
  - Environment variables via Railway dashboard

----------------------------------------------------------------
REST API ENDPOINTS
----------------------------------------------------------------

AUTH:
  POST   /api/auth/signup          Create new account
  POST   /api/auth/login           Login and get token
  GET    /api/auth/me              Get current user (protected)

PROJECTS:
  GET    /api/projects             Get user's projects
  POST   /api/projects             Create project
  GET    /api/projects/:id         Project details + members
  PUT    /api/projects/:id         Update project (admin)
  DELETE /api/projects/:id         Delete project (admin)
  POST   /api/projects/:id/members Add member by email (admin)
  DELETE /api/projects/:id/members/:userId  Remove member (admin)

TASKS:
  GET    /api/projects/:pid/tasks          Get tasks (with filters)
  POST   /api/projects/:pid/tasks          Create task (admin)
  PUT    /api/projects/:pid/tasks/:tid     Update task
  DELETE /api/projects/:pid/tasks/:tid     Delete task (admin)

DASHBOARD:
  GET    /api/dashboard            User stats and recent tasks

----------------------------------------------------------------
HOW TO RUN LOCALLY
----------------------------------------------------------------

PREREQUISITES: Node.js 18+, PostgreSQL

BACKEND SETUP:
  1. cd backend
  2. npm install
  3. Create .env file (copy from .env.example):
       DATABASE_URL=postgresql://user:pass@localhost:5432/taskflow
       JWT_SECRET=any_random_string_here
       PORT=5000
       NODE_ENV=development
       FRONTEND_URL=http://localhost:5173
  4. npm run dev
     (Database tables auto-created on startup)

FRONTEND SETUP:
  1. cd frontend
  2. npm install
  3. Create .env file:
       VITE_API_URL=http://localhost:5000/api
  4. npm run dev
  5. Open http://localhost:5173

----------------------------------------------------------------
RAILWAY DEPLOYMENT STEPS
----------------------------------------------------------------

1. Push code to GitHub (two separate folders: /backend, /frontend)

2. DEPLOY BACKEND:
   - Go to railway.app -> New Project -> Deploy from GitHub
   - Select backend folder
   - Add environment variables:
       DATABASE_URL = (Railway PostgreSQL URL - see step 3)
       JWT_SECRET = (any strong random string)
       NODE_ENV = production
       FRONTEND_URL = (your frontend Railway URL)
   - Railway auto-deploys on push

3. ADD POSTGRESQL DATABASE:
   - In Railway project -> New -> Database -> PostgreSQL
   - Copy DATABASE_URL from PostgreSQL service
   - Add it to backend service environment variables

4. DEPLOY FRONTEND:
   - New Service -> Deploy from GitHub -> select frontend folder
   - Add environment variable:
       VITE_API_URL = https://your-backend.railway.app/api
   - Railway builds and deploys automatically

5. DONE! Both services get public URLs from Railway.

----------------------------------------------------------------
DATABASE SCHEMA
----------------------------------------------------------------

users:
  id, name, email (unique), password (hashed), role, created_at

projects:
  id, title, description, admin_id (FK users), created_at

project_members:
  id, project_id (FK), user_id (FK) [unique pair]

tasks:
  id, title, description, status, priority,
  project_id (FK), assigned_to (FK users),
  created_by (FK users), due_date, created_at

----------------------------------------------------------------
SECURITY FEATURES
----------------------------------------------------------------
  - Passwords hashed with bcrypt (12 salt rounds)
  - JWT tokens expire in 7 days
  - SQL injection prevention via parameterized queries
  - CORS restricted to frontend URL in production
  - All routes except /signup and /login require valid JWT
  - Role checks enforced in middleware (not just frontend)

================================================================
