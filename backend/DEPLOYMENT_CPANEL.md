# Deploying the backend on cPanel (draft)

Untested draft: cPanel hosts differ. **First confirm with your host** that the plan includes (a) *Setup Python App* (Passenger) with Python 3.12 (3.10+ may work but 3.12 is what we develop on), (b) **PostgreSQL** (not only MySQL), (c) SSH or terminal access, (d) a subdomain such as `api.<domain>` with an SSL certificate (AutoSSL / Let's Encrypt). If PostgreSQL is not available, tell me before Milestone 3: the design depends on it (row locking for stock/capacity, JSON queries, partial unique indexes) and MySQL is not a drop-in replacement.

## Steps
1. cPanel → **PostgreSQL Databases**: create database, user, grant all privileges. Note the host (often `localhost`), port, names.
2. cPanel → **Setup Python App**: Python version, app root `robokart-backend`, application URL `api.<domain>`, startup file `passenger_wsgi.py`, entry point `application`.
3. Upload the project to the app root (git or zip). Do not upload `.env` through public folders.
4. In the app's terminal (command shown at the top of the Python App page, `source /home/<user>/virtualenv/.../bin/activate`): `pip install -r requirements.txt`.
5. Create `.env` in the app root (never in `public_html`):
   ```
   DJANGO_SETTINGS_MODULE=config.settings.prod
   DJANGO_SECRET_KEY=<long random string>
   DJANGO_ALLOWED_HOSTS=api.<domain>
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DBNAME
   CORS_ALLOWED_ORIGINS=https://www.<domain>
   CSRF_TRUSTED_ORIGINS=https://www.<domain>
   FRONTEND_BASE_URL=https://www.<domain>
   SESSION_COOKIE_DOMAIN=.<domain>
   CSRF_COOKIE_DOMAIN=.<domain>
   SECURE_PROXY_SSL_HEADER=True
   NUM_PROXIES=1
   OPENAPI_PUBLIC=False
   EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend   # plus SMTP settings once chosen
   ```
6. `python manage.py migrate && python manage.py createcachetable && python manage.py collectstatic --noinput && python manage.py init_site_settings && python manage.py createsuperuser`.
7. Static files are served by WhiteNoise. **Uploaded media** (`MEDIA_ROOT`): map `/media/` to a folder served directly by the web server (cPanel: create the folder under the subdomain's document root and point `MEDIA_ROOT` there via env/setting; Passenger will not serve it). Tell me the real path and I'll add the setting.
8. Restart the app from the Python App page after every deploy.

## Notes
- `NUM_PROXIES` must match reality so throttling sees real client IPs; verify with a test request.
- Backups: cPanel Backup Wizard does not always include PostgreSQL; schedule `pg_dump` via cron to a folder outside the web root and copy it off the server.
- Cron for later milestones (stock reservation expiry, unpaid-order cancellation) will be plain `manage.py` commands run by cPanel Cron Jobs; no Celery/Redis needed.
