# Triage Recovery Hub

Full-stack MVP for AI-powered ticket triage and recovery.

## Tech Stack

- **Frontend**: Next.js 15 + React 19 + TypeScript
- **Backend**: Express + TypeScript
- **Database**: PostgreSQL + Prisma
- **Queue**: Redis + BullMQ
- **Monorepo**: Turborepo + pnpm workspaces

## Project Structure

```
/apps/web       → Next.js frontend application
/apps/api       → Express API server + BullMQ workers
/packages/db    → Shared Prisma schema and client
/docs           → Architecture and documentation
```

## Getting Started

### Prerequisites

- Node.js >= 20
- pnpm >= 9
- PostgreSQL
- Redis

### Installation

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.example .env
# Edit .env with your database, Redis, and OpenAI API key

# Generate Prisma client and push schema
cd packages/db
pnpm db:push

# Run development servers
pnpm dev
```

### Development

Run in separate terminals:

```bash
# Terminal 1: API server
pnpm --filter @triage/api dev

# Terminal 2: Triage worker (processes tickets with AI)
pnpm --filter @triage/api worker

# Terminal 3: Frontend
pnpm --filter @triage/web dev
```

- **Frontend**: http://localhost:3000
- **API**: http://localhost:3001
- **API Health**: http://localhost:3001/health

### Database

```bash
# Generate Prisma client
pnpm --filter @triage/db db:generate

# Push schema changes
pnpm --filter @triage/db db:push

# Create migration
pnpm --filter @triage/db db:migrate

# Open Prisma Studio
pnpm --filter @triage/db db:studio
```

## Architecture

See [docs/architecture.md](./docs/architecture.md) for detailed architecture overview.

### Key Principles

- **Non-blocking LLM**: All AI processing happens in BullMQ workers
- **Type-safe**: Strict TypeScript across all packages
- **Validated**: Zod schemas for all external input (including AI output)
- **Atomic**: Explicit Prisma transactions for multi-step operations

## Folder Responsibilities

### `/apps/web` - Frontend Application

- Next.js 15 with App Router
- React Server Components by default
- Client components only when needed (interactivity, browser APIs)
- Fetches data from `/apps/api`

### `/apps/api` - Backend API + Workers

- **`/src/server.ts`**: Express HTTP server entry point
- **`/src/routes/`**: API route handlers (REST endpoints)
- **`/src/middleware/`**: Express middleware (auth, validation, errors)
- **`/src/queues/`**: BullMQ queue definitions
- **`/src/workers/`**: BullMQ worker processes (LLM processing, background tasks)

### `/packages/db` - Shared Database Package

- **`/prisma/schema.prisma`**: Database schema (models, enums, indexes)
- **`/src/index.ts`**: Prisma client singleton export
- Shared across both frontend and backend

### `/docs` - Documentation

- Architecture decisions
- API contracts
- Deployment guides

## Features (Completed)

### Core Requirements

- ✅ **Ingestion API**: Non-blocking `POST /tickets` endpoint that returns 201 immediately.
- ✅ **AI Triage Engine**: Background worker (BullMQ) that processes tickets asynchronously.
- ✅ **Structured Output**: AI returns valid JSON for Category, Sentiment, and Urgency.
- ✅ **Agent Dashboard**:
  - List View with Urgency color coding.
  - Detail View for editing drafts and resolving tickets.

### Bonus / Engineering Depth

- **Resilient Queue**: Exponential backoff and retries for failed AI jobs.
- **Strict Validation**: Zod schemas for all API inputs and AI outputs.
- **Type Safety**: End-to-end TypeScript from database to frontend.
- **Clean Architecture**: Separation of concerns (API, Workers, Services).

## Submission

### Video Walkthrough

[Link to Loom Video] <!-- TODO: Add your video link here -->

### Architecture

See [docs/architecture.md](./docs/architecture.md) for a detailed explanation of:

- The "Bottleneck" solution (Queue separation).
- Database schema decisions.
- Error handling strategies.

### Quick Start (Docker)

The easiest way to run the entire stack (Database, API, Worker, Frontend) is with Docker Compose.

1.  **Prerequisites**: Docker Desktop installed.
2.  **Environment**:
    ```bash
    cp .env.example .env
    # Add your OPENAI_API_KEY to the .env file
    ```
3.  **Run**:
    ```bash
    docker compose up --build
    ```

    - **Frontend**: http://localhost:3000
    - **API**: http://localhost:3001

---

### Development Setup (Local)

1. **Install Dependencies**

   ```bash
   pnpm install
   ```

2. **Environment Setup**

   ```bash
   cp .env.example .env
   # Add your environment variables to .env file
   ```

3. **Start All Services**
   ```bash
   pnpm dev
   ```
   This runs the API, Worker, and Frontend concurrently.
