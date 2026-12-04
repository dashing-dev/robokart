# Robokart integration preview

This combines the supplied backend and frontend ZIPs and applies the frontend-side contract fixes listed in `backend/INTEGRATION_AUDIT.md`.

Read `backend/INTEGRATION_AUDIT.md` before running or deploying. This is not a fully complete production integration: multiple frontend features still have no backend routes, and payment screens/customer registration UI are unfinished.

## Local development

1. Start PostgreSQL and create a database/user matching the backend `.env`.
2. In `backend/`, create `.env` from `.env.example`, install `requirements.txt`, generate and commit migrations for custom apps, then run migrations and the Django server.
3. In `frontend/`, create `.env.local` from `.env.example`, install dependencies using npm/pnpm, then run the Next.js dev server.
4. Use `http://localhost:3000` for the frontend and `http://localhost:8000` for Django. Keep both origins in the backend CORS and CSRF trusted-origin settings.
5. Verify `GET http://localhost:8000/api/v1/health/`, then login, account reads and a test checkout against a non-production database.

Never commit `.env`, credentials, database dumps, customer data or payment screenshots.
