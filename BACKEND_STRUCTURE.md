# UniBridge Backend Structure

This document describes the source code that is present in the UniBridge repository. It is documentation only: it does not add or change any application behavior.

## 1. Project overview

UniBridge is a C++17 web application with two parts:

- **Backend:** A Crow HTTP server in `backend/src/main.cpp`, using libpq for PostgreSQL, nlohmann-json for JSON, and OpenSSL/`crypt` for authentication helpers.
- **Frontend:** Static HTML, CSS, and JavaScript served separately, normally on port `5500`. JavaScript calls the backend on port `18080`.

The backend is organized into one small entry-point file plus focused database, helper, authentication, and feature modules. It retains simple functions and structs rather than introducing a complex framework or inheritance hierarchy.

## 2. Complete repository structure

### Root files

| File or folder | Responsibility and dependencies |
|---|---|
| `CMakeLists.txt` | Top-level CMake project definition. Requires CMake 3.20+, C++17, adds the `backend` subdirectory, enables testing, and defines a curl-based health test. |
| `.env.example` | Example environment variables for host, port, PostgreSQL, JWT, and CORS configuration. It is not loaded by C++ automatically; the README documents exporting it into the shell. |
| `.gitignore` | Tells Git which generated or local files should not be tracked. |
| `README.md` | Build, database setup, seed, run, frontend, and health-check instructions. |
| `BACKEND_STRUCTURE.md` | This source-code documentation file. |
| `backend/` | C++ server, migrations, seed data, and backend build configuration. |
| `frontend/` | Static browser application. It has no C++ dependency at compile time and communicates through HTTP/JSON. |
| `build/` | Generated CMake build tree. It contains objects and `build/backend/unibridge_api`, not hand-written source. It should not be treated as source structure. |

### Backend files

| File | Responsible for | Why it exists | Main dependencies |
|---|---|---|---|
| `backend/CMakeLists.txt` | Finds Crow, PostgreSQL, nlohmann-json, and OpenSSL; builds the modular source files into `unibridge_api`; links `crypt`. | Defines the backend executable and compiler/linker settings. | Backend `.cpp` and `.h` files, CMake package files. |
| `backend/src/main.cpp` | Creates the Crow app, builds database configuration, initializes the database, registers feature routes, and starts the server. | Keeps application startup short and easy to read. | Header/source modules below, Crow, environment variables. |
| `backend/src/database.h`, `backend/src/database.cpp` | PostgreSQL connection object, parameterized queries, startup schema initialization, and database error responses. | Separates libpq lifecycle and schema setup from HTTP routes. | libpq, helpers. |
| `backend/src/helpers.h`, `backend/src/helpers.cpp` | Environment, base64 URL, HMAC, password, JWT, JSON response, request parsing, CORS, and row-conversion helpers. | Provides small shared functions used across feature modules. | Crow, nlohmann-json, libpq, OpenSSL, `crypt`. |
| `backend/src/auth.h`, `backend/src/auth.cpp` | Registers all authentication and legacy auth routes. | Keeps login, registration, logout, refresh, and password-reset placeholder behavior together. | Database and helpers. |
| `backend/src/students.h`, `backend/src/students.cpp` | Registers student profile, student search, and student detail routes. | Keeps student API behavior isolated. | Database and helpers. |
| `backend/src/events.h`, `backend/src/events.cpp` | Registers event, event-detail, event-registration, and event-create routes. | Keeps event operations isolated. | Database and helpers. |
| `backend/src/opportunities.h`, `backend/src/opportunities.cpp` | Registers opportunity and application routes. | Keeps opportunity operations isolated. | Database and helpers. |
| `backend/src/mentorship.h`, `backend/src/mentorship.cpp` | Registers mentorship request routes. | Keeps mentorship operations isolated. | Database and helpers. |
| `backend/src/forum.h`, `backend/src/forum.cpp` | Registers categories, posts, and comment routes. | Keeps forum operations isolated. | Database and helpers. |
| `backend/src/universities.h`, `backend/src/universities.cpp` | Registers university, department, society, and contact routes. | Keeps university information routes isolated. | Database and helpers. |
| `backend/src/notifications.h`, `backend/src/notifications.cpp` | Registers notification list, unread count, and read routes. | Keeps notification behavior isolated. | Database and helpers. |
| `backend/src/admin.h`, `backend/src/admin.cpp` | Registers admin dashboard and user-list routes. | Keeps role-protected admin operations isolated. | Database and helpers. |
| `backend/migrations/001_init.sql` | Creates and indexes all application tables. | Provides the documented, manually applied database schema. | PostgreSQL. `main.cpp` separately contains a startup `CREATE TABLE IF NOT EXISTS` copy of most of this schema. |
| `backend/migrations/seed.sql` | Opt-in, development-only demonstration data. | Adds demo accounts and related records in a transaction with an advisory lock and baseline counts. | PostgreSQL schema, `unibridge_demo_seed=1` psql variable. |
| `backend/migrations/verify_seed.sql` | Read-only seed verification queries. | Checks counts and data consistency for demo data. | Tables created by `001_init.sql` and populated by `seed.sql`. |
| `backend/seeds/README.md` | Safety instructions and documented demo credentials/count expectations. | Explains backup, opt-in, seed, and verification procedures. | `seed.sql`, `verify_seed.sql`, `.env.example`. |

### Generated build folder

The `build/` folder is produced by CMake. Its important generated executable is `build/backend/unibridge_api`. The `CMakeCache.txt`, `Makefile` files, `CMakeFiles/`, `compile_commands.json`, and object/dependency files are build products. There are no hand-written C++ modules in `build/`.

### Frontend JavaScript files

| File | Responsibility |
|---|---|
| `frontend/js/app.js` | Runs shared site-shell initialization after `DOMContentLoaded`. |
| `frontend/js/config/config.js` | Determines the API origin from `window.UNIBRIDGE_API_BASE_URL` or localhost and validates its URL. |
| `frontend/js/services/api.js` | Central `fetch` wrapper, endpoint constants, bearer-token handling, response parsing, error conversion, and refresh-token retry. |
| `frontend/js/services/auth.service.js` | Login, registration, logout, and current-user operations. |
| `frontend/js/services/student.service.js` | Current profile, profile updates, public student search, and student detail requests. |
| `frontend/js/services/event.service.js` | Event list and event detail requests. |
| `frontend/js/services/opportunity.service.js` | Opportunity list requests. |
| `frontend/js/services/mentorship.service.js` | Mentorship request list/create/detail operations. |
| `frontend/js/services/forum.service.js` | Forum post list/create/comment operations. |
| `frontend/js/services/university.service.js` | Department, society, and contact requests. |
| `frontend/js/services/admin.service.js` | Admin dashboard/users and placeholder/list-create-update-delete-style admin operations. |
| `frontend/js/utils/dom.js` | Shared DOM helper functions. |
| `frontend/js/utils/storage.js` | Browser storage for access/refresh tokens and user data. |
| `frontend/js/utils/validators.js` | Shared frontend form/value validation helpers. |
| `frontend/js/components/footer.js` | Footer markup/rendering behavior. |
| `frontend/js/components/loader.js` | Loading indicator state or markup. |
| `frontend/js/components/modal.js` | Reusable modal behavior. |
| `frontend/js/components/navbar.js` | Navigation markup/mobile behavior. |
| `frontend/js/components/pagination.js` | Reusable pagination behavior. |
| `frontend/js/components/search.js` | Reusable search behavior. |
| `frontend/js/components/sidebar.js` | Sidebar markup/behavior. |
| `frontend/js/components/site-shell.js` | Shared navigation, footer, notification loading/mark-read UI, and page shell initialization. |
| `frontend/js/components/states.js` | Shared loading/error/empty state rendering. |
| `frontend/js/components/toast.js` | Toast notification UI. |
| `frontend/js/modules/landing.js` | Landing-page behavior. |
| `frontend/js/modules/auth/login.js` | Login page form behavior. |
| `frontend/js/modules/auth/register.js` | Registration page form behavior. |
| `frontend/js/modules/student/dashboard.js` | Student dashboard data and rendering. |
| `frontend/js/modules/student/profile.js` | Own student profile editing. |
| `frontend/js/modules/student/profile-view.js` | Public or own profile display. |
| `frontend/js/modules/student/students.js` | Student directory behavior. |
| `frontend/js/modules/student/student-details.js` | One student's detail page behavior. |
| `frontend/js/modules/student/find-mentor.js` | Mentor discovery UI. |
| `frontend/js/modules/student/mentorship.js` | Mentorship overview page behavior. |
| `frontend/js/modules/student/mentorship-request.js` | Mentorship request form/detail behavior. |
| `frontend/js/modules/community/events.js` | Community events page behavior. |
| `frontend/js/modules/community/opportunities.js` | Community opportunities page behavior. |
| `frontend/js/modules/community/forum.js` | Forum list behavior. |
| `frontend/js/modules/community/create-post.js` | No such file is present. |
| `frontend/js/modules/community/edit-post.js` | Forum post editing UI. |
| `frontend/js/modules/community/my-posts.js` | User's forum posts UI. |
| `frontend/js/modules/community/university.js` | University department/society/contact page behavior. |
| `frontend/js/modules/admin/dashboard.js` | Admin dashboard behavior. |
| `frontend/js/modules/admin/users.js` | Admin user list behavior. |
| `frontend/js/modules/admin/user-details.js` | Admin one-user detail behavior. |
| `frontend/js/modules/admin/events.js` | Admin event management UI. |
| `frontend/js/modules/admin/opportunities.js` | Admin opportunity management UI. |
| `frontend/js/modules/admin/moderation.js` | Moderation UI for frontend data/source available to the module. |
| `frontend/js/modules/admin/reports.js` | Admin report UI. |

One row in the table above deliberately does not represent a file: `frontend/js/modules/community/create-post.js` is absent. There is no backend route for editing/deleting forum posts, despite the frontend edit-post module.

### Frontend HTML files

| Area | Files and purpose |
|---|---|
| Root | `frontend/index.html`: landing page and links to authentication and platform features. |
| Authentication | `pages/auth/login.html`, `register.html`: sign-in and account creation forms. `forgot-password.html`: password-reset request UI; backend currently only exposes a placeholder success route. |
| Student | `pages/student/dashboard.html`: student dashboard. `profile.html` and `edit-profile.html`: profile display/edit pages. `students.html` and `student-details.html`: directory/detail pages. `mentorship.html`: mentorship area. |
| Community events | `pages/events/events.html`, `event-details.html`, `upcoming.html`: event discovery/detail/upcoming UI. |
| Opportunities | `pages/opportunities/opportunities.html`, `opportunity-details.html`, `internships.html`, `scholarships.html`: opportunity browsing/detail/category views. |
| Mentorship | `pages/mentorship/index.html`, `find-mentor.html`, `my-requests.html`, `request-details.html`: mentor discovery and request views. |
| Forum | `pages/forum/forum.html`, `create-post.html`, `post-details.html`, `edit-post.html`, `my-posts.html`: forum listing, compose/detail/edit/my-post UI. |
| University | `pages/university/departments.html`, `societies.html`, `contacts.html`: static/partial university information pages. |
| Admin | `pages/admin/dashboard.html`, `users.html`, `user-details.html`, `events.html`, `opportunities.html`, `moderation.html`, `reports.html`: admin interface pages. |
| General | `pages/about.html`: about page. |

### Frontend CSS files

| Folder | Files and purpose |
|---|---|
| `css/base/` | `reset.css` resets browser defaults; `typography.css` defines text styles; `variables.css` defines shared CSS values. |
| `css/components/` | `alerts.css`, `buttons.css`, `cards.css`, `data-display.css`, `forms.css`, `modals.css` style reusable UI pieces. |
| `css/layout/` | `footer.css`, `navbar.css`, `sidebar.css` style the shared page layout. |
| `css/pages/` | `admin.css`, `auth.css`, `dashboard.css`, `events.css`, `forum.css`, `landing.css`, `mentorship.css`, `opportunities.css`, `students.css` style feature areas. |
| `css/main.css` | Main stylesheet entry that the HTML pages load or link to, along with feature-specific styles. |

## 3. Backend architecture

### Application startup

`main()` creates `crow::App<CorsMiddleware>`, builds a PostgreSQL connection string from environment variables, creates a `Database` helper, warns if `JWT_SECRET` is missing, and initializes the schema.

Database defaults are:

- host `127.0.0.1`
- port `5432`
- database `unibridge_db`
- user `unibridge_user`
- password empty

The server host defaults to `0.0.0.0`, and port defaults to `18080`.

Before routes are registered, `main()` opens a separate setup connection and executes a raw SQL block containing `CREATE TABLE IF NOT EXISTS` statements and two seed inserts:

- Bahria University Lahore Campus
- General, Academics, and Career forum categories

If the setup connection fails, startup continues and route/database calls will later fail individually. There is no process exit or startup database health gate.

### Crow HTTP server

Crow routes are registered inside `main()` using `CROW_ROUTE(app, path)`. Parameters such as `<int>` are converted into route lambda parameters. `"POST"_method`, `"PATCH"_method`, `"DELETE"_method`, and `"OPTIONS"_method` select HTTP methods. Routes without an explicit method default to GET.

The server enables:

- multithreading with `.multithreaded()`
- CORS middleware for allowed development origins or `CORS_ORIGINS`/`CORS_ORIGIN`
- credentials via `Access-Control-Allow-Credentials`
- JSON request/response bodies

### PostgreSQL data access

`Database::connect()` calls `PQconnectdb()` using the connection string. `Database::query()` opens a connection for every call, checks status, converts a `QueryParameters` struct containing a fixed string array into libpq `PQexecParams` values, executes the SQL, and closes the connection. `PGresult*` and `PGconn*` are raw pointer types returned by libpq.

The caller is responsible for:

- checking whether a result exists;
- checking `PQresultStatus`;
- checking row counts;
- calling `PQclear(result)`;
- closing setup connections.

`rowToJson()` converts a result row into nlohmann JSON. `rowsToJson()` repeats that operation with a simple loop. It converts `true`/`false` strings to booleans and all other values to strings; `NULL` becomes JSON `null`.

The startup SQL block duplicates much of `001_init.sql`. The migration file is the documented schema artifact, but the running server also tries to create the tables.

### Authentication and authorization

Password hashing uses `crypt_r(password, "$2b$12$<22-character-salt>", ...)`, producing a bcrypt-like `$2b$12$` hash.

JWT access tokens contain `sub`, `role`, `iat`, and `exp`. They are HS256 HMAC-SHA256 tokens encoded with a custom base64 URL helper. `createJwt()` defaults to a caller-provided TTL; login uses `900` seconds (15 minutes). `verifyJwt()`:

1. requires `JWT_SECRET`;
2. splits the token into header/payload/signature sections;
3. recomputes HMAC-SHA256;
4. compares signatures;
5. decodes the payload;
6. rejects expired or malformed payloads.

Protected routes call `bearerUser()`, which reads `Authorization: Bearer <token>` and returns an `AuthUser` struct containing a validity flag and decoded JSON. Route functions compare the JWT `role` value separately for admin and content-management authorization.

Refresh tokens are cryptographic random 32-byte values, base64-url encoded and stored as HMAC-SHA256 hashes in `refresh_tokens`. Login adds a 30-day token only in the `/api/v1` login route. Logout hashes the supplied refresh token and revokes it. `/api/v1/auth/refresh` checks it and rotates it.

Legacy `/api/auth/login` does not create or return a refresh token. Legacy logout routes can revoke refresh tokens but otherwise behave independently.

Password reset is not implemented. Forgot-password returns a success-shaped placeholder; reset-password returns HTTP 501.

### Request and response handling

`bodyJson()` parses `req.body` with nlohmann-json and returns `nullptr` for invalid JSON or JSON that does not parse.

The normal response wrappers are:

- `ok(data, message)`: HTTP 200, `{"success":true,"message":"...","data":...}`
- `created(data, message)`: HTTP 201, same envelope shape
- `fail(status, message, errors)`: `{"success":false,"message":"...","errors":[...]}`

Some `/api/v1` routes return `{"items": [...]}` inside `data`, and others return objects directly inside `data`. There is no unified row schema.

`CORS` middleware sets JSON-like browser headers on every response it handles and returns HTTP 204 for `/api/<path>` OPTIONS requests.

### Error handling

The code uses exceptions only when parsing JSON. Each route tests database availability and SQL status approximately as needed. Missing or invalid JSON normally produces HTTP 400. Missing authentication produces 401. Role failures produce 403. Missing records produce 404. Duplicate/conflict failures produce 409. Password reset/unimplemented behavior produces 501. Database connection failure produces 503.

The global pattern is not fully consistent: some routes fail without checking SQL status; some `pqclear` result sets; and an unhandled `std::stoi(PQgetvalue(...))` could throw if PostgreSQL unexpectedly returns a non-numeric capacity/count.

## 4. Important functions

| Function | Purpose | Parameters | Return value | Called from | Feature |
|---|---|---|---|---|---|
| `env` | Reads an environment variable or fallback. | Variable name and fallback string. | `std::string`. | Startup, JWT/CORS/database setup and routes. | Configuration. |
| `b64url` | Custom base64 URL encoding. | Input bytes. | Encoded string. | `createJwt`, `randomToken`, refresh hashing. | JWT and refresh tokens. |
| `b64urlDecode` | Custom base64 URL decoding. | Encoded string. | Decoded string or empty value. | `verifyJwt`. | JWT verification. |
| `hmacSha256` | Computes HMAC-SHA256. | HMAC key and data. | Binary digest converted to `std::string`. | JWT and refresh-token helpers. | Authentication security. |
| `hashPassword` | Generates bcrypt-style password hash using `crypt_r`. | Plain-text password. | Hash string or empty string. | Registration routes. | Password storage. |
| `verifyPassword` | Verifies plain-text password against a stored hash. | Password and hash. | `true` or `false`. | Login routes. | Authentication. |
| `createJwt` | Creates an HS256 JWT. | Subject/user ID, role, TTL seconds. | JWT string or empty if secret missing. | Login and refresh routes. | Access tokens. |
| `verifyJwt` | Validates signature and expiration. | JWT string. | `AuthUser` struct with a validity flag and payload. | `bearerUser` for protected routes. | Authorization. |
| `escapeLike` | Escapes `%`, `_`, and `\` before SQL `ILIKE` strings. | Search text. | Escaped string. | Student/event/opportunity/forum search routes. | Search. |
| `jsonResponse` | Builds a Crow JSON response. | HTTP status and JSON body. | `crow::response`. | `ok`, `created`, `fail`. | HTTP responses. |
| `ok` | Builds a success envelope with HTTP 200. | JSON data and message. | `crow::response`. | Many read/update routes. | General API responses. |
| `created` | Builds a success envelope with HTTP 201. | JSON data and message. | `crow::response`. | Registration and create routes. | Create operations. |
| `fail` | Builds an error envelope. | Status, message, optional errors JSON. | `crow::response`. | Routes for validation/auth/conflicts/errors. | Error responses. |
| `bodyJson` | Safely parses a Crow request body. | `const crow::request&`. | nlohmann `json`, or `nullptr`. | All POST/PUT/PATCH routes that read bodies. | Request parsing. |
| `bearerUser` | Reads and verifies the bearer JWT. | `const crow::request&`. | `std::optional<json>` or `nullopt`. | Protected route lambdas. | Authentication. |
| `validEmail` | Performs basic email-shape validation. | Email string. | Boolean. | Registration and login routes. | Authentication. |
| `stringToInt` | Converts a numeric database string to an integer. | Numeric string. | Integer. | Event capacity/count, notification count, and admin dashboard counts. | Data conversion. |
| `resultRows` | Reports libpq result row count. | `PGresult*`. | `long`, or zero for null. | Source utility; it is not called by registered routes. | Database helper. |
| `rowToJson` | Converts one libpq row to JSON. | `PGresult*` and row index. | nlohmann `json`. | Almost every route that reads rows. | Database-to-JSON conversion. |
| `rowsToJson` | Converts every row in a libpq result to a JSON array. | `PGresult*`. | nlohmann `json` array. | List routes. | Database-to-JSON conversion. |
| `Database::Database` | Constructs a database helper and stores connection info. | A connection string. | Database object. | `main()`. | PostgreSQL setup. |
| `Database::connect` | Opens a PostgreSQL connection. | None. | `PGconn*`. | Startup and `query()`. | PostgreSQL connection. |
| `Database::query` | Opens a connection and runs parameterized SQL. | SQL text and optional `QueryParameters` struct. | `PGresult*`, or null. | Nearly all database-backed routes. | All backend features. |
| `databaseError` | Clears a result if present and returns HTTP 503. | `PGresult*`. | `crow::response`. | Routes encountering database/result failures. | Error handling. |
| `randomToken` | Generates 32 random bytes as base64 URL text. | None. | Refresh-token string or empty. | Login and refresh rotation. | Refresh tokens. |
| `CorsMiddleware::before_handle` | Middleware hook before route handling. | Crow request/response/context. | No return. | Automatically by Crow. | CORS. |
| `CorsMiddleware::after_handle` | Adds CORS response headers. | Request, response, context. | No return. | Automatically by Crow. | CORS. |
| `main` | Starts schema setup and the Crow server. | OS argc/argv are omitted; the signature is `int main()`. | Exit code integer; currently only `0` after run loop returns. | OS process startup. | Whole application. |

Crow route registration uses small callback lambdas because the framework requires callbacks. Route logic is kept in named functions so it can be read and explained without following large anonymous functions.

## 5. API endpoints

All status and response details below are from the source. Unless stated, no authentication is required.

### Health and CORS

| Method | URL | Purpose | Auth | Body/query | Response |
|---|---|---|---|---|---|
| GET | `/api/health` | Rich health check. | None | None | Crow JSON with `status`, `service`, `message`. |
| GET | `/health` | Minimal health check. | None | None | Crow JSON with `status`. |
| GET | `/api/v1/health` | Versioned rich health check. | None | None | Crow JSON with `status`, `service`, `message`. |
| OPTIONS | `/api/<path>` | Catches API preflight paths. | None | Path placeholder | HTTP 204, no JSON body. |

### Authentication

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/register` | Create a student and optional profile fields. Lowercases email, validates name/email/password, hashes password. | None | `fullName` or `name`, `email`, `password`, optional `department`, `semester`. | HTTP 201 success envelope with `data.user`. | `users`, `student_profiles` |
| POST | `/api/auth/register` | Legacy registration. Fewer validation/error details and always attempts profile insert. | None | `fullName` or `name`, `email`, `password`, optional `department`, `semester`. | HTTP 201 success envelope with `data.user`; duplicate is 409. | `users`, `student_profiles` |
| POST | `/api/v1/auth/login` | Verify credentials and create JWT plus refresh token. Suspended users return 403. | None | `email`, `password`. | HTTP 200 `data` with `user`, `accessToken`, `refreshToken`, `token`, `role`. | `users`, `refresh_tokens` |
| POST | `/api/auth/login` | Legacy login. Does not return refresh token and does not validate email shape. Suspended and bad passwords share 401. | None | `email`, `password`. | HTTP 200 `data` with `user`, `accessToken`, `token`, `role`. | `users` |
| GET | `/api/v1/auth/me` | Read current user from JWT subject. | Bearer JWT | None | `data.user` plus top-level data fields. | `users` |
| GET | `/api/auth/me` | Legacy current-user route. Response field construction differs slightly. | Bearer JWT | None | `data.user`, `role`, `fullName`, `email`, `id`. | `users` |
| POST | `/api/v1/auth/logout` | Revoke supplied refresh token. | Optional in implementation | `refreshToken` | HTTP 200 success message. | `refresh_tokens` |
| POST | `/api/auth/logout` | Legacy logout. Same refresh-token behavior. | Optional in implementation | `refreshToken` | HTTP 200 success message. | `refresh_tokens` |
| POST | `/api/v1/auth/forgot-password` | Placeholder password-reset request. | None | Body ignored | HTTP 200 generic success. | None |
| POST | `/api/v1/auth/reset-password` | Explicitly unimplemented. | None | Body ignored | HTTP 501 failure. | None |
| POST | `/api/v1/auth/refresh` | Validate and rotate refresh token. | Refresh token in JSON | `refreshToken` or `refresh_token`. | HTTP 200 with new `accessToken`, `refreshToken`, `token`. | `refresh_tokens`, `users` |

### Student profiles

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/students/me` | Get current student's joined profile. | Bearer JWT | None | HTTP 200 with profile fields/data and added `fullName`. | `users`, `student_profiles` |
| GET | `/api/profile/me` | Legacy own-profile read. | Bearer JWT | None | HTTP 200 profile or 404 "Profile not found". | `users`, `student_profiles` |
| PUT | `/api/profile/me` | Legacy profile upsert. Updates all six specified profile fields and `updated_at`. | Bearer JWT | `department`, `semester`, `bio`, `profilePictureUrl`, `visibility`. | 200 success only. | `student_profiles` |
| PUT | `/api/v1/students/me` | Versioned profile upsert. It omits `updated_at` update. | Bearer JWT | Same fields. | 200 success only. | `student_profiles` |
| GET | `/api/v1/students` | Public student search; optional department and search. | None | Query `department`, `search`. | `data.items` array, up to 100, includes profile picture. | `users`, `student_profiles` |
| GET | `/api/students` | Legacy public student search by name only. | None | Query `search`. | `data.items` array, up to 100, smaller field set. | `users`, `student_profiles` |
| GET | `/api/v1/students/<int>` | Versioned public student detail. | None | Integer ID path. | 200 student object or 404. | `users`, `student_profiles` |
| GET | `/api/students/<int>` | Legacy public detail with fewer fields. | None | Integer ID path. | 200 student object or 404. | `users`, `student_profiles` |

### Events

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/events` | Search non-cancelled events. | None | Query `search`. | `data.items`, sorted by start time. | `events` |
| GET | `/api/events` | Legacy event list; no search. | None | None | `data.items`, sorted by start time. | `events` |
| GET | `/api/v1/events/<int>` | Event detail. | None | Integer ID path. | 200 event object or 404. | `events` |
| GET | `/api/events/<int>` | Legacy event detail; SQL and response shape match the versioned route. | None | Integer ID path. | 200 event object or 404. | `events` |
| POST | `/api/v1/events` | Create event. | Bearer JWT with admin, administrator, or university_admin role. | `title`, `description`, `location`, `startAt`/`start_at`, `endAt`/`end_at`, `capacity`. | HTTP 201 with `data.id`. | `events` |
| POST | `/api/v1/events/<int>/register` | Register current user for an event. Checks capacity and canceled status. | Bearer JWT | Integer event ID path. | 201 success and inserts event notification. | `events`, `event_registrations`, `notifications` |
| DELETE | `/api/v1/events/<int>/register` | Cancel registration status. | Bearer JWT | Integer event ID path. | 200 success. | `event_registrations` |

### Opportunities

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/opportunities` | Search open opportunities. | None | Query `search`. | `data.items`, newest first. | `opportunities` |
| GET | `/api/opportunities` | Legacy open-opportunity list; no search. | None | None | `data.items`, newest first. | `opportunities` |
| GET | `/api/v1/opportunities/<int>` | Opportunity detail. | None | Integer ID path. | 200 object or 404. | `opportunities` |
| POST | `/api/v1/opportunities` | Create opportunity. | Bearer JWT with admin, administrator, or university_admin role. | `title`, `type`, `organization`, `description`, `location`, `deadline`. | HTTP 201 with `data.id`. | `opportunities` |
| POST | `/api/v1/opportunities/<int>/apply` | Submit or update an opportunity application. | Bearer JWT | Integer ID path; optional `coverLetter` or `cover_letter`. | 201 success. | `opportunity_applications` |
| GET | `/api/v1/applications/me` | List current user's applications with opportunity details. | Bearer JWT | None | `data.items`, newest first. | `opportunity_applications`, `opportunities` |

### Mentorship

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| POST | `/api/v1/mentorship/requests` | Create/update pending mentorship request. | Bearer JWT | `mentorId` or `mentor_id`, `message`. | 201 with request ID and creates mentor notification. | `mentorship_requests`, `notifications` |
| GET | `/api/v1/mentorship/requests` | List requests where current user is student or mentor. | Bearer JWT | None | `data.items` with student/mentor names. | `mentorship_requests`, `users` |
| GET | `/api/mentorship-requests` | Legacy request list; same join and filtering with no behavioral differences found beyond route name. | Bearer JWT | None | `data.items`. | `mentorship_requests`, `users` |
| POST | `/api/mentorship-requests` | Legacy create request. It does not create a notification and has a smaller accepted mentor ID behavior. | Bearer JWT | `mentorId`, `message`. | 201 with request ID. | `mentorship_requests` |

No routes are present for reading/updating one mentorship request, accepting/rejecting it, or creating mentorship sessions.

### Forum

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/forum/categories` | List forum categories alphabetically. | None | None | `data.items`. | `forum_categories` |
| GET | `/api/v1/forum/posts` | Search published posts by title or content. | None | Query `search`. | `data.items`, newest first. | `forum_posts`, `users`, `forum_categories` |
| GET | `/api/forum/posts` | Legacy post list; search only searches title. | None | Query `search`. | `data.items`, newest first. | `forum_posts`, `users`, `forum_categories` |
| POST | `/api/v1/forum/posts` | Create published post and validate title/content. | Bearer JWT | `title`, `content`, `category`. | 201 with post ID. | `forum_posts`, `forum_categories` |
| POST | `/api/forum/posts` | Legacy create post; it does not validate title/content explicitly before SQL. | Bearer JWT | `title`, `content`, `category`. | 201 with post ID or 409/400 depending on SQL. | `forum_posts`, `forum_categories` |
| GET | `/api/v1/forum/posts/<int>/comments` | List comments oldest first. | None | Integer post ID path. | `data.items`. | `forum_comments`, `users` |
| GET | `/api/forum/posts/<int>/comments` | Legacy comments list; SQL and response match versioned route. | None | Integer post ID path. | `data.items`. | `forum_comments`, `users` |
| POST | `/api/v1/forum/posts/<int>/comments` | Add comment and validate non-empty content. | Bearer JWT | Integer post ID path; `content`. | 201 with comment ID. | `forum_comments` |
| POST | `/api/forum/posts/<int>/comments` | Legacy add comment; does not validate empty content before SQL. | Bearer JWT | Integer post ID path; `content`. | 201 with comment ID. | `forum_comments` |

There are no API routes for editing/deleting posts, deleting comments, or liking posts.

### Universities

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/universities` | List universities. | None | None | `data.items`. | `universities` |
| GET | `/api/v1/universities/<int>` | University detail. | None | Integer ID path. | 200 object or 404. | `universities` |
| GET | `/api/v1/universities/<int>/departments` | Departments for one university. | None | Integer university ID path. | `data.items`. | `departments` |
| GET | `/api/university/departments` | Legacy departments list with no university filter. | None | None | `data.items`. | `departments` |
| GET | `/api/university/societies` | Static empty societies response. | None | None | `data.items` empty. | None |
| GET | `/api/university/contacts` | Static empty contacts response. | None | None | `data.items` empty. | None |

No route exposes academic programs through the API.

### Notifications

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/notifications` | List current user's notifications newest first. | Bearer JWT | None | `data.items`. | `notifications` |
| GET | `/api/v1/notifications/unread-count` | Count unread notifications. | Bearer JWT | None | `data.count`. | `notifications` |
| PATCH | `/api/v1/notifications/read-all` | Mark all current-user notifications read. | Bearer JWT | None | 200 success. | `notifications` |
| PATCH | `/api/v1/notifications/<int>/read` | Mark one owned notification read. | Bearer JWT | Integer notification ID path. | 200 success. | `notifications` |

### Admin

| Method | URL | Purpose | Auth | Body/query | Response | Tables |
|---|---|---|---|---|---|---|
| GET | `/api/v1/admin/dashboard` | Counts. Accepts `admin`, `administrator`, `super_administrator`, or `university_admin`. | Bearer JWT | None | `data.users/events/opportunities/forumPosts`. | `users`, `events`, `opportunities`, `forum_posts` |
| GET | `/api/admin/dashboard` | Legacy dashboard. Accepts only `admin`, `administrator`, or `super_administrator`. | Bearer JWT | None | Same counts. | Same tables |
| GET | `/api/v1/admin/users` | User list. Accepts `admin`, `administrator`, `super_administrator`, or `university_admin`. | Bearer JWT | None | `data.items`. | `users` |
| GET | `/api/admin/users` | Legacy user list. Accepts only `admin`, `administrator`, or `super_administrator`. | Bearer JWT | None | `data.items`. | `users` |

The backend defines no routes for `/api/admin/events`, `/api/admin/opportunities`, `/api/admin/users/<id>`, moderation, reports, or admin activity despite frontend endpoint constants/modules that reference some of these names. Those frontend calls are not confirmed as implemented by the backend.

## 6. Database structure

### Tables and relationships

| Table | Key columns and relationships | Purpose |
|---|---|---|
| `users` | `id` primary key; unique `email`; role/status. | Accounts and authentication identity. |
| `universities` | `id`; unique `slug`. | Universities/campuses. |
| `departments` | `id`; `university_id` → `universities.id`, cascade delete; unique university/name. | University departments. |
| `academic_programs` | `id`; `department_id` → `departments.id`, cascade delete. | Degree programs in departments. |
| `student_profiles` | `id`; unique `user_id` → `users.id`, cascade; optional `program_id` → `academic_programs.id`. | Student directory and profile data. |
| `mentor_profiles` | `id`; unique `user_id` → `users.id`, cascade. | Mentor title, expertise, availability, and bio. |
| `mentorship_requests` | `id`; `student_id`/`mentor_id` → `users.id`, cascade; unique student/mentor pair. | Pending/accepted/completed request state. |
| `mentorship_sessions` | `id`; optional request FK → `mentorship_requests.id` set null; student/mentor FKs cascade. | Scheduled session data. |
| `events` | `id`; optional `organizer_id` → `users.id`. | Campus event information. |
| `event_registrations` | `id`; event/user FKs cascade; unique event/user. | Registration status. |
| `opportunities` | `id`; optional `creator_id` → `users.id`. | Internships, scholarships, and other opportunities. |
| `opportunity_applications` | `id`; opportunity/user FKs cascade; unique opportunity/user. | Applications and status. |
| `forum_categories` | `id`; unique name. | Forum category names. |
| `forum_posts` | `id`; author FK cascade; optional category FK. | Forum posts and status. |
| `forum_comments` | `id`; post/author FKs cascade. | Comments on posts. |
| `post_likes` | `id`; post/user FKs cascade; unique post/user. | Forum post likes. |
| `notifications` | `id`; user FK cascade. | Per-user notifications. |
| `refresh_tokens` | `id`; user FK cascade; unique token hash. | Revocable refresh-token state. |
| `reports` | `id`; optional reporter FK; generic target type/ID. | Moderation reports. |
| `admin_activity_logs` | `id`; optional admin FK; JSONB details. | Administrative action history. |

### Relationships in simple terms

- A user can own one student profile and one mentor profile.
- Universities contain departments; departments contain academic programs.
- Students and mentors are both represented by `users`; feature tables distinguish the relationship by role or columns.
- `mentorship_requests` join a student and mentor user. Sessions reference a request and both users.
- Events have registrations by user; opportunities have applications by user.
- Forum posts belong to a user/category and have comments/likes.
- Notifications and refresh tokens belong to users.
- Reports and admin logs store moderation/admin data; no dedicated API routes currently read or write them.

### Important indexes

- `idx_users_email` on `users(email)`
- `idx_student_department` on `student_profiles(department)`
- `idx_events_start` on `events(start_at)`
- `idx_opportunities_deadline` on `opportunities(deadline)`
- `idx_posts_created` on `forum_posts(created_at)`

### SQL operations used by routes

The backend uses parameterized `SELECT`, `INSERT`, `INSERT ... ON CONFLICT`, `UPDATE`, joins, counts, ordering, limits, and escaped `ILIKE` search. `PQexecParams` replaces `$1`, `$2`, and later placeholders with supplied strings.

Date and integer fields use PostgreSQL casts such as `NULLIF($4,'')::timestamptz` and `NULLIF($6,'')::integer`. Event registration uses a subquery count; application and mentorship request inserts use unique constraints with conflict updates.

### Data flow

For a database-backed route:

1. `bodyJson()` or a query parameter reads input.
2. The route validates it.
3. `Database::query()` opens a new libpq connection.
4. `PQexecParams()` executes parameterized SQL.
5. `rowToJson()` or a manual loop creates JSON.
6. `PQclear()` releases libpq result memory.
7. `ok()` or `created()` adds the response envelope.

The seed script is separate from normal server startup and must be explicitly enabled. It is additive and does not update/delete existing application records.

## 7. C++ concepts used

### Variables and data types

The project uses `std::string` for text, `int`/`long` for numeric values, `bool` for flags, arrays for HMAC and random-byte buffers, and `size_t` for string positions. Examples include `ttlSeconds` in `createJwt()` and `capacity` in event registration.

### Functions

Functions have names, parameter types, and return types. Example: `validEmail(const std::string& email)` returns `bool`. Route handlers are also functions, but they are lambdas rather than named functions.

### Arrays and vectors

`unsigned char digest[EVP_MAX_MD_SIZE]` is a fixed C-style array. `std::vector<std::string> params` is a resizeable vector used to hold SQL parameters. `std::vector<const char*> values` converts parameters to libpq's C API.

### Strings

Most values use `std::string`. The code uses `find()`, `substr()`, `size()`, `push_back()`, `rfind()`, and string streams. SQL text and JSON field names are also strings.

### Classes and objects

`Database` is a C++ `struct` used like a class. It has a constructor and methods `connect()` and `query()`. Crow's `App`, `request`, and `response` classes come from external libraries.

### Pointers

libpq uses raw pointers: `PGconn*` identifies a connection and `PGresult*` identifies query results. These pointers can be null. Callers clear result pointers with `PQclear` and finish connections with `PQfinish`.

The code also uses `const char*` for C APIs and environment names. A beginner should distinguish `const char*` C text pointers from C++ `std::string`.

### References

Parameters such as `const std::string& email` and `const crow::request& req` are references. They avoid copying larger objects and `const&` prevents modification.

The `[&db]` lambda capture uses a reference to `db`, allowing each route lambda to call the shared database object. `[&db]` also captures by reference rather than copying it.

### Header and source files

This project currently has external headers such as `#include <crow.h>` and `#include <libpq-fe.h>`, plus implementation in `backend/src/main.cpp`. It does not contain a project-owned `.h`/`.hpp` module in the source tree.

### Conditional statements

`if`, `else if`, ternary expressions, and boolean `&&`/`||` control validation and authorization. For example, event creation checks three allowed role strings before inserting.

### Loops

The code uses `for` loops to iterate character arrays, base64 input, result columns, and rows. `while` reads comma-separated CORS origins.

### Structs

`Database` and `CorsMiddleware` are `struct` types. `CorsMiddleware::context` is a nested struct required by Crow middleware.

### Namespaces

`std::string`, `std::vector`, and `std::optional` use the `std` namespace. `json` is an alias for `nlohmann::json`. CROW macros and classes use their Crow namespace/macros.

### Libraries and external dependencies

- **Crow:** HTTP routing and server.
- **libpq/PostgreSQL:** SQL connection and result handling.
- **nlohmann-json:** JSON parsing/building.
- **OpenSSL:** HMAC-SHA256 and random bytes.
- **`crypt`:** bcrypt-style password hashing.
- **CMake:** build and test configuration.

## 8. Frontend request path

The frontend centralizes API behavior in `frontend/js/services/api.js`.

`APP_CONFIG` loads the API origin from `window.UNIBRIDGE_API_BASE_URL` or localhost. `apiRequest(endpoint, options)` validates the `/api/` path, adds JSON headers and bearer-token authorization, calls `fetch()`, retries once after a 401 if refresh is available, parses JSON/text responses, and unwraps `payload.data` for successful calls.

Frontend service modules call named endpoint constants and add query strings or path IDs. Browser modules then convert returned data into UI states.

## 9. Request lifecycle

### Typical protected request

```text
Frontend page/module
  -> service function
  -> apiRequest()
  -> fetch(http://127.0.0.1:18080/api/...)
  -> Crow CORS middleware
  -> matching CROW_ROUTE
  -> bearerUser() reads Authorization header
  -> verifyJwt() validates HS256 and expiration
  -> route validates body/query/role
  -> Database::query() opens a libpq connection
  -> PQexecParams() executes parameterized PostgreSQL SQL
  -> rowToJson() / manual result loop creates JSON
  -> PQclear() releases libpq result
  -> ok(), created(), or fail() builds an envelope
  -> Crow sends HTTP response
  -> apiRequest() parses and unwraps data
  -> frontend module updates the page
```

### Public request

Public routes skip `bearerUser()` but still pass through CORS middleware, route matching, SQL helper logic if needed, and the response envelope.

### Login request

```text
Frontend login module
  -> POST /api/v1/auth/login
  -> bodyJson() parses email/password
  -> SELECT user by lowercased email
  -> verifyPassword()
  -> status/role checks
  -> createJwt() creates a 15-minute access token
  -> randomToken() creates a refresh token
  -> refresh token is HMAC-hashed and stored
  -> data containing user/access/refresh/token is returned
  -> frontend storage saves tokens and user
```

### Response lifecycle

- HTTP 200: read/update operations through `ok()`.
- HTTP 201: creation operations through `created()`.
- HTTP 400: malformed or missing required input.
- HTTP 401: missing/invalid token or credentials.
- HTTP 403: valid identity with insufficient role/status.
- HTTP 404: missing route record.
- HTTP 409: duplicate/conflict.
- HTTP 501: reset-password placeholder explicitly not implemented.
- HTTP 503: database unavailable or failed database result handling.

## 10. Seed and database verification

`backend/migrations/seed.sql` is development-only. It:

- refuses to run unless `unibridge_demo_seed=1`;
- begins a transaction;
- sets UTC;
- takes a transaction advisory lock;
- records baseline counts;
- creates temporary data tables;
- inserts demo users, university structure, profiles, requests/sessions, events/registrations, opportunities/applications, forum data, notifications, reports, and activity logs;
- prints baseline/post-count/delta reports;
- does not update or delete existing application records.

It does not seed refresh-token rows. `backend/migrations/verify_seed.sql` lists counts and validates duplicate demo emails, missing profiles/program links, mentorship roles/sessions, event date ranges/capacity, and sample report targets.

## 11. Confirmed gaps and differences

The following cannot be assumed from the source:

- No role system is enforced by database tables beyond a `VARCHAR` role value and route-level JWT role checks.
- No JWT refresh route exists for legacy `/api/auth/*` login.
- No routes exist for `post_likes`, academic programs, mentor profiles, mentorship sessions, reports, or admin activity logs.
- The frontend has pages/modules for admin moderation and report management, but backend routes are absent.
- `student_profiles.skills` and `interests` exist in the schema but normal profile update route does not update them.
- `main.cpp` and `001_init.sql` contain separate copies of most schema definitions; `001_init.sql` is not loaded automatically.
- `JWT_ACCESS_TTL_SECONDS` and `JWT_REFRESH_TTL_DAYS` exist in `.env.example`, but the route code does not read them: login uses 900 seconds and refresh SQL uses 30 days.
- Password reset is only a placeholder.
- Societies and contacts are empty static responses, not database-backed routes.
- Frontend admin endpoint constants include URLs not present in `main.cpp`.
- The backend source is now split into logical header/source modules; route bodies remain intentionally close to their original behavior for compatibility.
