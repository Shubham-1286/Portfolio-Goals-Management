
# Portfolio and Goals Management

Portfolio and Goals Management is a full-stack application for tracking investment portfolios, recording transactions, managing financial goals, and analyzing allocation performance.

The project includes:
- Frontend: React + Vite + Tailwind-style components
- Backend: Flask API with MySQL database support
- Local development configuration for both frontend and backend

## Repository structure

- `backend/`
  - `app_mysql.py` — Flask backend API implementation
  - `database.py` — MySQL connection and database initialization logic
  - `schema.sql` — MySQL schema and sample assets data
  - `setup_db.py` — script to initialize the database from `.env`
  - `requirements.txt` — Python dependencies
  - `.env` — backend environment variables (local config)
- `src/` — frontend application source code
- `package.json` — frontend dependencies and scripts
- `.env.local` — frontend API endpoint configuration (local, not committed)
- `README.md` — this overview
- `BACKEND_API_SPEC.md` — comprehensive API endpoint documentation
- `ATTRIBUTIONS.md` — library and asset credits
- `LICENSE` — project license
- `.gitignore` — files excluded from version control

## Prerequisites

- Node.js 18+ or compatible runtime
- npm or pnpm
- Python 3.8+ with virtual environment support
- MySQL 8+ (or compatible MySQL/MariaDB server)

## Frontend setup

1. Install dependencies from the project root:
   ```bash
   npm install
   ```
2. Start the frontend:
   ```bash
   npm run dev
   ```
3. Open the app in the browser at `http://localhost:5173`

## Backend setup

1. Change into the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```
3. Install backend dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Review or update `backend/.env` with your local MySQL credentials.
5. Initialize the database:
   ```bash
   python setup_db.py
   ```
6. Run the Flask backend:
   ```bash
   python app_mysql.py
   ```
7. The API will be available at `http://localhost:5000/api`

## Configuration

### Frontend config

The frontend reads the backend base URL from `.env.local`:
```text
VITE_API_URL=http://localhost:5000/api
```

### Backend config

The backend reads environment settings from `backend/.env`:
```text
JWT_SECRET_KEY=your-secret-key-change-this-in-production
FLASK_ENV=development
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=portfolio_db
DB_PORT=3306
```

> Important: Do not commit secrets or production credentials to GitHub. Keep `backend/.env` local and do not share it publicly.

## Current functionality

- User registration and login with JWT
- Portfolio creation and retrieval
- Asset data retrieval (public endpoint)
- Transaction creation and listing
- Goal creation, update, retrieval, and deletion
- Allocation creation and update
- Analytics endpoints for portfolio performance and sector allocation
- Advanced transaction search and CSV export

## Backend endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Portfolios**: `GET /api/portfolios`, `POST /api/portfolios`
- **Assets**: `GET /api/assets` (public)
- **Transactions**: `GET /api/transactions`, `POST /api/transactions`, `GET /api/transactions/advanced-search`
- **Goals**: `GET /api/goals`, `POST /api/goals`, `GET /api/goals/<goal_id>`, `PUT /api/goals/<goal_id>`, `DELETE /api/goals/<goal_id>`, `PUT /api/goals/<goal_id>/status`
- **Allocations**: `GET /api/allocations`, `POST /api/allocations`, `PUT /api/allocations/<allocation_id>`
- **Analytics**: `GET /api/analytics/portfolio-performance`, `GET /api/analytics/top-assets`, `GET /api/analytics/sector-allocation`
- **Export**: `GET /api/export/transactions-csv`

## Database model

The schema supports: `users`, `assets`, `portfolios`, `transactions`, `goals`, `holdings`, `allocations`. See [backend/README.md](backend/README.md#database-tables) for schema details.

## Development guidelines

- Keep frontend and backend configuration separate
- Use `backend/.env` for local secrets (do not commit)
- Use `.env.local` for frontend API configuration
- Install frontend deps with `npm install`, backend with `pip install -r backend/requirements.txt`
- Keep documentation updated when the project changes
- Avoid hardcoding backend URLs in frontend components

## What to test

- Register and log in
- Create portfolios
- Add transactions
- Create and manage goals
- View analytics and allocation summaries
- Verify the backend returns asset, portfolio, transaction, and goal data

## GitHub readiness

- Remove local secrets from `backend/.env` before pushing
- Confirm `.env.local` is safe or add it to `.gitignore`
- Ensure `node_modules/` and `backend/venv/` are in `.gitignore`

## Notes

- The current backend implementation is in `backend/app_mysql.py`
- The database schema is defined in `backend/schema.sql` and loaded by `backend/setup_db.py`
- This project is ready for GitHub upload once local secrets are removed and `backend/.env` is excluded
- For comprehensive API documentation, see [BACKEND_API_SPEC.md](BACKEND_API_SPEC.md)
  