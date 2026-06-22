# Task Manager

Full-stack task management sample application with authentication and CRUD across web, mobile, and API.

## Stack

| Layer | Technology |
|-------|-----------|
| **Web** | Next.js 14 (App Router) |
| **Mobile** | React Native + Expo |
| **API** | NestJS |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **Auth** | JWT (bcrypt + Passport) |
| **Monorepo** | pnpm workspaces |

## Project Structure

```
.
├── packages/
│   ├── shared/          # Shared TypeScript types
│   │   └── src/types/   # Task, User, ApiResponse
│   ├── backend/         # NestJS API server
│   │   ├── prisma/      # Schema, migrations, seed
│   │   ├── src/
│   │   │   ├── auth/    # JWT auth (register/login)
│   │   │   ├── tasks/   # Task CRUD
│   │   │   ├── prisma/  # Prisma service
│   │   │   └── common/  # Exception filter, interceptor
│   │   └── test/        # E2E tests
│   ├── web/             # Next.js frontend
│   │   ├── app/         # Pages (login, tasks)
│   │   └── lib/         # API client, auth context
│   └── mobile/          # React Native / Expo
│       └── src/         # Screens, services, contexts
├── docker-compose.yml   # PostgreSQL
└── .env.example
```

## Quick Start

### Prerequisites

- Node.js >= 18
- pnpm >= 8
- Docker (optional, for DB)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start PostgreSQL

**Option A — Docker (recommended for development):**

```bash
docker compose up -d
```

Creates PostgreSQL on port `5433` with user `postgres`, password `postgres`, database `taskmanager`.

**Option B — Existing PostgreSQL:**

Update `packages/backend/.env` with your connection string.

### 3. Set environment variables

```bash
cp .env.example packages/backend/.env
```

Edit the values in `packages/backend/.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5433/taskmanager` |
| `JWT_SECRET` | Secret key for JWT signing | (required — no default) |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `BACKEND_PORT` | API server port | `4000` |

> **Note:** The `JWT_SECRET` environment variable is required. The application will fail at startup if it is not set. Never hardcode secrets in source code.

### 4. Generate Prisma client & run migrations

```bash
pnpm db:generate
pnpm db:migrate
```

### 5. (Optional) Seed sample data

```bash
pnpm --filter backend db:seed
```

Creates a demo user: `alice@example.com` / `password123` with 3 sample tasks.

### 6. Start development servers

```bash
pnpm dev
```

- API: http://localhost:4000/api
- Web: http://localhost:3000

### 7. Start mobile app (separate terminal)

```bash
pnpm --filter mobile start
```

Scan the QR code with Expo Go, or press `i` for iOS simulator / `a` for Android emulator.

## API Endpoints

All endpoints are prefixed with `/api`.

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | No | Register a new user |
| POST | `/auth/login` | No | Login and receive JWT |

### Tasks

All task endpoints require `Authorization: Bearer <token>` header.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/tasks` | List tasks (paginated) |
| GET | `/tasks/:id` | Get a single task |
| POST | `/tasks` | Create a task |
| PUT | `/tasks/:id` | Update a task |
| DELETE | `/tasks/:id` | Delete a task |

**Pagination:** `GET /tasks` accepts optional query parameters:

- `limit` — max items per page (default 50, max 100)
- `cursor` — opaque cursor from previous response's `nextCursor`

Response: `{ data: { tasks: [...], nextCursor: "..." } }`

### Response Format

All successful responses are wrapped in a `data` envelope:

```json
// Single resource
{ "data": { "id": "...", "title": "...", ... } }

// List
{ "data": { "tasks": [...], "nextCursor": null } }

// Auth
{ "data": { "user": { ... }, "token": "..." } }
```

Error responses:

```json
{ "statusCode": 409, "message": "Email already registered", "error": "ConflictException" }
```

## API Usage Examples

```bash
# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password123","name":"Test"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password123"}'

# Create task (replace <token>)
curl -X POST http://localhost:4000/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries"}'

# List tasks (paginated)
curl http://localhost:4000/api/tasks?limit=10 \
  -H "Authorization: Bearer <token>"

# Update task
curl -X PUT http://localhost:4000/api/tasks/<id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"DONE"}'

# Delete task
curl -X DELETE http://localhost:4000/api/tasks/<id> \
  -H "Authorization: Bearer <token>"
```

## Testing

```bash
# Unit tests
pnpm --filter backend test

# E2E tests (requires running PostgreSQL + migrations)
pnpm --filter backend test:e2e
```

## Architecture Notes

- **Auth flow:** Passwords are hashed with bcrypt (12 rounds). JWT tokens are issued with `sub` (user ID) and `email` claims. The `JwtAuthGuard` protects task routes.
- **Task ownership:** Every task belongs to a user. The `TasksService` enforces ownership checks before read/update/delete.
- **Pagination:** Uses cursor-based pagination for stable results when tasks are added/deleted frequently.
- **API consistency:** All responses pass through a global `TransformInterceptor` for uniform `{ data: ... }` wrapping. Exceptions are normalized by a global `HttpExceptionFilter`.
- **Shared types:** The `shared` package exports TypeScript interfaces imported by all layers.
