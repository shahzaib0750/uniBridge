# UniBridge development database seed

The existing database convention keeps the seed SQL beside its schema migration:
[../migrations/seed.sql](../migrations/seed.sql). It is additive and idempotent.
It uses the live schema's natural keys and unique constraints, a transaction-level
advisory lock, and inserts no persistent schema objects. Existing rows are not
updated or deleted. The script prints each table's pre-seed count, post-seed
count, and inserted-row delta before committing.

The live schema uses `VARCHAR` values rather than enums or `CHECK` constraints
for roles and statuses. Foreign keys and unique constraints are enforced by
PostgreSQL. `academic_programs`, events, opportunities, posts, comments,
notifications, reports, and activity logs do not all have natural-key unique
constraints; the seed checks stable keys before inserting and serializes seed
runs with an advisory transaction lock.

## Development-only demo accounts

All seeded accounts use this local-only password:

```text
UniBridgeDemo#2026
```

- Administrator: `admin@unibridge.example.com`
- Students: `student1@unibridge.example.com` through `student15@unibridge.example.com`
- Mentors: `mentor1@unibridge.example.com` through `mentor5@unibridge.example.com`

The password is stored only as a bcrypt `$2b$` hash with cost 12. The hash format
was checked against the backend's `crypt_r` verification implementation. The
seed does not store plaintext passwords or create refresh-token rows.

These credentials are strictly for a local development database. Never reuse
them in production. Existing accounts with matching email addresses are left
untouched, including their passwords; therefore, the documented password is
guaranteed only for accounts inserted by this seed. Review the printed insert
deltas before relying on a demo login.

## Backup, seed, and verify

Configure `.env` from the repository's `.env.example` first. Set a valid
development `DB_PASSWORD` and keep `APP_ENV=development`. Run these commands
from the repository root in Bash; do not enable shell tracing (`set -x`), which
could expose environment values in logs.

```bash
set +x
set -a
. ./.env
set +a

if [ "${APP_ENV:-development}" != "development" ]; then
  echo "Refusing to seed a non-development environment." >&2
  exit 1
fi
: "${DB_PASSWORD:?Set DB_PASSWORD in .env before continuing}"

umask 077
backup_file="$(mktemp "${HOME}/unibridge_db_pre_seed_XXXXXX.dump")"
PGPASSWORD="$DB_PASSWORD" pg_dump --no-password --format=custom \
  --host="$DB_HOST" --port="$DB_PORT" --username="$DB_USER" \
  --dbname="$DB_NAME" --file="$backup_file"

PGPASSWORD="$DB_PASSWORD" psql --no-password -X \
  --set=ON_ERROR_STOP=1 --set=unibridge_demo_seed=1 \
  --host="$DB_HOST" --port="$DB_PORT" --username="$DB_USER" \
  --dbname="$DB_NAME" --file=backend/migrations/seed.sql

PGPASSWORD="$DB_PASSWORD" psql --no-password -X --set=ON_ERROR_STOP=1 \
  --host="$DB_HOST" --port="$DB_PORT" --username="$DB_USER" \
  --dbname="$DB_NAME" --file=backend/migrations/verify_seed.sql
```

The backup is created in the home directory with owner-only permissions; keep
it outside source control. The seed requires the explicit
`unibridge_demo_seed=1` psql variable and aborts on SQL errors. An error before
`COMMIT` rolls the transaction back. Do not remove the opt-in or run this seed
against production.

The seed does not touch `refresh_tokens`. The database inspected before this
seed already had operational refresh-token rows; they must remain intact. No
fake active token is inserted or revoked.

## Data created

On an otherwise empty demo database, the seed defines one fictional university,
six departments and academic programs, one admin, 15 student accounts and
profiles, five mentor accounts and profiles, 12 mentorship requests and seven
sessions, 10 events with 50 registrations, 15 opportunities with 75
applications, eight forum categories, 25 posts, 40 comments, 71 likes, 37
notifications, three development-labelled moderation reports, and three
development-labelled admin activity entries. Existing `General`, `Academics`,
and `Career` categories are preserved; the eight new categories are added.

Counts may be lower when natural-key records already exist. The seed's
pre/post/delta report is authoritative for the database it runs against.

## Existing API coverage

The current backend exposes routes for students, events and registrations,
opportunities and applications, mentorship requests, forum categories/posts/
comments, notifications, and university/department data. This seed does not
change API contracts. The inspected backend does not expose read/write routes
for academic programs, mentor profiles, mentorship sessions, post likes,
reports, or admin activity logs; those records can be verified in PostgreSQL
but are not currently available through dedicated API endpoints.
