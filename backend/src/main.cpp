#include <crow.h>
#include <nlohmann/json.hpp>
#include <libpq-fe.h>
#include <openssl/hmac.h>
#include <openssl/rand.h>
#include <openssl/sha.h>
#include <crypt.h>

#include <algorithm>
#include <cctype>
#include <cstdlib>
#include <ctime>
#include <iostream>
#include <optional>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>

using json = nlohmann::json;

static std::string env(const char* name, const std::string& fallback = "") {
    const char* value = std::getenv(name);
    return value && *value ? value : fallback;
}

static std::string b64url(const std::string& input) {
    static const char* alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string out;
    unsigned int v;
    for (size_t i = 0; i < input.size(); i += 3) {
        v = static_cast<unsigned char>(input[i]) << 16;
        if (i + 1 < input.size()) v |= static_cast<unsigned char>(input[i + 1]) << 8;
        if (i + 2 < input.size()) v |= static_cast<unsigned char>(input[i + 2]);
        out.push_back(alphabet[(v >> 18) & 63]);
        out.push_back(alphabet[(v >> 12) & 63]);
        if (i + 1 < input.size()) out.push_back(alphabet[(v >> 6) & 63]);
        else out.push_back('=');
        if (i + 2 < input.size()) out.push_back(alphabet[v & 63]);
        else out.push_back('=');
    }
    return out;
}

static std::string b64urlDecode(const std::string& input) {
    std::string in = input;
    while (in.size() % 4) in.push_back('=');
    static const std::string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string out;
    unsigned int buffer = 0;
    int bits = 0;
    for (char c : in) {
        if (c == '=') break;
        size_t pos = alphabet.find(c);
        if (pos == std::string::npos) return {};
        buffer = (buffer << 6) | static_cast<unsigned int>(pos);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out.push_back(static_cast<char>((buffer >> bits) & 0xff));
        }
    }
    return out;
}

static std::string hmacSha256(const std::string& key, const std::string& data) {
    unsigned char digest[EVP_MAX_MD_SIZE];
    unsigned int length = 0;
    HMAC(EVP_sha256(), key.data(), static_cast<int>(key.size()),
         reinterpret_cast<const unsigned char*>(data.data()), data.size(), digest, &length);
    return std::string(reinterpret_cast<char*>(digest), length);
}

static std::string hashPassword(const std::string& password) {
    unsigned char random[16];
    RAND_bytes(random, sizeof(random));
    static const char* chars = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    std::string salt("$2b$12$");
    uint64_t state = 0;
    for (unsigned char byte : random) state = (state * 257) ^ byte;
    for (int i = 0; i < 22; ++i) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        salt.push_back(chars[(state >> 32) % 64]);
    }
    crypt_data data{};
    char* result = crypt_r(password.c_str(), salt.c_str(), &data);
    return result ? result : "";
}

static bool verifyPassword(const std::string& password, const std::string& hash) {
    crypt_data data{};
    char* result = crypt_r(password.c_str(), hash.c_str(), &data);
    return result && std::string(result) == hash;
}

static std::string createJwt(const std::string& subject, const std::string& role, int ttlSeconds) {
    const std::string secret = env("JWT_SECRET");
    if (secret.empty()) return "";
    json header = {{"alg", "HS256"}, {"typ", "JWT"}};
    long now = static_cast<long>(std::time(nullptr));
    json payload = {{"sub", subject}, {"role", role},
                    {"iat", now}, {"exp", now + ttlSeconds}};
    std::string signing = b64url(header.dump()) + "." + b64url(payload.dump());
    return signing + "." + b64url(hmacSha256(secret, signing));
}

static std::optional<json> verifyJwt(const std::string& token) {
    const std::string secret = env("JWT_SECRET");
    if (secret.empty()) return std::nullopt;
    size_t first = token.find('.');
    size_t second = token.find('.', first + 1);
    if (first == std::string::npos || second == std::string::npos) return std::nullopt;
    std::string signing = token.substr(0, second);
    std::string signature = b64url(hmacSha256(secret, signing));
    if (signature != token.substr(second + 1)) return std::nullopt;
    try {
        json payload = json::parse(b64urlDecode(token.substr(first + 1, second - first - 1)));
        if (!payload.contains("exp") || payload["exp"].get<long>() < std::time(nullptr)) return std::nullopt;
        return payload;
    } catch (...) {
        return std::nullopt;
    }
}

static std::string escapeLike(const std::string& value) {
    std::string out;
    for (char c : value) {
        if (c == '%' || c == '_' || c == '\\') out.push_back('\\');
        out.push_back(c);
    }
    return out;
}

static crow::response jsonResponse(int status, const json& body) {
    crow::response response(status, body.dump());
    response.add_header("Content-Type", "application/json");
    return response;
}

static crow::response ok(const json& data = nullptr, const std::string& message = "Operation completed successfully") {
    return jsonResponse(200, {{"success", true}, {"message", message}, {"data", data}});
}

static crow::response created(const json& data = nullptr, const std::string& message = "Created successfully") {
    return jsonResponse(201, {{"success", true}, {"message", message}, {"data", data}});
}

static crow::response fail(int status, const std::string& message,
                           const json& errors = json::array()) {
    return jsonResponse(status, {{"success", false}, {"message", message}, {"errors", errors}});
}

static json bodyJson(const crow::request& req) {
    try { return json::parse(req.body); } catch (...) { return nullptr; }
}

static std::optional<json> bearerUser(const crow::request& req) {
    std::string auth = req.get_header_value("Authorization");
    if (auth.rfind("Bearer ", 0) != 0) return std::nullopt;
    return verifyJwt(auth.substr(7));
}

static bool validEmail(const std::string& email) {
    size_t at = email.find('@');
    return at != std::string::npos && at > 0 && at + 1 < email.size() &&
           email.find(' ', at) == std::string::npos;
}

static long resultRows(PGresult* result) {
    return result ? PQntuples(result) : 0;
}

static json rowToJson(PGresult* result, int row) {
    json object;
    if (!result) return object;
    for (int column = 0; column < PQnfields(result); ++column) {
        const char* name = PQfname(result, column);
        const char* value = PQgetvalue(result, row, column);
        if (PQgetisnull(result, row, column)) object[name] = nullptr;
        else {
            std::string text = value;
            if (text == "true" || text == "false") object[name] = text == "true";
            else object[name] = text;
        }
    }
    return object;
}

struct Database {
    std::string conninfo;
    explicit Database(std::string connection) : conninfo(std::move(connection)) {}

    PGconn* connect() const {
        return PQconnectdb(conninfo.c_str());
    }

    PGresult* query(const char* sql,
                    const std::vector<std::string>& params = {}) const {
        PGconn* connection = connect();
        if (!connection || PQstatus(connection) != CONNECTION_OK) {
            if (connection) PQfinish(connection);
            return nullptr;
        }
        std::vector<const char*> values(params.size());
        std::vector<int> lengths(params.size());
        for (size_t i = 0; i < params.size(); ++i) {
            values[i] = params[i].c_str();
            lengths[i] = static_cast<int>(params[i].size());
        }
        PGresult* result = PQexecParams(connection, sql, static_cast<int>(params.size()),
                                        nullptr, values.data(), lengths.data(), nullptr, 0);
        PQfinish(connection);
        return result;
    }
};

static crow::response databaseError(PGresult* result) {
    if (result) PQclear(result);
    return fail(503, "Database is unavailable");
}

static std::string randomToken() {
    unsigned char bytes[32];
    if (RAND_bytes(bytes, sizeof(bytes)) != 1) return "";
    return b64url(std::string(reinterpret_cast<char*>(bytes), sizeof(bytes)));
}

struct CorsMiddleware {
    struct context {};

    void before_handle(crow::request&, crow::response&, context&) {}

    void after_handle(crow::request& request, crow::response& response, context&) {
        const std::string origin = request.get_header_value("Origin");
        const std::string environment = env("APP_ENV", "development");
        bool allowed = false;

        if (environment != "production" &&
            (origin == "http://localhost:5500" || origin == "http://127.0.0.1:5500" ||
             origin == "http://0.0.0.0:5500")) {
            allowed = true;
        }

        std::string configured = env("CORS_ORIGINS", env("CORS_ORIGIN"));
        std::istringstream origins(configured);
        std::string candidate;
        while (std::getline(origins, candidate, ',')) {
            const auto first = candidate.find_first_not_of(" \t");
            const auto last = candidate.find_last_not_of(" \t");
            if (first != std::string::npos) {
                candidate = candidate.substr(first, last - first + 1);
                if (candidate == origin && candidate != "*") allowed = true;
            }
        }

        if (allowed) response.add_header("Access-Control-Allow-Origin", origin);
        response.add_header("Vary", "Origin");
        response.add_header("Access-Control-Allow-Credentials", "true");
        response.add_header("Access-Control-Allow-Headers", "Authorization, Content-Type");
        response.add_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    }
};

int main() {
    crow::App<CorsMiddleware> app;

    std::ostringstream connection;
    connection << "host=" << env("DB_HOST", "127.0.0.1")
               << " port=" << env("DB_PORT", "5432")
               << " dbname=" << env("DB_NAME", "unibridge_db")
               << " user=" << env("DB_USER", "unibridge_user")
               << " password=" << env("DB_PASSWORD", "");
    Database db(connection.str());

    if (env("JWT_SECRET").empty()) {
        std::cerr << "Warning: JWT_SECRET is not configured. Authentication is disabled.\n";
    }

    PGconn* setup = db.connect();
    if (setup && PQstatus(setup) == CONNECTION_OK) {
        const char* schema = R"SQL(
CREATE TABLE IF NOT EXISTS users (
 id BIGSERIAL PRIMARY KEY, full_name VARCHAR(150) NOT NULL, email VARCHAR(255) UNIQUE NOT NULL,
 password_hash TEXT NOT NULL, role VARCHAR(30) NOT NULL DEFAULT 'student',
 status VARCHAR(20) NOT NULL DEFAULT 'active', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS universities (
 id BIGSERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, slug VARCHAR(255) UNIQUE,
 location VARCHAR(255), website VARCHAR(255), description TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS departments (
 id BIGSERIAL PRIMARY KEY, university_id BIGINT REFERENCES universities(id) ON DELETE CASCADE,
 name VARCHAR(255) NOT NULL, code VARCHAR(30), description TEXT,
 UNIQUE(university_id, name), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS academic_programs (
 id BIGSERIAL PRIMARY KEY, department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
 name VARCHAR(255) NOT NULL, degree_level VARCHAR(50), duration_years INTEGER, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS student_profiles (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 department VARCHAR(255), semester INTEGER, program_id BIGINT REFERENCES academic_programs(id),
 bio TEXT, skills TEXT[], interests TEXT[], profile_picture_url TEXT,
 visibility VARCHAR(20) NOT NULL DEFAULT 'public', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS mentor_profiles (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title VARCHAR(255), expertise TEXT[], availability TEXT, bio TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS mentorship_requests (
 id BIGSERIAL PRIMARY KEY, student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 mentor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 message TEXT, status VARCHAR(20) NOT NULL DEFAULT 'pending',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(student_id, mentor_id)
);
CREATE TABLE IF NOT EXISTS mentorship_sessions (
 id BIGSERIAL PRIMARY KEY, request_id BIGINT REFERENCES mentorship_requests(id) ON DELETE SET NULL,
 student_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 mentor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 topic VARCHAR(255), scheduled_at TIMESTAMPTZ, status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS events (
 id BIGSERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, description TEXT,
 location VARCHAR(255), start_at TIMESTAMPTZ, end_at TIMESTAMPTZ, capacity INTEGER,
 organizer_id BIGINT REFERENCES users(id), status VARCHAR(20) NOT NULL DEFAULT 'published',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS event_registrations (
 id BIGSERIAL PRIMARY KEY, event_id BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status VARCHAR(20) NOT NULL DEFAULT 'registered', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(event_id, user_id)
);
CREATE TABLE IF NOT EXISTS opportunities (
 id BIGSERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, type VARCHAR(30) NOT NULL,
 organization VARCHAR(255), description TEXT, location VARCHAR(255), deadline TIMESTAMPTZ,
 status VARCHAR(20) NOT NULL DEFAULT 'open', creator_id BIGINT REFERENCES users(id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS opportunity_applications (
 id BIGSERIAL PRIMARY KEY, opportunity_id BIGINT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 cover_letter TEXT, status VARCHAR(30) NOT NULL DEFAULT 'submitted', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(opportunity_id, user_id)
);
CREATE TABLE IF NOT EXISTS forum_categories (
 id BIGSERIAL PRIMARY KEY, name VARCHAR(100) UNIQUE NOT NULL, description TEXT
);
CREATE TABLE IF NOT EXISTS forum_posts (
 id BIGSERIAL PRIMARY KEY, author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 category_id BIGINT REFERENCES forum_categories(id), title VARCHAR(255) NOT NULL, content TEXT NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'published', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS forum_comments (
 id BIGSERIAL PRIMARY KEY, post_id BIGINT NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
 author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, content TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS post_likes (
 id BIGSERIAL PRIMARY KEY, post_id BIGINT NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 UNIQUE(post_id,user_id)
);
CREATE TABLE IF NOT EXISTS notifications (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title VARCHAR(255) NOT NULL, message TEXT, type VARCHAR(50), is_read BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS refresh_tokens (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, revoked BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS reports (
 id BIGSERIAL PRIMARY KEY, reporter_id BIGINT REFERENCES users(id), target_type VARCHAR(30),
 target_id BIGINT, reason TEXT NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'open',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS admin_activity_logs (
 id BIGSERIAL PRIMARY KEY, admin_id BIGINT REFERENCES users(id), action VARCHAR(100) NOT NULL,
 details JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_student_department ON student_profiles(department);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_at);
CREATE INDEX IF NOT EXISTS idx_opportunities_deadline ON opportunities(deadline);
CREATE INDEX IF NOT EXISTS idx_posts_created ON forum_posts(created_at);
INSERT INTO universities(name,slug,location,description)
VALUES ('Bahria University Lahore Campus','bahria-lahore','Lahore, Pakistan','Bahria University Lahore Campus')
ON CONFLICT (slug) DO NOTHING;
INSERT INTO forum_categories(name) VALUES ('General'),('Academics'),('Career') ON CONFLICT(name) DO NOTHING;
)SQL";
        PGresult* init = PQexec(setup, schema);
        if (PQresultStatus(init) != PGRES_COMMAND_OK && PQresultStatus(init) != PGRES_TUPLES_OK) {
            std::cerr << "Database schema initialization failed: " << PQerrorMessage(setup) << "\n";
        }
        PQclear(init);
        PQfinish(setup);
    } else if (setup) {
        PQfinish(setup);
    }

    CROW_ROUTE(app, "/api/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        response["service"] = "UniBridge API";
        response["message"] = "Backend is running";
        return response;
    });

    CROW_ROUTE(app, "/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        return response;
    });
    CROW_ROUTE(app, "/api/v1/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        response["service"] = "UniBridge API";
        response["message"] = "Backend is running";
        return response;
    });

    CROW_ROUTE(app, "/api/<path>").methods("OPTIONS"_method)
    ([](const crow::request&, const std::string&) {
        return crow::response(204);
    });

    CROW_ROUTE(app, "/api/v1/auth/register").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string name = body.value("fullName", body.value("name", ""));
        std::string email = body.value("email", "");
        std::string password = body.value("password", "");
        std::transform(email.begin(), email.end(), email.begin(), [](unsigned char c){ return static_cast<char>(std::tolower(c)); });
        if (name.empty() || !validEmail(email)) return fail(400, "Full name and a valid email are required");
        if (password.size() < 8) return fail(400, "Password must be at least 8 characters");
        std::string hash = hashPassword(password);
        if (hash.empty()) return fail(500, "Password could not be hashed");

        PGresult* existing = db.query("SELECT id FROM users WHERE email=$1",
                                      {email});
        if (!existing) return databaseError(existing);
        if (PQresultStatus(existing) != PGRES_TUPLES_OK) return databaseError(existing);
        if (PQntuples(existing) > 0) {
            PQclear(existing);
            return fail(409, "An account with this email already exists");
        }
        PQclear(existing);

        PGresult* result = db.query(
            "INSERT INTO users(full_name,email,password_hash,role,status)"
            " VALUES($1,$2,$3,'student','active') RETURNING id,full_name,email,role,status",
            {name, email, hash});
        if (!result) return databaseError(result);
        if (PQresultStatus(result) != PGRES_TUPLES_OK) {
            std::string message = PQresultStatus(result) == PGRES_FATAL_ERROR ? "Registration failed" : "Database error";
            PQclear(result);
            return fail(409, message);
        }
        json user = rowToJson(result, 0);
        std::string id = user.value("id", "");
        if (!id.empty()) {
            std::string department = body.value("department", "");
            int semester = body.value("semester", 0);
            db.query("INSERT INTO student_profiles(user_id,department,semester)"
                     " VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE "
                     "SET department=EXCLUDED.department,semester=EXCLUDED.semester",
                     {id, department, std::to_string(semester)});
        }
        PQclear(result);
        return created({{"user", user}}, "Account created successfully");
    });

    CROW_ROUTE(app, "/api/auth/register").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string name = body.value("fullName", body.value("name", ""));
        std::string email = body.value("email", "");
        std::string password = body.value("password", "");
        std::transform(email.begin(), email.end(), email.begin(), [](unsigned char c){ return static_cast<char>(std::tolower(c)); });
        if (name.empty() || !validEmail(email) || password.size() < 8)
            return fail(400, "Invalid registration details");
        PGresult* existing = db.query("SELECT id FROM users WHERE email=$1", {email});
        if (!existing) return databaseError(existing);
        if (PQntuples(existing) > 0) { PQclear(existing); return fail(409, "An account with this email already exists"); }
        PQclear(existing);
        PGresult* result = db.query(
            "INSERT INTO users(full_name,email,password_hash,role,status)"
            " VALUES($1,$2,$3,'student','active') RETURNING id,full_name,email,role,status",
            {name, email, hashPassword(password)});
        if (!result) return databaseError(result);
        if (PQresultStatus(result) != PGRES_TUPLES_OK) { PQclear(result); return fail(409, "Registration failed"); }
        json user = rowToJson(result, 0);
        std::string id = user.value("id", "");
        db.query("INSERT INTO student_profiles(user_id,department,semester) VALUES($1,$2,$3)"
                 " ON CONFLICT(user_id) DO UPDATE SET department=EXCLUDED.department,semester=EXCLUDED.semester",
                 {id, body.value("department", ""), std::to_string(body.value("semester", 0))});
        PQclear(result);
        return created({{"user", user}}, "Account created successfully");
    });

    CROW_ROUTE(app, "/api/v1/auth/login").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string email = body.value("email", "");
        std::string password = body.value("password", "");
        std::transform(email.begin(), email.end(), email.begin(), [](unsigned char c){ return static_cast<char>(std::tolower(c)); });
        if (!validEmail(email) || password.empty()) return fail(400, "Email and password are required");
        PGresult* result = db.query(
            "SELECT id,full_name,email,password_hash,role,status FROM users WHERE email=$1",
            {email});
        if (!result) return databaseError(result);
        if (PQresultStatus(result) != PGRES_TUPLES_OK || PQntuples(result) == 0) {
            PQclear(result);
            return fail(401, "Invalid email or password");
        }
        json stored = rowToJson(result, 0);
        std::string hash = stored.value("password_hash", "");
        std::string status = stored.value("status", "");
        if (!verifyPassword(password, hash) || status == "suspended") {
            PQclear(result);
            return fail(status == "suspended" ? 403 : 401,
                        status == "suspended" ? "This account is suspended" : "Invalid email or password");
        }
        std::string id = stored.value("id", "");
        std::string role = stored.value("role", "student");
        json user = {{"id", id}, {"fullName", stored.value("full_name", "")},
                     {"email", stored.value("email", "")}, {"role", role}};
        std::string access = createJwt(id, role, 900);
        std::string refresh = randomToken();
        if (!access.empty()) {
            std::string refreshHash = b64url(hmacSha256(env("JWT_SECRET"), refresh));
            db.query("INSERT INTO refresh_tokens(user_id,token_hash,expires_at)"
                     " VALUES($1,$2,NOW() + INTERVAL '30 days')",
                     {id, refreshHash});
        }
        PQclear(result);
        if (access.empty()) return fail(500, "Authentication is not configured");
        return ok({{"user", user}, {"accessToken", access}, {"refreshToken", refresh},
                   {"token", access}, {"role", role}});
    });

    CROW_ROUTE(app, "/api/auth/login").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string email = body.value("email", "");
        std::string password = body.value("password", "");
        PGresult* result = db.query("SELECT id,full_name,email,password_hash,role,status FROM users WHERE email=$1", {email});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(401, "Invalid email or password"); }
        json stored = rowToJson(result, 0);
        if (!verifyPassword(password, stored.value("password_hash", "")) ||
            stored.value("status", "") == "suspended") {
            PQclear(result); return fail(401, "Invalid email or password");
        }
        std::string id = stored.value("id", ""), role = stored.value("role", "student");
        json user = {{"id", id}, {"fullName", stored.value("full_name", "")},
                     {"email", stored.value("email", "")}, {"role", role}};
        std::string access = createJwt(id, role, 900);
        PQclear(result);
        return access.empty() ? fail(500, "Authentication is not configured")
                              : ok({{"user", user}, {"accessToken", access}, {"token", access}, {"role", role}});
    });

    CROW_ROUTE(app, "/api/v1/auth/me")
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        std::string id = (*auth).value("sub", "");
        PGresult* result = db.query("SELECT id,full_name,email,role,status FROM users WHERE id=$1", {id});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(401, "Account not found"); }
        json user = rowToJson(result, 0);
        user["fullName"] = user.value("full_name", "");
        PQclear(result);
        return ok({{"user", user}, {"id", user.value("id", "")}, {"fullName", user.value("fullName", "")},
                   {"email", user.value("email", "")}, {"role", user.value("role", "")}});
    });
    CROW_ROUTE(app, "/api/auth/me")
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        PGresult* result = db.query("SELECT id,full_name,email,role,status FROM users WHERE id=$1",
                                    {(*auth).value("sub", "")});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(401, "Account not found"); }
        json user = rowToJson(result, 0);
        user["fullName"] = user.value("full_name", "");
        PQclear(result);
        return ok({{"user", user}, {"role", user.value("role", "")}, {"fullName", user.value("fullName", "")},
                   {"email", user.value("email", "")}, {"id", user.value("id", "")}});
    });

    CROW_ROUTE(app, "/api/v1/auth/logout").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        std::string token = body.is_object() ? body.value("refreshToken", "") : "";
        if (!token.empty()) {
            PGresult* result = db.query("UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",
                                        {b64url(hmacSha256(env("JWT_SECRET"), token))});
            if (!result) return databaseError(result);
            if (PQresultStatus(result) != PGRES_COMMAND_OK) return databaseError(result);
            PQclear(result);
        }
        return ok(nullptr, "Logged out successfully");
    });
    CROW_ROUTE(app, "/api/auth/logout").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body = bodyJson(req);
        std::string token = body.is_object() ? body.value("refreshToken", "") : "";
        if (!token.empty()) {
            PGresult* result = db.query("UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",
                                        {b64url(hmacSha256(env("JWT_SECRET"), token))});
            if (!result) return databaseError(result);
            if (PQresultStatus(result) != PGRES_COMMAND_OK) return databaseError(result);
            PQclear(result);
        }
        return ok(nullptr, "Logged out successfully");
    });

    CROW_ROUTE(app, "/api/v1/students/me")
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        PGresult* result = db.query(
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio,"
            "sp.skills,sp.interests,sp.profile_picture_url,sp.visibility "
            "FROM users u LEFT JOIN student_profiles sp ON sp.user_id=u.id WHERE u.id=$1",
            {(*auth).value("sub", "")});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(404, "Student profile not found"); }
        json profile = rowToJson(result, 0);
        profile["fullName"] = profile.value("full_name", "");
        PQclear(result);
        return ok(profile);
    });

    CROW_ROUTE(app, "/api/profile/me")
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        PGresult* result = db.query(
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio,"
            "sp.skills,sp.interests,sp.profile_picture_url,sp.visibility "
            "FROM users u LEFT JOIN student_profiles sp ON sp.user_id=u.id WHERE u.id=$1",
            {(*auth).value("sub", "")});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(404, "Profile not found"); }
        json profile = rowToJson(result, 0);
        profile["fullName"] = profile.value("full_name", "");
        PQclear(result);
        return ok(profile);
    });

    CROW_ROUTE(app, "/api/profile/me").methods("PUT"_method)
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string id = (*auth).value("sub", "");
        PGresult* result = db.query(
            "INSERT INTO student_profiles(user_id,department,semester,bio,profile_picture_url,visibility)"
            " VALUES($1,$2,$3,$4,$5,$6)"
            " ON CONFLICT(user_id) DO UPDATE SET department=EXCLUDED.department,semester=EXCLUDED.semester,"
            "bio=EXCLUDED.bio,profile_picture_url=EXCLUDED.profile_picture_url,"
            "visibility=EXCLUDED.visibility,updated_at=NOW()",
            {id, body.value("department", ""), std::to_string(body.value("semester", 0)),
             body.value("bio", ""), body.value("profilePictureUrl", ""), body.value("visibility", "public")});
        if (!result) return databaseError(result);
        PQclear(result);
        return ok(nullptr, "Profile updated successfully");
    });

    CROW_ROUTE(app, "/api/v1/students/me").methods("PUT"_method)
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401, "Authentication required");
        json body = bodyJson(req);
        if (!body.is_object()) return fail(400, "A valid JSON request body is required");
        std::string id = (*auth).value("sub", "");
        PGresult* result = db.query(
            "INSERT INTO student_profiles(user_id,department,semester,bio,profile_picture_url,visibility)"
            " VALUES($1,$2,$3,$4,$5,$6)"
            " ON CONFLICT(user_id) DO UPDATE SET department=EXCLUDED.department,semester=EXCLUDED.semester,"
            "bio=EXCLUDED.bio,profile_picture_url=EXCLUDED.profile_picture_url,visibility=EXCLUDED.visibility",
            {id, body.value("department", ""), std::to_string(body.value("semester", 0)),
             body.value("bio", ""), body.value("profilePictureUrl", ""), body.value("visibility", "public")});
        if (!result) return databaseError(result);
        PQclear(result);
        return ok(nullptr, "Profile updated successfully");
    });

    CROW_ROUTE(app, "/api/v1/students")
    ([&db](const crow::request& req) {
        std::string department = req.url_params.get("department") ? req.url_params.get("department") : "";
        std::string search = req.url_params.get("search") ? req.url_params.get("search") : "";
        std::ostringstream sql;
        sql << "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio,sp.profile_picture_url "
            << "FROM users u JOIN student_profiles sp ON sp.user_id=u.id "
            << "WHERE u.status='active' AND sp.visibility='public'";
        std::vector<std::string> params;
        if (!department.empty()) {
            params.push_back(department);
            sql << " AND sp.department=$" << params.size();
        }
        if (!search.empty()) {
            params.push_back("%" + escapeLike(search) + "%");
            sql << " AND (u.full_name ILIKE $" << params.size() << " ESCAPE '\\\\'";
            sql << " OR sp.department ILIKE $" << params.size() << " ESCAPE '\\\\')";
        }
        sql << " ORDER BY u.full_name LIMIT 100";
        PGresult* result = db.query(sql.str().c_str(), params);
        if (!result) return databaseError(result);
        if (PQresultStatus(result) != PGRES_TUPLES_OK) { PQclear(result); return databaseError(nullptr); }
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) {
            json item = rowToJson(result, i);
            item["fullName"] = item.value("full_name", "");
            items.push_back(item);
        }
        PQclear(result);
        return ok({{"items", items}});
    });
    CROW_ROUTE(app, "/api/students")
    ([&db](const crow::request& req) {
        std::string search = req.url_params.get("search") ? req.url_params.get("search") : "";
        std::string sql = "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio "
                          "FROM users u JOIN student_profiles sp ON sp.user_id=u.id "
                          "WHERE u.status='active' AND sp.visibility='public'";
        std::vector<std::string> params;
        if (!search.empty()) {
            params.push_back("%" + escapeLike(search) + "%");
            sql += " AND u.full_name ILIKE $1 ESCAPE '\\'";
        }
        sql += " ORDER BY u.full_name LIMIT 100";
        PGresult* result = db.query(sql.c_str(), params);
        if (!result) return databaseError(result);
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) {
            json item = rowToJson(result, i);
            item["fullName"] = item.value("full_name", "");
            items.push_back(item);
        }
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/students/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio,"
            "sp.profile_picture_url,sp.visibility FROM users u "
            "JOIN student_profiles sp ON sp.user_id=u.id WHERE u.id=$1",
            {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(404, "Student not found"); }
        json student = rowToJson(result, 0);
        student["fullName"] = student.value("full_name", "");
        PQclear(result);
        return ok(student);
    });
    CROW_ROUTE(app, "/api/students/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query("SELECT u.id,u.full_name,u.email,sp.department,sp.semester "
                                    "FROM users u JOIN student_profiles sp ON sp.user_id=u.id WHERE u.id=$1",
                                    {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result) == 0) { PQclear(result); return fail(404, "Student not found"); }
        json student = rowToJson(result, 0);
        PQclear(result);
        return ok(student);
    });

    CROW_ROUTE(app, "/api/v1/events")
    ([&db](const crow::request& req) {
        std::string search = req.url_params.get("search") ? req.url_params.get("search") : "";
        std::string sql = "SELECT id,title,description,location,start_at,end_at,capacity,status "
                          "FROM events WHERE status!='cancelled'";
        std::vector<std::string> params;
        if (!search.empty()) { params.push_back("%" + escapeLike(search) + "%"); sql += " AND title ILIKE $1 ESCAPE '\\'"; }
        sql += " ORDER BY start_at ASC NULLS LAST LIMIT 100";
        PGresult* result = db.query(sql.c_str(), params);
        if (!result) return databaseError(result);
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items", items}});
    });
    CROW_ROUTE(app, "/api/events")
    ([&db](const crow::request& req) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE status!='cancelled' ORDER BY start_at ASC NULLS LAST LIMIT 100");
        if (!result) return databaseError(result);
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items", items}});
    });
    CROW_ROUTE(app, "/api/v1/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE id=$1", {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result)==0) { PQclear(result); return fail(404,"Event not found"); }
        json event = rowToJson(result,0);
        PQclear(result);
        return ok(event);
    });
    CROW_ROUTE(app, "/api/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE id=$1", {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result)==0) { PQclear(result); return fail(404,"Event not found"); }
        json event = rowToJson(result,0);
        PQclear(result);
        return ok(event);
    });
    CROW_ROUTE(app, "/api/v1/events").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401,"Authentication required");
        std::string role = (*auth).value("role","");
        if (role!="admin" && role!="administrator" && role!="university_admin")
            return fail(403,"Only authorized users can create events");
        json body=bodyJson(req);
        if (!body.is_object()) return fail(400,"A valid JSON request body is required");
        std::string title=body.value("title","");
        if(title.empty()) return fail(400,"Event title is required");
        PGresult* result=db.query(
            "INSERT INTO events(title,description,location,start_at,end_at,capacity,organizer_id)"
            " VALUES($1,$2,$3,NULLIF($4,'')::timestamptz,NULLIF($5,'')::timestamptz,"
            "NULLIF($6,'')::integer,$7) RETURNING id",
            {title,body.value("description",""),body.value("location",""),
             body.value("startAt",body.value("start_at","")),body.value("endAt",body.value("end_at","")),
             std::to_string(body.value("capacity",0)),(*auth).value("sub","")});
        if(!result) return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create event");}
        json event=rowToJson(result,0); PQclear(result);
        return created(event,"Event created successfully");
    });
    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req); if(!auth)return fail(401,"Authentication required");
        std::string uid=(*auth).value("sub","");
        PGresult* event=db.query("SELECT capacity,(SELECT count(*) FROM event_registrations er "
                                 "WHERE er.event_id=events.id AND er.status='registered') FROM events "
                                 "WHERE id=$1 AND status!='cancelled",{std::to_string(id)});
        if(!event)return databaseError(event);
        if(PQntuples(event)==0){PQclear(event);return fail(404,"Event not found");}
        int capacity=std::stoi(PQgetvalue(event,0,0));
        int count=std::stoi(PQgetvalue(event,0,1));
        PQclear(event);
        if(capacity>0&&count>=capacity)return fail(409,"Event is full");
        PGresult* result=db.query("INSERT INTO event_registrations(event_id,user_id,status)"
                                  " VALUES($1,$2,'registered') ON CONFLICT(event_id,user_id)"
                                  " DO UPDATE SET status='registered' RETURNING id",
                                  {std::to_string(id),uid});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(409,"Could not register");}
        PQclear(result);
        db.query("INSERT INTO notifications(user_id,title,message,type)"
                 " VALUES($1,'Event registration','You are registered for an event','event')",{uid});
        return created(nullptr,"Registered successfully");
    });
    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("DELETE"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req); if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE event_registrations SET status='cancelled' WHERE event_id=$1 AND user_id=$2",
                 {std::to_string(id),(*auth).value("sub","")});
        return ok(nullptr,"Registration cancelled");
    });

    CROW_ROUTE(app, "/api/v1/opportunities")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT id,title,type,organization,description,location,deadline,status FROM opportunities "
                        "WHERE status='open'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND title ILIKE $1 ESCAPE '\\'";}
        sql+=" ORDER BY created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);
        json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/opportunities")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,title,type,organization,description,location,deadline,status "
                                  "FROM opportunities WHERE status='open' ORDER BY created_at DESC LIMIT 100");
        if(!result)return databaseError(result);
        json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/opportunities/<int>")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query("SELECT id,title,type,organization,description,location,deadline,status "
                                  "FROM opportunities WHERE id=$1",{std::to_string(id)});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(404,"Opportunity not found");}
        json item=rowToJson(result,0);PQclear(result);return ok(item);
    });
    CROW_ROUTE(app, "/api/v1/opportunities").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="university_admin")return fail(403,"Only authorized users can manage opportunities");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        PGresult* result=db.query(
            "INSERT INTO opportunities(title,type,organization,description,location,deadline,creator_id)"
            " VALUES($1,$2,$3,$4,$5,NULLIF($6,'')::timestamptz,$7) RETURNING id",
            {body.value("title",""),body.value("type","internship"),body.value("organization",""),
             body.value("description",""),body.value("location",""),
             body.value("deadline",""),(*auth).value("sub","")});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create opportunity");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Opportunity created successfully");
    });
    CROW_ROUTE(app, "/api/v1/opportunities/<int>/apply").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);PGresult* result=db.query(
            "INSERT INTO opportunity_applications(opportunity_id,user_id,cover_letter,status)"
            " VALUES($1,$2,$3,'submitted') ON CONFLICT(opportunity_id,user_id)"
            " DO UPDATE SET cover_letter=EXCLUDED.cover_letter,status='submitted',created_at=NOW() RETURNING id",
            {std::to_string(id),(*auth).value("sub",""),body.is_object()?body.value("coverLetter",body.value("cover_letter","")):""});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(409,"Could not submit application");}
        PQclear(result);
        return created(nullptr,"Application submitted successfully");
    });
    CROW_ROUTE(app, "/api/v1/applications/me")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query(
            "SELECT oa.id,oa.opportunity_id,oa.status,oa.created_at,o.title,o.organization,o.type "
            "FROM opportunity_applications oa JOIN opportunities o ON o.id=oa.opportunity_id "
            "WHERE oa.user_id=$1 ORDER BY oa.created_at DESC",
            {(*auth).value("sub","")});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/mentorship/requests").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        std::string mentorId=std::to_string(body.value("mentorId",body.value("mentor_id",0)));
        if(body.contains("mentorId")&&body["mentorId"].is_string())mentorId=body["mentorId"].get<std::string>();
        PGresult* result=db.query(
            "INSERT INTO mentorship_requests(student_id,mentor_id,message,status)"
            " VALUES($1,$2,$3,'pending') ON CONFLICT(student_id,mentor_id)"
            " DO UPDATE SET message=EXCLUDED.message,status='pending',updated_at=NOW() RETURNING id",
            {(*auth).value("sub",""),mentorId,body.value("message","")});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(409,"Could not create request");}
        json item=rowToJson(result,0);PQclear(result);
        db.query("INSERT INTO notifications(user_id,title,message,type) VALUES($1,'Mentorship request',"
                 "'A student sent you a mentorship request','mentorship')",{mentorId});
        return created(item,"Mentorship request submitted");
    });
    CROW_ROUTE(app, "/api/v1/mentorship/requests")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string uid=(*auth).value("sub","");
        PGresult* result=db.query(
            "SELECT mr.id,mr.student_id,mr.mentor_id,mr.message,mr.status,mr.created_at,"
            "su.full_name AS student_name,mu.full_name AS mentor_name "
            "FROM mentorship_requests mr "
            "JOIN users su ON su.id=mr.student_id JOIN users mu ON mu.id=mr.mentor_id "
            "WHERE mr.student_id=$1 OR mr.mentor_id=$1 ORDER BY mr.created_at DESC",{uid});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/mentorship-requests")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query(
            "SELECT mr.id,mr.student_id,mr.mentor_id,mr.message,mr.status,mr.created_at,"
            "su.full_name AS student_name,mu.full_name AS mentor_name "
            "FROM mentorship_requests mr JOIN users su ON su.id=mr.student_id "
            "JOIN users mu ON mu.id=mr.mentor_id "
            "WHERE mr.student_id=$1 OR mr.mentor_id=$1 ORDER BY mr.created_at DESC",
            {(*auth).value("sub","")});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/mentorship-requests").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        std::string mentorId=std::to_string(body.value("mentorId",0));
        PGresult* result=db.query(
            "INSERT INTO mentorship_requests(student_id,mentor_id,message,status)"
            " VALUES($1,$2,$3,'pending') ON CONFLICT(student_id,mentor_id)"
            " DO UPDATE SET message=EXCLUDED.message,status='pending' RETURNING id",
            {(*auth).value("sub",""),mentorId,body.value("message","")});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(409,"Could not create request");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Request submitted");
    });

    CROW_ROUTE(app, "/api/v1/forum/categories")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,name,description FROM forum_categories ORDER BY name");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/forum/posts")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT p.id,p.title,p.content,p.status,p.created_at,p.author_id,"
                        "u.full_name AS author_name,c.name AS category "
                        "FROM forum_posts p JOIN users u ON u.id=p.author_id "
                        "LEFT JOIN forum_categories c ON c.id=p.category_id "
                        "WHERE p.status='published'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND (p.title ILIKE $1 ESCAPE '\\' OR p.content ILIKE $1 ESCAPE '\\')";}
        sql+=" ORDER BY p.created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/forum/posts")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT p.id,p.title,p.content,p.status,p.created_at,p.author_id,"
                        "u.full_name AS author_name,c.name AS category "
                        "FROM forum_posts p JOIN users u ON u.id=p.author_id "
                        "LEFT JOIN forum_categories c ON c.id=p.category_id "
                        "WHERE p.status='published'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND p.title ILIKE $1 ESCAPE '\\'";}
        sql+=" ORDER BY p.created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/forum/posts").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        std::string title=body.value("title",""),content=body.value("content","");
        if(title.empty()||content.empty())return fail(400,"Title and content are required");
        PGresult* result=db.query(
            "INSERT INTO forum_posts(author_id,category_id,title,content,status)"
            " VALUES($1,(SELECT id FROM forum_categories WHERE name=$2 LIMIT 1),$3,$4,'published') RETURNING id",
            {(*auth).value("sub",""),body.value("category","General"),title,content});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create post");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Post created successfully");
    });
    CROW_ROUTE(app, "/api/forum/posts").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        PGresult* result=db.query(
            "INSERT INTO forum_posts(author_id,category_id,title,content,status)"
            " VALUES($1,(SELECT id FROM forum_categories WHERE name=$2 LIMIT 1),$3,$4,'published') RETURNING id",
            {(*auth).value("sub",""),body.value("category","General"),body.value("title",""),body.value("content","")});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(400,"Could not create post");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Post created successfully");
    });
    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query(
            "SELECT c.id,c.content,c.created_at,c.author_id,u.full_name AS author_name "
            "FROM forum_comments c JOIN users u ON u.id=c.author_id "
            "WHERE c.post_id=$1 ORDER BY c.created_at ASC",{std::to_string(id)});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/forum/posts/<int>/comments")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query(
            "SELECT c.id,c.content,c.created_at,c.author_id,u.full_name AS author_name "
            "FROM forum_comments c JOIN users u ON u.id=c.author_id "
            "WHERE c.post_id=$1 ORDER BY c.created_at ASC",{std::to_string(id)});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);std::string content=body.is_object()?body.value("content",""):"";
        if(content.empty())return fail(400,"Comment content is required");
        PGresult* result=db.query("INSERT INTO forum_comments(post_id,author_id,content)"
                                  " VALUES($1,$2,$3) RETURNING id",
                                  {std::to_string(id),(*auth).value("sub",""),content});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not add comment");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Comment added");
    });
    CROW_ROUTE(app, "/api/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);std::string content=body.is_object()?body.value("content",""):"";
        PGresult* result=db.query("INSERT INTO forum_comments(post_id,author_id,content)"
                                  " VALUES($1,$2,$3) RETURNING id",
                                  {std::to_string(id),(*auth).value("sub",""),content});
        if(!result)return databaseError(result);
        json item=rowToJson(result,0);PQclear(result);return created(item,"Comment added");
    });

    CROW_ROUTE(app, "/api/v1/universities")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,name,slug,location,website,description FROM universities ORDER BY name");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/universities/<int>")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query("SELECT id,name,slug,location,website,description FROM universities WHERE id=$1",
                                  {std::to_string(id)});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(404,"University not found");}
        json item=rowToJson(result,0);PQclear(result);return ok(item);
    });
    CROW_ROUTE(app, "/api/v1/universities/<int>/departments")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query("SELECT id,name,code,description FROM departments WHERE university_id=$1 ORDER BY name",
                                  {std::to_string(id)});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/university/departments")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,name,code,description FROM departments ORDER BY name");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/university/societies")
    ([](const crow::request&) {
        return ok({{"items", json::array()}});
    });
    CROW_ROUTE(app, "/api/university/contacts")
    ([](const crow::request&) {
        return ok({{"items", json::array()}});
    });

    CROW_ROUTE(app, "/api/v1/notifications")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query("SELECT id,title,message,type,is_read,created_at FROM notifications "
                                  "WHERE user_id=$1 ORDER BY created_at DESC",{(*auth).value("sub","")});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/v1/notifications/unread-count")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query("SELECT count(*) FROM notifications WHERE user_id=$1 AND is_read=false",
                                  {(*auth).value("sub","")});
        if(!result)return databaseError(result);int count=std::stoi(PQgetvalue(result,0,0));PQclear(result);
        return ok({{"count",count}});
    });
    CROW_ROUTE(app, "/api/v1/notifications/read-all").methods("PATCH"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE notifications SET is_read=true WHERE user_id=$1",{(*auth).value("sub","")});
        return ok(nullptr,"Notifications marked as read");
    });
    CROW_ROUTE(app, "/api/v1/notifications/<int>/read").methods("PATCH"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2",
                 {std::to_string(id),(*auth).value("sub","")});
        return ok(nullptr,"Notification marked as read");
    });

    CROW_ROUTE(app, "/api/v1/admin/dashboard")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator"&&role!="university_admin")
            return fail(403,"Administrator access required");
        PGresult* users=db.query("SELECT count(*) FROM users");
        PGresult* events=db.query("SELECT count(*) FROM events");
        PGresult* opps=db.query("SELECT count(*) FROM opportunities");
        PGresult* posts=db.query("SELECT count(*) FROM forum_posts");
        if(!users||!events||!opps||!posts)return databaseError(nullptr);
        json data;
        data["users"] = std::stoi(PQgetvalue(users,0,0));
        data["events"] = std::stoi(PQgetvalue(events,0,0));
        data["opportunities"] = std::stoi(PQgetvalue(opps,0,0));
        data["forumPosts"] = std::stoi(PQgetvalue(posts,0,0));
        PQclear(users);PQclear(events);PQclear(opps);PQclear(posts);
        return ok(data);
    });
    CROW_ROUTE(app, "/api/admin/dashboard")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator")return fail(403,"Administrator access required");
        PGresult* users=db.query("SELECT count(*) FROM users");
        PGresult* events=db.query("SELECT count(*) FROM events");
        PGresult* opps=db.query("SELECT count(*) FROM opportunities");
        PGresult* posts=db.query("SELECT count(*) FROM forum_posts");
        if(!users||!events||!opps||!posts)return databaseError(nullptr);
        json data;
        data["users"] = std::stoi(PQgetvalue(users,0,0));
        data["events"] = std::stoi(PQgetvalue(events,0,0));
        data["opportunities"] = std::stoi(PQgetvalue(opps,0,0));
        data["forumPosts"] = std::stoi(PQgetvalue(posts,0,0));
        PQclear(users);PQclear(events);PQclear(opps);PQclear(posts);
        return ok(data);
    });
    CROW_ROUTE(app, "/api/v1/admin/users")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator"&&role!="university_admin")
            return fail(403,"Administrator access required");
        PGresult* result=db.query("SELECT id,full_name,email,role,status,created_at FROM users ORDER BY created_at DESC");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i){json item=rowToJson(result,i);item["fullName"]=item.value("full_name","");items.push_back(item);}
        PQclear(result);return ok({{"items",items}});
    });
    CROW_ROUTE(app, "/api/admin/users")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator")return fail(403,"Administrator access required");
        PGresult* result=db.query("SELECT id,full_name,email,role,status,created_at FROM users ORDER BY created_at DESC");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i){json item=rowToJson(result,i);item["fullName"]=item.value("full_name","");items.push_back(item);}
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/auth/forgot-password").methods("POST"_method)
    ([](const crow::request&) {
        return ok(nullptr,"If an account exists, password reset instructions will be sent");
    });
    CROW_ROUTE(app, "/api/v1/auth/reset-password").methods("POST"_method)
    ([](const crow::request&) {
        return fail(501,"Password reset requires a configured email service");
    });
    CROW_ROUTE(app, "/api/v1/auth/refresh").methods("POST"_method)
    ([&db](const crow::request& req) {
        json body=bodyJson(req);if(!body.is_object())return fail(400,"Refresh token is required");
        std::string refresh=body.value("refreshToken",body.value("refresh_token",""));
        if(refresh.empty())return fail(400,"Refresh token is required");
        std::string hash=b64url(hmacSha256(env("JWT_SECRET"),refresh));
        PGresult* result=db.query(
            "SELECT u.id,u.role FROM refresh_tokens rt JOIN users u ON u.id=rt.user_id "
            "WHERE rt.token_hash=$1 AND rt.revoked=false AND rt.expires_at>NOW()",
            {hash});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(401,"Refresh token is invalid or expired");}
        std::string id=PQgetvalue(result,0,0),role=PQgetvalue(result,0,1);PQclear(result);
        db.query("UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",{hash});
        std::string next=randomToken(),access=createJwt(id,role,900);
        db.query("INSERT INTO refresh_tokens(user_id,token_hash,expires_at)"
                 " VALUES($1,$2,NOW()+INTERVAL '30 days')",
                 {id,b64url(hmacSha256(env("JWT_SECRET"),next))});
        return ok({{"accessToken",access},{"refreshToken",next},{"token",access}});
    });

    app.bindaddr(env("APP_HOST", "0.0.0.0"))
       .port(static_cast<uint16_t>(std::stoi(env("APP_PORT", "18080"))))
       .multithreaded()
       .run();
    return 0;
}
