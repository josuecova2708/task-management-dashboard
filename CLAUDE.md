# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Backend (Node.js/Express)
```bash
cd backend
npm run dev        # Start development server with nodemon
npm start          # Production start
npm run init-db    # Initialize database schema
```

### Frontend (React/Vite)
```bash
cd frontend
npm run dev        # Start development server (http://localhost:5173)
npm run build      # Production build
npm run lint       # Run ESLint
npm run preview    # Preview production build
```

## Architecture Overview

This is a full-stack task management application with real-time collaboration features using a monorepo structure with separate frontend and backend directories.

### Backend Structure
- **Database**: PostgreSQL with comprehensive schema for users, projects, boards, tasks, and activity tracking
- **Authentication**: JWT-based with bcryptjs password hashing
- **Real-time**: Socket.io for live updates and collaboration
- **API Structure**: RESTful API with `/api/auth` and `/api/projects` endpoints
- **Security**: Helmet, CORS, rate limiting, and input validation middleware

### Frontend Structure
- **Framework**: React 19 with Vite build tool
- **Styling**: Tailwind CSS v3.4
- **State Management**: React Context API (AuthContext, ProjectContext)
- **Real-time**: Socket.io client integration
- **Routing**: React Router DOM v7
- **Drag & Drop**: @hello-pangea/dnd for Kanban board functionality

### Key Files & Directories

**Backend:**
- `src/server.js` - Main server entry point with Socket.io setup
- `src/app.js` - Express app configuration with middleware and routes
- `src/db/` - Database connection, schema, and initialization
- `src/controllers/` - Request handlers for auth, projects, tasks, boards
- `src/services/` - Business logic layer
- `src/middleware/` - Authentication, validation, and error handling
- `src/routes/` - API route definitions

**Frontend:**
- `src/App.jsx` - Main app component with routing
- `src/contexts/` - Global state management (Auth, Project)
- `src/components/` - Organized by feature (auth, boards, projects, common)
- `src/pages/` - Route components (Dashboard, Login, Register, Project views)
- `src/services/` - API calls and Socket.io client

### Database Schema
Uses PostgreSQL with optimized schema including:
- Users table with JWT authentication
- Projects with member management and role-based access
- Boards (Kanban columns) with position tracking
- Tasks with assignees, priorities, due dates, and position tracking
- Comments and activity logs for collaboration
- Proper indexing for performance

### Real-time Features
Socket.io implementation for:
- Live task updates and movements
- User presence indicators
- Project collaboration
- Room-based isolation per project

### Authentication Flow
- JWT tokens with refresh mechanism
- Protected routes using AuthContext
- Role-based access control for projects
- Rate limiting on authentication endpoints

## Development Workflow

1. Database must be initialized before running: `cd backend && npm run init-db`
2. Backend runs on port 5000, frontend on port 5173
3. Socket.io configured for cross-origin requests between frontend/backend
4. All API endpoints prefixed with `/api/`
5. Environment variables required in backend `.env` file

## Current Implementation Status
- Phase 1: Authentication system with JWT ✅
- Frontend auth components and context partially implemented
- Database schema fully implemented
- Socket.io foundation ready
- Project management features partially implemented