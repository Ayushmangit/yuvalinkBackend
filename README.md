# YuvaLink Backend (`yuvalinkBackend`)

REST API and PostgreSQL persistence layer for **YuvaLink** — a real-time disaster monitoring, geo-crisis mapping, and volunteer coordination platform built with **AdonisJS v6 (TypeScript)** and **Lucid ORM**.

---

## Tech Stack

- **Framework:** AdonisJS v6 (`@adonisjs/core`, TypeScript)
- **Database & ORM:** PostgreSQL + `@adonisjs/lucid`
- **Authentication:** `@adonisjs/auth` (Database Access Tokens + `scrypt` password hashing)
- **Authorization:** Custom `admin` RBAC middleware (`app/middleware/admin_middleware.ts`)
- **CORS:** `@adonisjs/cors` (supports `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`)

---

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** >= 14
- **npm**

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your local PostgreSQL credentials:
   ```env
   NODE_ENV=development
   PORT=3333
   HOST=0.0.0.0
   LOG_LEVEL=info
   APP_KEY=

   DB_CONNECTION=pg
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_DATABASE=adonis_auth_db
   ```

3. **Generate app key & create database:**
   ```bash
   node ace generate:key
   createdb adonis_auth_db
   ```

4. **Run migrations:**
   ```bash
   node ace migration:run
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   The API listens on `http://127.0.0.1:3333`.

6. **Typecheck:**
   ```bash
   npm run typecheck
   ```

---

## Database Schema (7 Tables / 8 Migrations)

| Table | Purpose | Key Constraints |
| :--- | :--- | :--- |
| `users` | Admins & volunteers (`role`, `status`, `verification`, `tier`, `city`, `skills`, `active_tasks`, `decline_count`, `latitude`, `longitude`) | `email` unique |
| `auth_access_tokens` | Stateless Bearer API tokens | FK `tokenable_id` → `users.id` (`CASCADE`) |
| `incidents` | Active & resolved emergencies (`name`, `city`, `description`, `severity`, `status`, `latitude`, `longitude`, `resolved_at`) | `UNIQUE(name, city)` |
| `tasks` | Field tasks generated per incident (`title`, `supervisor`, `incident_id`, `start_time`) | FK `incident_id` → `incidents.id` (`CASCADE`) |
| `task_assignments` | Volunteer mission responses & checkpoints (`status`, `progress_stage`, `notes`) | `UNIQUE(task_id, user_id)` |
| `assigned_volunteers` | Active volunteer-to-incident deployments | `UNIQUE(incident_id, volunteer_id)` |
| `messages` | Per-incident command chat messages (`sender_name`, `sender_role`, `body`, `is_urgent`) | FK `incident_id`, `user_id` (`CASCADE`) |

---

## REST API Endpoints

### Auth, Verification & Profile (`/auth`)
| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new volunteer (auto-resolves city coordinates) |
| `POST` | `/auth/login` | Public | Authenticate via email & password; returns Bearer token |
| `GET` | `/auth/me` | `auth` | Get authenticated user's profile & stats |
| `POST` | `/auth/logout` | `auth` | Logout authenticated user |
| `PATCH` | `/auth/availability` | `auth` | Toggle volunteer status (`active` / `inactive`) |
| `PATCH` | `/auth/onboarding` | `auth` | Save GPS coordinates & onboarding details |
| `GET` | `/auth/activity` | `auth` | Fetch volunteer's real task assignment history |
| `GET` | `/auth/` | `auth` + `admin` | List all users with resolved coordinates |
| `GET` | `/auth/pending-volunteers` | `auth` + `admin` | List unverified volunteers awaiting approval |
| `PATCH` | `/auth/volunteers/:id/verify` | `auth` + `admin` | Approve volunteer & assign Tier (`1`, `2`, `3`) |

### Disaster News & Incidents
| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/news` | `auth` | Cached NewsAPI proxy (10-min TTL) with fallback alerts |
| `GET` | `/incidents` | `auth` | List active incidents (supports `?includeResolved=true`) |
| `POST` | `/incidents` | `auth` + `admin` | Activate or manually create an incident + linked task (`409` on duplicate) |
| `PATCH` | `/incidents/:id/resolve` | `auth` + `admin` | Mark an incident as resolved (`status = false`) |
| `GET` | `/incidents/:id/messages` | `auth` | Fetch incident chat room messages |
| `POST` | `/incidents/:id/messages` | `auth` | Post a chat message (supports `isUrgent` flag) |

### Volunteer Missions & Dispatch
| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/tasks/pending` | `auth` | Get active missions matching volunteer's city or direct assignment |
| `POST` | `/tasks/pending/accept` | `auth` | Accept a mission & add volunteer to `assigned_volunteers` |
| `POST` | `/tasks/pending/decline` | `auth` | Decline a mission (enforces persistent max limit of 3 declines) |
| `PATCH` | `/tasks/:id/progress` | `auth` | Update checkpoint (`Accepted`, `En Route`, `On Site`, `Completed`) + notes |
| `GET` | `/tasks/assigned-volunteers` | `auth` | List deployed volunteers across incidents |
| `POST` | `/tasks/assigned-volunteers` | `auth` + `admin` | Directly assign a volunteer to an incident |
| `DELETE` | `/tasks/assigned-volunteers/:id` | `auth` + `admin` | Unassign a volunteer from an incident |
| `GET/POST/PATCH/DELETE` | `/admin/tasks` | `auth` + `admin` | Admin task CRUD endpoints |

---

## Project Structure

```text
yuvalinkBackend/
├── app/
│   ├── controllers/        # auth, incidents, tasks, assigned_volunteers, messages, news, task_cruds
│   ├── middleware/         # auth_middleware, admin_middleware, container_bindings, force_json
│   ├── models/             # User, Incident, Task, TaskAssignment, AssignedVolunteer, Message
│   └── services/           # geo_helper.ts (city coordinate resolution + Nominatim fallback)
├── config/                 # app, auth, bodyparser, cors, database, hash, logger
├── database/migrations/    # 8 versioned PostgreSQL migrations
└── start/                  # env.ts, kernel.ts, routes.ts
```
