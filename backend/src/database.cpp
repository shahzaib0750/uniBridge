#include "database.h"

#include "helpers.h"

#include <iostream>

Database::Database(std::string connection)
    : conninfo(connection) {}

PGconn* Database::connect() const {
    return PQconnectdb(conninfo.c_str());
}

QueryParameters queryParameters() {
    QueryParameters parameters = {0, {"", "", "", "", "", "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first) {
    QueryParameters parameters = {1, {first, "", "", "", "", "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second) {
    QueryParameters parameters = {2, {first, second, "", "", "", "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third) {
    QueryParameters parameters = {3, {first, second, third, "", "", "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth) {
    QueryParameters parameters = {
        4, {first, second, third, fourth, "", "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth) {
    QueryParameters parameters = {
        5, {first, second, third, fourth, fifth, "", "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth,
                                const std::string& sixth) {
    QueryParameters parameters = {
        6, {first, second, third, fourth, fifth, sixth, "", ""}};
    return parameters;
}

QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth,
                                const std::string& sixth,
                                const std::string& seventh) {
    QueryParameters parameters = {
        7, {first, second, third, fourth, fifth, sixth, seventh, ""}};
    return parameters;
}

PGresult* Database::query(const char* sql,
                          const QueryParameters& parameters) const {
    PGconn* connection = connect();
    if (!connection || PQstatus(connection) != CONNECTION_OK) {
        if (connection != nullptr) {
            PQfinish(connection);
        }
        return nullptr;
    }

    const char* values[8];
    int lengths[8];
    for (int index = 0; index < parameters.count; ++index) {
        values[index] = parameters.values[index].c_str();
        lengths[index] = static_cast<int>(parameters.values[index].size());
    }

    PGresult* result = PQexecParams(connection, sql, parameters.count,
                                    nullptr, values, lengths, nullptr, 0);
    PQfinish(connection);
    return result;
}

crow::response databaseError(PGresult* result) {
    if (result) PQclear(result);
    return fail(503, "Database is unavailable");
}

void initializeDatabase(const Database& db) {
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
}
