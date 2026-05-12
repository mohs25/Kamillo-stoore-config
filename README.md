# Local Enterprise ERP

Production-oriented offline/LAN ERP built with React, Vite, TailwindCSS, Express, and SQLite.

The system runs locally, stores data in a persistent SQLite database, exposes a secure REST API, and serves the built frontend from the same Express server on `0.0.0.0:3000` for localhost and LAN access.

## Features

- JWT authentication with bcrypt password hashing
- Admin and employee roles with protected API routes
- Employee account management and password reset
- Product catalog with SKU, barcode, image upload, stock alerts, and 3 pricing tiers
- Customer records with searchable contact details and history
- Sales POS with automatic pricing, discounts, invoice data, and stock deduction
- Return workflow that restores inventory and preserves audit logs
- Delivery orders with status tracking and stock-aware transitions
- Inventory movement ledger and manual admin adjustments
- Dashboard statistics, charts, recent activity, low stock, and top products
- Reports with CSV and JSON export
- Settings for company name, logo path, theme, language, currency, and backup flag
- Local SQLite backup creation and restore request workflow
- RTL-ready frontend architecture for English and Arabic
- Build output can be served by Express for future Electron wrapping

## Project Structure

```text
backend/
  config/          environment configuration
  controllers/     request handlers
  database/        SQLite connection and schema initialization
  middleware/      auth, validation, upload, error handling
  routes/          REST API routes
  services/        business logic and transactions
  uploads/         local product images
  backups/         local database backups
frontend/
  src/components/  reusable UI primitives
  src/context/     auth and toast providers
  src/layouts/     app shell
  src/pages/       ERP modules
  src/services/    Axios API clients
docs/              implementation notes and API map
```

## Setup

```bash
npm install
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run init:db --prefix backend
npm run build --prefix frontend
npm start --prefix backend
```

Open [http://localhost:3000](http://localhost:3000).

Default local admin:

```text
username: erp_admin
password: Erp@2024Admin!
```

Change `SEED_ADMIN_PASSWORD` and `JWT_SECRET` in `backend/.env` before real use.

## Development

Run backend and frontend dev servers together:

```bash
npm run dev
```

- Backend API: [http://localhost:3000/api](http://localhost:3000/api)
- Frontend dev server: [http://localhost:5173](http://localhost:5173)

For LAN access, keep `HOST=0.0.0.0` in `backend/.env`, build the frontend, start the backend, then open:

```text
http://YOUR-LAN-IP:3000
```

## Data

The default database file is:

```text
backend/database/erp.sqlite
```

It is intentionally ignored by git. Schema initialization runs automatically on server startup and can also be run manually with:

```bash
npm run init:db --prefix backend
```

## Backups

Admin users can create database backups from the UI or via:

```http
POST /api/backups
```

Backups are saved under:

```text
backend/backups/
```

Restore requests are recorded as marker files. To apply a restore safely, stop the server, copy the selected backup over `backend/database/erp.sqlite`, then restart the server.

## Security Notes

- Passwords are hashed with bcrypt.
- API access uses JWT bearer tokens.
- Routes enforce role authorization.
- SQLite writes use prepared statements and transactions.
- Request payloads are validated with Zod.
- Centralized error handling avoids leaking stack traces.
- Product image uploads are type and size limited.

## Electron Readiness

The frontend is a static Vite build served by Express, and the backend has no cloud dependency. An Electron wrapper can later start the Express process locally and load `http://localhost:3000`.
