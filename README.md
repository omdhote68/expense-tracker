# Expense Tracker

A full-stack personal expense tracker: log spending, filter and search it, and see where your money goes.

| Layer    | Stack |
|----------|-------|
| Frontend | React 18, Vite, React Router (no UI/chart libraries: charts are hand-built SVG) |
| Backend  | Spring Boot 3.3, Spring Security (stateless JWT), Spring Data JPA, Bean Validation |
| Database | PostgreSQL (H2 in-memory for tests) |

## Features

- Register / log in with JWT auth (BCrypt-hashed passwords, generic login errors)
- Add, edit, delete expenses, each with title, amount, category, date and optional note
- Search by title, filter by category and date range, paginated list
- Dashboard: this month vs last month, all-time total, top category, category donut, 6-month trend
- Money stored as exact decimals (`NUMERIC(12,2)`), never floating point
- Every query is scoped to the logged-in user; other users' records return 404
- Responsive layout (tables become cards on phones), dark mode, keyboard-accessible dialogs
- Consistent JSON errors with per-field validation messages

## Project layout

```
expense-tracker/
├── backend/             Spring Boot API (port 5000)
├── frontend/            React app (dev port 5173)
├── docker-compose.yml   Postgres + API + web, one command
└── .env.example         Required settings
```

## Quick start with Docker

```bash
cp .env.example .env          # then edit: set DB_PASSWORD and JWT_SECRET
docker compose up --build
```

Open <http://localhost:8080>. The API is also on <http://localhost:5000>.

## Deploy to Vercel and Render

This project includes a Render Blueprint for the API and PostgreSQL database,
and a Vercel SPA rewrite configuration for the frontend.

**Render API and database**

1. In Render, create a new Blueprint from this GitHub repository and select
   `render.yaml`.
2. Set `CORS_ORIGINS` to the Vercel production URL when prompted. You can update
   it in the API service's environment settings after deploying the frontend.
3. Deploy the Blueprint. Render generates `JWT_SECRET` and connects the API to
   PostgreSQL automatically. The API health check is
   `/actuator/health`.

**Vercel frontend**

1. Import the same GitHub repository into Vercel and set the project root
   directory to `frontend`.
2. Set `VITE_API_URL` to `https://<your-render-api>.onrender.com/api` and
   `VITE_CURRENCY` to the currency to display (for example, `USD`).
3. Deploy the project, then ensure Render's `CORS_ORIGINS` contains the exact
   Vercel production origin (for example, `https://your-project.vercel.app`).

The included Render Blueprint uses free services for a demo. Free Render
PostgreSQL databases expire after 30 days, and free web services may spin down
when idle. Do not use this configuration for persistent production data; select
a paid database plan before storing important expenses.

## Run locally without Docker

You need Java 17+, Node 18+ and a PostgreSQL database.

**1. Backend**

```bash
cd backend
export DB_URL=jdbc:postgresql://localhost:5432/expense_tracker
export DB_USERNAME=expense
export DB_PASSWORD=your-password
export JWT_SECRET="$(openssl rand -base64 48)"
./mvnw spring-boot:run
```

The app refuses to start if `JWT_SECRET` is missing or shorter than 32 characters.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` to `localhost:5000`, so no CORS setup is needed in development.

## Configuration

| Variable | Where | Default | Purpose |
|----------|-------|---------|---------|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | backend | local Postgres | Database connection |
| `JWT_SECRET` | backend | **none (required)** | Token signing key, 32+ chars |
| `JWT_EXPIRATION_MS` | backend | `86400000` (24 h) | Token lifetime |
| `CORS_ORIGINS` | backend | `localhost:5173,3000` | Comma-separated allowed browser origins (only needed when the frontend is on a different origin than the API) |
| `DDL_AUTO` | backend | `update` | Hibernate schema mode; use `validate` + migrations in production |
| `VITE_API_URL` | frontend | `/api` | API base URL if not same-origin |
| `VITE_CURRENCY` | frontend | `USD` | Currency code for display (`INR`, `EUR`, ...) |

## API reference

All endpoints except register/login need `Authorization: Bearer <token>`.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | `{username, email, password}` → `201 {token, userId, username, email}` |
| POST | `/api/auth/login` | `{email, password}` → `{token, userId, username, email}` |
| GET | `/api/auth/me` | Current user |
| GET | `/api/expenses` | Query: `category`, `from`, `to` (yyyy-MM-dd), `q`, `page`, `size` (max 100). Returns `{content, page, size, totalElements, totalPages}` |
| POST | `/api/expenses` | `{title, amount, category, date?, note?}` → `201` |
| GET | `/api/expenses/{id}` | One expense |
| PUT | `/api/expenses/{id}` | Replace an expense |
| DELETE | `/api/expenses/{id}` | `204` |
| GET | `/api/expenses/categories` | Distinct categories used by you |
| GET | `/api/expenses/analytics` | Totals, category breakdown, last-6-months trend |
| GET | `/actuator/health` | Health check (public) |

Errors look like `{"timestamp", "status", "message", "fieldErrors": {"amount": "..."}}`.

## Tests

```bash
cd backend && ./mvnw test
```

Integration tests run against in-memory H2 and cover auth, validation, CRUD, user isolation, filtering/pagination and analytics.

## Notes for production

- Keep secrets in environment variables or a secret manager, never in the repo.
- Terminate TLS in front of the app (the JWT is a bearer token).
- Switch `DDL_AUTO` to `validate` and manage schema with Flyway or Liquibase.
- Tokens are stored in `localStorage`; this is simple but readable by any script on the page, so keep dependencies minimal and consider httpOnly cookies if you extend the app.

## Upgrading from the earlier version

The data model changed: `amount` is now `NUMERIC(12,2)` (was `double`), `date` is a calendar date stored in `expense_date` (was a timestamp), and expenses gained an optional `note`. Hibernate's `update` mode cannot convert existing columns, so **start with a fresh database** (the Docker setup does this automatically).
