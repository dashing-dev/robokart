# Robokart local development (SQLite)

No PostgreSQL installation or database server is needed locally.

1. Copy `.env.example` to `.env` in this directory.
2. Leave `DATABASE_URL` commented out / unset. Django will create `db.sqlite3` here.
3. Create and activate a virtual environment, then install `requirements.txt`.
4. Run `python manage.py check`.
5. Run `python manage.py makemigrations` only if the project has no committed migrations for its custom apps or after model changes.
6. Run `python manage.py migrate`.
7. Run `python manage.py createsuperuser`.
8. Run `python manage.py runserver`.

The development settings use an in-memory cache, so no `createcachetable` command is needed.

For production, set `DATABASE_URL` to the PostgreSQL connection URL in the cPanel environment.
Do not copy the local SQLite database to production as a substitute for a proper migration/data migration.
