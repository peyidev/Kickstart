# Kickstart

Full-stack web application template for vibe-coding. Everything you need to start building — landing page, admin panel, API, background workers, and Docker — in one repo.

## Stack

- **Backend**: [Hono](https://hono.dev) (Node.js) — lightweight, fast, great TypeScript support
- **Frontend**: [Preact](https://preactjs.com) + [Vite](https://vitejs.dev) — 3KB React alternative with instant HMR
- **Database**: MySQL 8 + [Prisma](https://prisma.io) ORM — type-safe queries, easy migrations
- **Auth**: JWT + bcrypt — email/password with role-based access
- **Workers**: [BullMQ](https://docs.bullmq.io) + Redis — reliable background jobs with retries
- **AI**: Multi-provider wrapper (OpenAI + Anthropic) — streaming chat, encrypted key storage, rate limiting
- **Routing**: [Wouter](https://github.com/molefrog/wouter) — 1.5KB hook-based router
- **Monorepo**: pnpm workspaces — shared types between frontend and backend

## Quick Start

### One Command Setup

```bash
pnpm bootstrap
```

That's it. This will:
1. Create `.env` from `.env.example` (if it doesn't exist)
2. Install all dependencies
3. Start MySQL + Redis containers (via Docker)
4. Wait for MySQL to be healthy
5. Run database migrations
6. Seed the database with default admin + sample data

Then start the dev servers:

```bash
pnpm dev
```

### URLs

| Service | URL |
|---------|-----|
| Landing page | http://localhost:5173 |
| Admin panel | http://localhost:5173/admin |
| AI Chat | http://localhost:5173/admin/ai |
| Settings | http://localhost:5173/admin/settings |
| API root | http://localhost:3000 |
| Prisma Studio (DB GUI) | Run `pnpm db:studio` |

---

## Default Credentials

### Admin Login
- **Email**: `admin@example.com`
- **Password**: `admin123`

### Database (MySQL)
- **Host**: `localhost`
- **Port**: `3306`
- **Database**: `kickstart`
- **User**: `kickstart`
- **Password**: `kickstart`
- **Root password**: `rootpassword`
- **Connection string**: `mysql://kickstart:kickstart@localhost:3306/kickstart`

### Redis
- **Host**: `localhost`
- **Port**: `6379`
- **URL**: `redis://localhost:6379`

### Worker API Key
- **Header**: `x-api-key`
- **Default value**: `change-me-to-a-random-api-key` (set in `.env`)

### JWT
- **Secret**: `change-me-to-a-random-string-at-least-32-chars` (set in `.env`)
- **Expiry**: `7d`

---

## Scripts

```bash
pnpm bootstrap        # Full setup from zero (install, docker, migrate, seed)
pnpm nuke             # Destroy everything (stop containers, wipe DB, remove node_modules)
pnpm reset            # Nuke + bootstrap in one shot

pnpm dev              # Start API + Web dev servers in parallel
pnpm build            # Build everything for production

pnpm db:migrate       # Run Prisma migrations
pnpm db:seed          # Seed database with default data
pnpm db:studio        # Open Prisma Studio (visual DB editor)

pnpm lint             # Type-check all packages
```

---

## Environment Variables

All config lives in `.env` at the project root. Here's every variable:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `mysql://kickstart:kickstart@localhost:3306/kickstart` | MySQL connection string |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string |
| `JWT_SECRET` | `change-me-to-a-random-string-at-least-32-chars` | Secret for signing JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | Token expiration (e.g. `1h`, `7d`, `30d`) |
| `WORKER_API_KEY` | `change-me-to-a-random-api-key` | API key for triggering background jobs |
| `API_PORT` | `3000` | Port for the Hono API server |
| `WEB_PORT` | `5173` | Port for the Vite dev server |
| `NODE_ENV` | `development` | Environment (`development` or `production`) |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for API |

---

## Project Structure

```
kickstart/
├── scripts/
│   ├── setup.sh              # Full setup script (pnpm bootstrap)
│   └── nuke.sh               # Destroy everything (pnpm nuke)
├── docker/
│   └── init.sql              # MySQL init (grants permissions for Prisma)
├── docker-compose.yml        # Full stack (MySQL + Redis + API + Web)
├── docker-compose.dev.yml    # Dev override (only MySQL + Redis)
├── Dockerfile                # Multi-stage build (API + Web)
├── .env.example              # All env vars with defaults
├── package.json              # Root workspace config + scripts
├── pnpm-workspace.yaml       # Workspace definition
├── tsconfig.base.json        # Shared TypeScript config
│
├── packages/
│   └── shared/               # Shared between frontend + backend
│       └── src/
│           ├── types.ts      # User, ApiResponse, AuthResponse, etc.
│           └── validation.ts # Zod schemas (login, register, job trigger)
│
├── apps/
│   ├── api/                  # Hono backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma # Database schema (User, Item, Setting, AiChat)
│   │   │   └── seed.ts       # Creates admin user + sample items
│   │   └── src/
│   │       ├── index.ts      # App entry — middleware chain + route mounting
│   │       ├── routes/
│   │       │   ├── auth.ts     # POST /auth/register, /auth/login, GET /auth/me
│   │       │   ├── admin.ts    # CRUD for users + items (admin role required)
│   │       │   ├── public.ts   # Health check + public stats
│   │       │   ├── settings.ts # Admin settings CRUD (encrypted storage)
│   │       │   └── ai.ts       # AI chat, streaming, providers, history
│   │       ├── middleware/
│   │       │   ├── auth.ts   # JWT verification + role guard
│   │       │   ├── cors.ts   # CORS configuration
│   │       │   └── logger.ts # Request logging
│   │       ├── workers/
│   │       │   ├── queue.ts      # BullMQ queue definitions
│   │       │   ├── processor.ts  # Job processors (email, cleanup)
│   │       │   └── trigger.ts    # HTTP endpoint to trigger jobs
│   │       ├── services/
│   │       │   ├── settings.ts   # Settings service (AES-256-GCM encryption)
│   │       │   └── ai.ts        # Multi-provider AI wrapper (OpenAI + Anthropic)
│   │       └── lib/
│   │           ├── db.ts     # Prisma client singleton
│   │           ├── redis.ts  # Redis + BullMQ connection
│   │           ├── jwt.ts    # Sign/verify JWT helpers
│   │           └── crypto.ts # AES-256-GCM encrypt/decrypt for settings
│   │
│   └── web/                  # Preact frontend
│       ├── index.html
│       ├── vite.config.ts    # Preact plugin + API proxy
│       └── src/
│           ├── main.tsx      # Entry point
│           ├── app.tsx       # Router (public + admin routes)
│           ├── pages/
│           │   ├── landing/index.tsx  # Public landing page
│           │   ├── login/index.tsx    # Login / register form
│           │   └── admin/
│           │       ├── layout.tsx     # Sidebar + header shell
│           │       ├── dashboard.tsx  # Stats overview
│           │       ├── users.tsx      # User management table
│           │       ├── items.tsx      # Example CRUD page
│           │       ├── settings.tsx   # AI provider config (keys, models, limits)
│           │       └── ai-chat.tsx    # Streaming AI chat interface
│           ├── components/
│           │   ├── ui/               # Button, Input, Card
│           │   └── guards/
│           │       └── auth-guard.tsx # Redirects if not logged in
│           ├── hooks/
│           │   ├── use-auth.ts       # Auth context + login/logout/register
│           │   └── use-api.ts        # Generic data-fetching hook
│           ├── lib/
│           │   └── api.ts            # Fetch wrapper with JWT handling
│           └── styles/
│               └── global.css        # All styles (vanilla CSS)
```

---

## API Endpoints

All API routes are namespaced under `/api`. In development, Vite proxies `/api` requests to the backend automatically.

### Auth (public)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Create account — returns JWT + user |
| `POST` | `/api/auth/login` | Login — returns JWT + user |
| `GET` | `/api/auth/me` | Get current user (requires JWT) |

**Login example:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "admin123"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": 1, "email": "admin@example.com", "name": "Admin", "role": "admin" }
  }
}
```

### Admin (requires JWT + admin role)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/stats` | Dashboard stats (user count, item count, recent users) |
| `GET` | `/api/admin/users` | List users (paginated: `?page=1&pageSize=20`) |
| `GET` | `/api/admin/users/:id` | Get single user |
| `DELETE` | `/api/admin/users/:id` | Delete user |
| `GET` | `/api/admin/items` | List items (paginated) |
| `POST` | `/api/admin/items` | Create item (`{ "title": "...", "description": "..." }`) |
| `DELETE` | `/api/admin/items/:id` | Delete item |

**Authenticated request example:**
```bash
curl http://localhost:3000/api/admin/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### AI (requires JWT)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/ai/providers` | Available AI providers + current defaults |
| `POST` | `/api/ai/chat` | Non-streaming AI completion |
| `POST` | `/api/ai/stream` | Streaming AI completion (SSE) |
| `GET` | `/api/ai/history` | Chat history for current user |

**Streaming chat example:**
```bash
curl -N -X POST http://localhost:3000/api/ai/stream \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"messages": [{"role": "user", "content": "Hello!"}]}'
```

**Non-streaming chat example:**
```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"messages": [{"role": "user", "content": "Hello!"}], "maxTokens": 500}'
```

### Settings (requires JWT + admin role)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/settings` | Get all settings (encrypted values masked) |
| `PUT` | `/api/settings` | Upsert a setting (`{ "key": "...", "value": "...", "encrypted": true }`) |
| `DELETE` | `/api/settings/:key` | Delete a setting |

### Public (no auth)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/public/health` | Health check (`{ "status": "ok" }`) |
| `GET` | `/api/public/stats` | Public-safe stats for landing page |

### Workers (requires API key)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/workers/trigger` | Trigger a background job |
| `GET` | `/api/workers/status` | Queue health (job counts) |

**Trigger a job:**
```bash
curl -X POST http://localhost:3000/api/workers/trigger \
  -H "Content-Type: application/json" \
  -H "x-api-key: change-me-to-a-random-api-key" \
  -d '{"jobName": "email", "data": {"to": "user@example.com", "subject": "Hello"}}'
```

**Available jobs:** `email`, `cleanup` (add more in `apps/api/src/workers/queue.ts`)

---

## How Things Work

### Auth Flow
1. User calls `POST /auth/login` with email + password
2. API verifies password with bcrypt, returns a JWT token
3. Frontend stores JWT in localStorage via the `api` client
4. All subsequent requests include `Authorization: Bearer <token>`
5. `authMiddleware` on protected routes verifies the token and sets `c.get("user")`
6. `requireRole("admin")` checks the user's role for admin-only routes

### Worker Flow
1. A job is added to a BullMQ queue (via code or HTTP trigger)
2. Redis persists the job until a worker picks it up
3. The worker processes the job with automatic retries (3 attempts, exponential backoff)
4. Failed jobs are logged; completed jobs return results

### Frontend Proxy
In development, Vite proxies all `/api/*` requests to `localhost:3000`. This means the frontend calls the API without CORS issues and without needing a separate API base URL.

### AI System
1. Admin configures API keys via **Settings** page (stored AES-256-GCM encrypted in DB, key derived from `JWT_SECRET`)
2. Supported providers: **OpenAI** and **Anthropic** — set a default provider and model in settings
3. Both admin and user roles can use AI chat, with separate rate limits per role (configurable)
4. The chat page at `/admin/ai` streams responses via SSE for real-time output
5. All conversations are saved to the `ai_chats` table with token usage tracking
6. The AI service (`services/ai.ts`) provides `complete()` for non-streaming and `stream()` for streaming — use them anywhere in your backend code

**AI Settings Keys:**
| Key | Description | Default |
|-----|-------------|---------|
| `openai_api_key` | OpenAI API key | — |
| `anthropic_api_key` | Anthropic API key | — |
| `ai_default_provider` | Default provider (`openai` or `anthropic`) | `openai` |
| `openai_model` | Default OpenAI model | `gpt-4o-mini` |
| `anthropic_model` | Default Anthropic model | `claude-sonnet-4-5-20250929` |
| `ai_system_prompt` | Default system prompt for AI chats | `You are a helpful assistant.` |
| `ai_rate_limit_admin` | Max requests/hour for admins | `100` |
| `ai_rate_limit_user` | Max requests/hour for users | `20` |

---

## Common Recipes

### Add a New Database Model

1. Edit `apps/api/prisma/schema.prisma`:
   ```prisma
   model Post {
     id        Int      @id @default(autoincrement())
     title     String
     body      String   @db.Text
     userId    Int      @map("user_id")
     createdAt DateTime @default(now()) @map("created_at")
     user      User     @relation(fields: [userId], references: [id])
     @@map("posts")
   }
   ```
2. Run `pnpm db:migrate`
3. Create `apps/api/src/routes/posts.ts`
4. Mount it in `apps/api/src/index.ts`: `api.route("/posts", postRoutes)` (inside the `/api` namespace)

### Add a New Background Job

1. Add a queue in `apps/api/src/workers/queue.ts`:
   ```ts
   export const webhookQueue = new Queue("webhook", { connection: bullConnection });
   ```
2. Add it to the `queues` map in the same file
3. Add a processor in `apps/api/src/workers/processor.ts`:
   ```ts
   const webhookWorker = new Worker("webhook", async (job) => {
     // your logic here
   }, { connection: bullConnection });
   ```

### Add a New Admin Page

1. Create `apps/web/src/pages/admin/posts.tsx`
2. Add route in `apps/web/src/app.tsx`:
   ```tsx
   <Route path="/admin/posts">
     <AdminPage component={PostsPage} />
   </Route>
   ```
3. Add nav item in `apps/web/src/pages/admin/layout.tsx`

### Use AI in Your Own Routes

```ts
import { aiService } from "../services/ai.js";

// Non-streaming
const result = await aiService.complete({
  messages: [
    { role: "system", content: "You summarize text concisely." },
    { role: "user", content: "Summarize this article: ..." },
  ],
  maxTokens: 500,
});
console.log(result.content);

// Streaming
const stream = await aiService.stream({
  messages: [{ role: "user", content: "Write a poem" }],
  provider: "anthropic",  // override default
  model: "claude-sonnet-4-5-20250929",
});
for await (const chunk of stream) {
  process.stdout.write(chunk);
}
```

### Connect to the Database Directly

```bash
# Via Prisma Studio (visual editor)
pnpm db:studio

# Via MySQL CLI
docker compose exec db mysql -u kickstart -pkickstart kickstart
```

---

## Docker

### Dev Mode (just MySQL + Redis, you run the app locally)
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

### Production Mode (everything containerized)
```bash
docker compose up --build
```

### Docker Services

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `db` | mysql:8 | 3306 | MySQL database |
| `redis` | redis:7-alpine | 6379 | Job queue + caching |
| `api` | Node 20 Alpine | 3000 | Hono API server |
| `web` | Nginx Alpine | 80 | Static frontend |

### Useful Docker Commands

```bash
docker compose logs db          # MySQL logs
docker compose logs redis       # Redis logs
docker compose exec db mysql -u kickstart -pkickstart kickstart  # MySQL shell
docker compose exec redis redis-cli  # Redis shell
```

---

## Troubleshooting

**`pnpm bootstrap` hangs at "Installing dependencies"**
Your lockfile may be missing. Run `pnpm install` manually first, then retry.

**Prisma says "Environment variable not found: DATABASE_URL"**
Make sure `.env` exists at the project root. Run `cp .env.example .env`.

**Prisma can't create shadow database**
The MySQL user needs `GRANT ALL` privileges. Run `pnpm nuke && pnpm bootstrap` to recreate the container with the correct init script.

**Port 3306 already in use**
Another MySQL instance is running. Stop it or change the port in `.env` and `docker-compose.yml`.

**Node version warning**
The template targets Node >= 20. If you're on 18, things still work but you'll see warnings. Consider using `nvm use 20`.
