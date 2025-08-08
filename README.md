# Splitwise Modern (SQL + React)

A modern Splitwise-style expense tracking app with a SQL-backed Node.js/Express API and a React + Vite frontend. Users can authenticate, create groups, add members, add expenses with equal or custom splits, and view per-group balances. Designed to run full-stack on a single port with the frontend served by Express.

## Features
- Authentication (JWT): register, login, protected routes
- Groups: create, list, view members, add members by email/id
- Expenses: create with equal or custom split; list by group
- Balances: per-group net balance per user
- SQL database via Sequelize
  - SQLite by default (file stored under `data/`)
  - Optional MySQL support via env vars
- React + Vite + Material UI UI
- Single-port deployment: Express serves both API (`/api`) and static frontend (`/client/dist`)

## Tech Stack
- Backend: Node.js, Express, Sequelize, JWT, bcrypt
- Database: SQLite (default), MySQL (optional)
- Frontend: React, Vite, Material UI, React Router, Axios

## Getting Started

### 1) Install dependencies
In the project root:

```bash
npm install
```

Then install frontend deps:

```bash
cd client && npm install
```

### 2) Configure environment
Create and edit `.env` in the project root (already added with sane defaults):

```bash
# Security
JWT_SECRET=change_me_in_production

# DB selection: sqlite | mysql
DB_DIALECT=sqlite

# SQLite file location (used when DB_DIALECT=sqlite)
SQLITE_FILE=./data/database.sqlite

# MySQL config (used when DB_DIALECT=mysql)
# DB_HOST=127.0.0.1
# DB_PORT=3306
# DB_NAME=splitwise
# DB_USER=root
# DB_PASSWORD=
```

### 3) Build frontend

```bash
npm run build:client
```

### 4) Run the server

```bash
npm start
```

- API base: `http://localhost:5000/api`
- UI: `http://localhost:5000/`

Health check: `GET /api/health`

## Scripts
- `npm run dev` — runs server with nodemon
- `npm run client` — runs Vite dev server (dev-only)
- `npm run dev:full` — runs API and Vite dev server concurrently
- `npm run build:client` — builds the React app to `client/dist`
- `npm start` — starts Express (serves `/api` and static frontend)

## API Overview (brief)

- Auth
  - `POST /api/auth/register` — { name, email, password } → { token, user }
  - `POST /api/auth/login` — { email, password } → { token, user }
- Users
  - `GET /api/users/me` — current user profile
  - `GET /api/users` — list users
- Groups
  - `POST /api/groups` — { name, memberIds?, memberEmails?[] }
  - `GET /api/groups` — list my groups
  - `GET /api/groups/:id` — details with members
  - `POST /api/groups/:id/members` — { userId? | email? }
  - `GET /api/groups/:id/balances` — net balances per user
- Expenses
  - `POST /api/expenses` — { groupId, description, amount, payerId?, splits?[], participants?[] }
  - `GET /api/expenses?groupId=<id>` — list expenses in group

Notes:
- All protected routes require `Authorization: Bearer <token>`
- For `POST /api/expenses`:
  - Provide `splits: [{ userId, amount }]` for custom splits, or
  - Provide `participants: [userId]` to split equally among a subset (defaults to all group members)

## Project Structure
```
.
├── client/               # React + Vite frontend
│   ├── src/
│   │   ├── pages/        # Login, Dashboard, Group
│   │   ├── App.jsx
│   │   ├── auth.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── theme.js
│   ├── index.html
│   └── vite.config.js
├── db/                   # Sequelize models & init
│   └── index.js
├── middleware/
│   └── auth.js           # JWT auth middleware
├── routes/               # Express routes
│   ├── auth.js
│   ├── users.js
│   ├── groups.js
│   └── expenses.js
├── data/                 # SQLite DB location (gitignored, .gitkeep present)
├── server.js             # Express server (serves API + static frontend)
├── package.json          # Root scripts and backend deps
└── README.md
```

## MySQL Setup (optional)
1. Set `DB_DIALECT=mysql` in `.env`
2. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
3. Start the server — Sequelize will connect and sync the schema

## Security
- Change `JWT_SECRET` in `.env` for production
- Never commit secrets; `.env` is gitignored

## Roadmap
- Advanced splitting UI (modern Splitwise):
  - Equal, Amounts, Percentages, Shares, Adjustments
  - Live validation (sum must equal total; percent 100%)
  - Payer selector
- Settlements and transfer suggestions
- Better error handling and toasts
- Pagination and filtering

## License
This project is provided for educational purposes. Add your preferred license.
