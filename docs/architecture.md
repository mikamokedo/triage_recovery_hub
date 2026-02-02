## Architecture

- Next.js frontend
- Express API (TypeScript)
- PostgreSQL (Prisma)
- Redis + BullMQ for background jobs
- LLM processing in worker only (non-blocking)

## Ticket Lifecycle

```
PENDING ──(AI success)──▶ READY ──(agent)──▶ RESOLVED
    │
    └──(AI fails 3x)──▶ FAILED ──(manager requeue)──▶ PENDING
```