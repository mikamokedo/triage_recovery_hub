# API Documentation

Base URL: `http://localhost:3001/api`

## Endpoints

### POST /tickets
Create a new ticket and enqueue for AI processing.

**Request Body:**
```json
{
  "title": "My app is broken",
  "description": "I can't log in to my account" // optional
}
```

**Response (201 Created):**
```json
{
  "id": "clx1234567890",
  "title": "My app is broken",
  "description": "I can't log in to my account",
  "status": "PENDING",
  "createdAt": "2026-01-29T10:30:00.000Z",
  "message": "Ticket created and queued for processing"
}
```

**Notes:**
- Returns immediately (non-blocking)
- AI processing happens in background worker
- Ticket status: `PENDING` → `READY` (success) or `FAILED` (3 retries exhausted)

---

### GET /tickets
List tickets with pagination.

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Items per page (max 100) |

**Example:** `GET /tickets?page=2&limit=10`

**Response (200 OK):**
```json
{
  "items": [
    {
      "id": "clx1234567890",
      "title": "My app is broken",
      "description": "I can't log in to my account",
      "status": "READY",
      "category": "TECHNICAL",
      "sentiment": 3,
      "urgency": "HIGH",
      "draftResponse": "We apologize for the inconvenience...",
      "createdAt": "2026-01-29T10:30:00.000Z",
      "updatedAt": "2026-01-29T10:30:05.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### GET /tickets/:id
Get a single ticket by ID.

**Response (200 OK):**
```json
{
  "ticket": {
    "id": "clx1234567890",
    "title": "My app is broken",
    "description": "I can't log in to my account",
    "status": "READY",
    "category": "TECHNICAL",
    "sentiment": 3,
    "urgency": "HIGH",
    "draftResponse": "We apologize for the inconvenience...",
    "createdAt": "2026-01-29T10:30:00.000Z",
    "updatedAt": "2026-01-29T10:30:05.000Z"
  }
}
```

**Response (404 Not Found):**
```json
{
  "error": "Ticket not found"
}
```

---

### POST /tickets/:id/requeue
Requeue a FAILED ticket for AI processing (manager action).

**Response (200 OK):**
```json
{
  "ticket": { ... },
  "message": "Ticket requeued for processing"
}
```

**Response (400 Bad Request)** - Ticket is not FAILED:
```json
{
  "error": "Only FAILED tickets can be requeued. Current status: READY"
}
```

---

### PATCH /tickets/:id
Update a ticket (agent edits draft or resolves).

**Request Body:**
```json
{
  "draftResponse": "Updated response text", // optional
  "status": "RESOLVED" // optional: PENDING | READY | RESOLVED | FAILED
}
```

**Response (200 OK):**
```json
{
  "ticket": {
    "id": "clx1234567890",
    "title": "My app is broken",
    "status": "RESOLVED",
    "draftResponse": "Updated response text",
    // ... other fields
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Validation failed",
  "details": [
    {
      "path": ["title"],
      "message": "Title is required"
    }
  ]
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Error details (dev mode only)"
}
```
