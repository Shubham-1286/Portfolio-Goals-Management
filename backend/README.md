# Backend Setup Guide

This backend uses Flask and MySQL to power the Portfolio and Goals Management application.

## Files

- `backend/app_mysql.py` — Flask API implementation
- `backend/database.py` — MySQL connection and initialization helper
- `backend/schema.sql` — database schema and sample asset data
- `backend/setup_db.py` — helper script to initialize the database
- `backend/requirements.txt` — Python dependencies
- `backend/.env` — local backend configuration

## Requirements

- Python 3.8+
- MySQL 8+ or compatible database server
- `pip` package manager

## Setup

1. Open a terminal in `backend/`.
2. Create a virtual environment:
   ```powershell
   python -m venv venv
   ```
3. Activate the virtual environment:
   ```powershell
   venv\Scripts\activate
   ```
4. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

## Environment configuration

Edit `backend/.env` with your local MySQL credentials:

```env
JWT_SECRET_KEY=your-secret-key-change-this-in-production
FLASK_ENV=development
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=portfolio_db
DB_PORT=3306
```

## Initialize the database

Run:

```powershell
python setup_db.py
```

This script will create the database if it does not exist, create the required tables, and seed sample assets.

## Run the backend

Start the Flask API server:

```powershell
python app_mysql.py
```

The backend will be available at `http://localhost:5000/api`.

## Useful API endpoints

- `GET /api/assets`
- `GET /api/portfolios`
- `POST /api/portfolios`
- `GET /api/transactions`
- `POST /api/transactions`
- `GET /api/goals`
- `POST /api/goals`
- `GET /api/allocations`

## Database tables

The schema supports the following tables:

- **users** — User accounts with authentication
- **assets** — Reference asset data (stocks, ETFs, crypto)
- **portfolios** — User portfolios to organize holdings
- **transactions** — Buy/sell transaction history
- **goals** — Financial goals with target amounts and dates
- **holdings** — Current position summary per asset per portfolio
- **allocations** — Goal allocation percentages to holdings

For the complete schema definition, see [backend/schema.sql](schema.sql).

## Troubleshooting

- If MySQL cannot connect, verify the host, user, password, and port in `backend/.env`.
- If a table is missing, rerun `python setup_db.py`.
- If dependencies are missing, rerun `pip install -r requirements.txt`.

## Notes

Do not commit `backend/.env` with production credentials. Keep this file local and private.
