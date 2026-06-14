
#  LinkedAI — AI-Powered LinkedIn SaaS (Microservices Architecture)

##  Overview

LinkedAI is a production-grade **AI-powered LinkedIn Personal Branding SaaS** built using a modern distributed system architecture.

It combines:

-  AI Agent System (LLMs + Tool Calling)
-  RAG (Retrieval Augmented Generation)
-  File Processing (Multer uploads)
-  Background Jobs (BullMQ + Redis)
-  Secure Authentication (JWT + OAuth)
-  Admin Control Panel
-  Analytics + Cost Tracking
-  Real-time Streaming (SSE)

---

## System Architecture

```
Frontend (React + Vite)
        |
        ▼
API Gateway (Optional)
        |
 ┌──────┼───────────────┬────────────────┬───────────────┐
 ▼      ▼               ▼                ▼               ▼
Auth   LinkedAI       Worker          Admin        External APIs
Svc    Service       Service         Service       (OpenAI, LinkedIn)
```

---

##  Microservices

### 1- Authentication Service

Handles identity and security.

Features:
- Email/password auth
- Google OAuth
- JWT Access + Refresh tokens
- Refresh token rotation
- Token reuse detection
- RBAC (Role-Based Access Control)
- Session management
- Password reset system

Tech:
- Node.js + Express
- Prisma ORM
- PostgreSQL
- Redis

---

### 2- LinkedAI Service (Core AI Engine)

This is the **brain of the system**.

Features:
- AI Agent system (tool calling loop)
- RAG pipeline (documents, resumes, GitHub, posts)
- Multer file uploads (PDF, DOCX, images)
- Writing style analysis
- Memory system
- LinkedIn post generation
- Hashtag + mention generation
- AI image generation prompts
- SSE streaming responses
- Content scoring system

AI Flow:
User Input → Memory → RAG → Tools → Generation → Streaming → Save

---

### 3- Worker Service

Handles background execution.

Features:
- BullMQ job processing
- Scheduled LinkedIn posting
- Retry + exponential backoff
- Dead letter queue
- Analytics syncing
- Notifications
- Cleanup jobs
- Cron jobs

Queues:
- publish-post
- analytics-sync
- notifications
- cleanup
- retry

---

### 4- Admin Service

Control center for SaaS.

Features:
- User management
- AI cost tracking
- Prompt management system
- Feature flags
- Moderation tools
- Analytics dashboard
- Queue monitoring
- Audit logs

Used for:
- System control
- AI optimization
- Abuse prevention
- Cost monitoring

---

## Core AI Features

- Agentic reasoning loop
- Tool calling system
- Memory injection
- Writing style cloning
- Trend-aware generation
- RAG-based context retrieval
- Token cost tracking

---

##  RAG System

Data sources:
- Uploaded documents
- LinkedIn posts
- GitHub repos
- Resume files
- Chat history

Pipeline:
Upload → Extract → Chunk → Embed → Store → Retrieve → Inject

---

##  Real-Time Streaming (SSE)

- Token-by-token AI response
- Live typing effect
- Frontend EventSource integration

---

##  File Upload System (Multer)

Supports:
- PDF
- DOCX
- TXT
- Images

Flow:
Upload → Validate → Store → Extract → RAG indexing

---

##  Background Processing

Powered by BullMQ + Redis

- Scheduled posts
- Retry system
- Analytics sync
- Notifications
- Cleanup tasks

---

##  Database (PostgreSQL + Prisma)

Key entities:
- Users
- Sessions
- Messages
- Posts
- Drafts
- Writing Profiles
- Memory
- Documents
- Analytics
- Jobs
- Logs

---

## Security

- JWT authentication
- Refresh token rotation
- OAuth 2.0 (Google)
- RBAC system
- Rate limiting
- Helmet security headers
- Input validation (Zod)

---

##  Analytics System

Tracks:
- Engagement
- Post performance
- AI usage cost
- User activity
- Feature usage

---

##  Deployment (Docker)

Each service runs independently:

- auth-service
- ai-service
- worker-service
- admin-service

Includes:
- Docker Compose setup
- PostgreSQL container
- Redis container

---

##  Tech Stack

Backend:
- Node.js
- Express.js
- TypeScript

Database:
- PostgreSQL
- Prisma ORM

Queue:
- Redis
- BullMQ

AI:
- OpenAI / LLM APIs

Realtime:
- SSE

File Upload:
- Multer

---

##  Key Highlights

✔ Microservices architecture  
✔ Production-level TypeScript  
✔ AI agent system  
✔ RAG implementation  
✔ File processing pipeline  
✔ Real-time streaming  
✔ Background job system  
✔ Admin control panel  
✔ Scalable SaaS design  

---

##  Goal of Project

To simulate a **real-world AI SaaS product like:**

- Jasper AI
- Notion AI
- Buffer
- LinkedIn automation tools
- OpenAI dashboard systems

---

##  Author Vision

This project demonstrates:

- Advanced backend engineering
- AI system design
- Distributed systems
- Scalable SaaS architecture
- Real production workflows

---

##  Setup (High Level)

1. Clone repo
2. Install dependencies
3. Setup .env
4. Run Docker Compose
5. Run migrations
6. Start all services

---

##  Final Note

This is not a tutorial project.

This is a **startup-level AI SaaS architecture simulation**.
