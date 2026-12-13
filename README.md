# UniBridge

UniBridge is a C++17, Crow, and PostgreSQL university platform.

## Prerequisites

- Ubuntu/Debian: `build-essential cmake libpq-dev libssl-dev libcrypt-dev`
- Crow and nlohmann-json CMake packages
- PostgreSQL

## Configure

```bash
cp .env.example .env
# Set the database credentials and a strong JWT_SECRET in .env.
set -a
. ./.env
set +a
```

Create the database and role, then apply migrations:

```bash
sudo -u postgres createdb unibridge_db
sudo -u postgres createuser unibridge_user
PGPASSWORD="$DB_PASSWORD" psql --no-password -X -v ON_ERROR_STOP=1 \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -f backend/migrations/001_init.sql
```

The demo seed is development-only, additive, and requires a database backup.
Follow [backend/seeds/README.md](backend/seeds/README.md) for the documented
accounts, backup command, explicit seed opt-in, and verification steps.

## Build and run

```bash
cmake -S . -B build
cmake --build build -j2
JWT_SECRET='replace-with-a-long-random-secret' ./build/backend/unibridge_api
```

The API listens on `APP_PORT` (default `18080`). Check it with:

```bash
curl http://127.0.0.1:18080/api/health
curl http://127.0.0.1:18080/api/v1/health
```

Serve the frontend separately:

```bash
cd frontend
python3 -m http.server 5500
```

On localhost, the frontend automatically targets `http://127.0.0.1:18080`,
including when the development page is opened as `http://0.0.0.0:5500`.
For a deployed frontend, define `window.UNIBRIDGE_API_BASE_URL` before its
application modules load. Set `APP_ENV=production` and configure only trusted
frontend origins in the backend's comma-separated `CORS_ORIGINS`.
