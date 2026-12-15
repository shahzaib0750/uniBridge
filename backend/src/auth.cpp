#include "auth.h"

#include "database.h"
#include "helpers.h"

std::string lowerCase(const std::string& text) {
    std::string result = text;
    for (std::size_t index = 0; index < result.size(); ++index) {
        char character = result[index];
        if (character >= 'A' && character <= 'Z') {
            result[index] = static_cast<char>(character - 'A' + 'a');
        }
    }
    return result;
}

crow::response registerAccount(Database& db, const crow::request& request,
                               bool detailedErrors) {
    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }

    std::string name = body.value("fullName", body.value("name", ""));
    std::string email = lowerCase(body.value("email", ""));
    std::string password = body.value("password", "");

    if (name.empty() || !validEmail(email)) {
        return fail(400, detailedErrors
                            ? "Full name and a valid email are required"
                            : "Invalid registration details");
    }
    if (password.size() < 8) {
        return fail(400, detailedErrors
                            ? "Password must be at least 8 characters"
                            : "Invalid registration details");
    }

    std::string passwordHash = hashPassword(password);
    if (passwordHash.empty()) {
        return fail(500, "Password could not be hashed");
    }

    PGresult* existing = db.query(
        "SELECT id FROM users WHERE email=$1",
        queryParameters(email));
    if (existing == nullptr) {
        return databaseError(existing);
    }
    if (PQresultStatus(existing) != PGRES_TUPLES_OK) {
        return databaseError(existing);
    }
    if (PQntuples(existing) > 0) {
        PQclear(existing);
        return fail(409, "An account with this email already exists");
    }
    PQclear(existing);

    PGresult* result = db.query(
        "INSERT INTO users(full_name,email,password_hash,role,status)"
        " VALUES($1,$2,$3,'student','active')"
        " RETURNING id,full_name,email,role,status",
        queryParameters(name, email, passwordHash));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(409, "Registration failed");
    }

    json user = rowToJson(result, 0);
    std::string id = user.value("id", "");
    if (!id.empty()) {
        std::string department = body.value("department", "");
        int semester = body.value("semester", 0);
        PGresult* profile = db.query(
            "INSERT INTO student_profiles(user_id,department,semester)"
            " VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE "
            "SET department=EXCLUDED.department,semester=EXCLUDED.semester",
            queryParameters(id, department, std::to_string(semester)));
        if (profile != nullptr) {
            PQclear(profile);
        }
    }
    PQclear(result);
    return created({{"user", user}}, "Account created successfully");
}

crow::response loginAccount(Database& db, const crow::request& request,
                            bool includeRefreshToken) {
    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }

    std::string email = body.value("email", "");
    std::string password = body.value("password", "");
    if (includeRefreshToken) {
        email = lowerCase(email);
    }
    if (!validEmail(email) || password.empty()) {
        return fail(400, "Email and password are required");
    }

    PGresult* result = db.query(
        "SELECT id,full_name,email,password_hash,role,status FROM users "
        "WHERE email=$1",
        queryParameters(email));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK ||
        PQntuples(result) == 0) {
        PQclear(result);
        return fail(401, "Invalid email or password");
    }

    json stored = rowToJson(result, 0);
    std::string status = stored.value("status", "");
    if (!verifyPassword(password, stored.value("password_hash", ""))) {
        PQclear(result);
        return fail(401, "Invalid email or password");
    }
    if (status == "suspended") {
        PQclear(result);
        return fail(includeRefreshToken ? 403 : 401,
                    includeRefreshToken ? "This account is suspended"
                                        : "Invalid email or password");
    }

    std::string id = stored.value("id", "");
    std::string role = stored.value("role", "student");
    json user = {
        {"id", id},
        {"fullName", stored.value("full_name", "")},
        {"email", stored.value("email", "")},
        {"role", role}
    };
    std::string accessToken = createJwt(id, role, 900);
    if (accessToken.empty()) {
        PQclear(result);
        return fail(500, "Authentication is not configured");
    }

    std::string refreshToken;
    if (includeRefreshToken) {
        refreshToken = randomToken();
        if (refreshToken.empty()) {
            PQclear(result);
            return fail(500, "A secure refresh token could not be created");
        }
        std::string refreshHash =
            b64url(hmacSha256(env("JWT_SECRET"), refreshToken));
        PGresult* saved = db.query(
            "INSERT INTO refresh_tokens(user_id,token_hash,expires_at)"
            " VALUES($1,$2,NOW() + INTERVAL '30 days')",
            queryParameters(id, refreshHash));
        if (saved != nullptr) {
            PQclear(saved);
        }
    }
    PQclear(result);

    json data = {
        {"user", user},
        {"accessToken", accessToken},
        {"token", accessToken},
        {"role", role}
    };
    if (includeRefreshToken) {
        data["refreshToken"] = refreshToken;
    }
    return ok(data);
}

crow::response currentUser(Database& db, const crow::request& request) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    std::string id = auth.data.value("sub", "");
    PGresult* result = db.query(
        "SELECT id,full_name,email,role,status FROM users WHERE id=$1",
        queryParameters(id));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQntuples(result) == 0) {
        PQclear(result);
        return fail(401, "Account not found");
    }

    json user = rowToJson(result, 0);
    user["fullName"] = user.value("full_name", "");
    PQclear(result);
    return ok({
        {"user", user},
        {"id", user.value("id", "")},
        {"fullName", user.value("fullName", "")},
        {"email", user.value("email", "")},
        {"role", user.value("role", "")}
    });
}

void registerAuth(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/auth/register").methods("POST"_method)
    ([&db](const crow::request& request) {
        return registerAccount(db, request, true);
    });

    CROW_ROUTE(app, "/api/auth/register").methods("POST"_method)
    ([&db](const crow::request& request) {
        return registerAccount(db, request, false);
    });

    CROW_ROUTE(app, "/api/v1/auth/login").methods("POST"_method)
    ([&db](const crow::request& request) {
        return loginAccount(db, request, true);
    });

    CROW_ROUTE(app, "/api/auth/login").methods("POST"_method)
    ([&db](const crow::request& request) {
        return loginAccount(db, request, false);
    });

    CROW_ROUTE(app, "/api/v1/auth/me")
    ([&db](const crow::request& request) {
        return currentUser(db, request);
    });

    CROW_ROUTE(app, "/api/auth/me")
    ([&db](const crow::request& request) {
        return currentUser(db, request);
    });

    CROW_ROUTE(app, "/api/v1/auth/logout").methods("POST"_method)
    ([&db](const crow::request& request) {
        json body = bodyJson(request);
        std::string token = body.is_object()
                                 ? body.value("refreshToken", "")
                                 : "";
        if (!token.empty()) {
            std::string hash =
                b64url(hmacSha256(env("JWT_SECRET"), token));
            PGresult* result = db.query(
                "UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",
                queryParameters(hash));
            if (result != nullptr) {
                PQclear(result);
            }
        }
        return ok(nullptr, "Logged out successfully");
    });

    CROW_ROUTE(app, "/api/auth/logout").methods("POST"_method)
    ([&db](const crow::request& request) {
        json body = bodyJson(request);
        std::string token = body.is_object()
                                 ? body.value("refreshToken", "")
                                 : "";
        if (!token.empty()) {
            std::string hash =
                b64url(hmacSha256(env("JWT_SECRET"), token));
            PGresult* result = db.query(
                "UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",
                queryParameters(hash));
            if (result != nullptr) {
                PQclear(result);
            }
        }
        return ok(nullptr, "Logged out successfully");
    });

    CROW_ROUTE(app, "/api/v1/auth/forgot-password").methods("POST"_method)
    ([](const crow::request&) {
        return ok(nullptr,
                  "If an account exists, password reset instructions "
                  "will be sent");
    });

    CROW_ROUTE(app, "/api/v1/auth/reset-password").methods("POST"_method)
    ([](const crow::request&) {
        return fail(501,
                    "Password reset requires a configured email service");
    });

    CROW_ROUTE(app, "/api/v1/auth/refresh").methods("POST"_method)
    ([&db](const crow::request& request) {
        json body = bodyJson(request);
        if (!body.is_object()) {
            return fail(400, "Refresh token is required");
        }

        std::string refreshToken =
            body.value("refreshToken", body.value("refresh_token", ""));
        if (refreshToken.empty()) {
            return fail(400, "Refresh token is required");
        }

        std::string hash =
            b64url(hmacSha256(env("JWT_SECRET"), refreshToken));
        PGresult* result = db.query(
            "SELECT u.id,u.role FROM refresh_tokens rt "
            "JOIN users u ON u.id=rt.user_id "
            "WHERE rt.token_hash=$1 AND rt.revoked=false "
            "AND rt.expires_at>NOW()",
            queryParameters(hash));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(401, "Refresh token is invalid or expired");
        }

        std::string id = PQgetvalue(result, 0, 0);
        std::string role = PQgetvalue(result, 0, 1);
        PQclear(result);

        PGresult* revoked = db.query(
            "UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1",
            queryParameters(hash));
        if (revoked != nullptr) {
            PQclear(revoked);
        }

        std::string nextRefreshToken = randomToken();
        std::string accessToken = createJwt(id, role, 900);
        if (nextRefreshToken.empty() || accessToken.empty()) {
            return fail(500, "Authentication is not configured");
        }

        std::string nextHash =
            b64url(hmacSha256(env("JWT_SECRET"), nextRefreshToken));
        PGresult* inserted = db.query(
            "INSERT INTO refresh_tokens(user_id,token_hash,expires_at)"
            " VALUES($1,$2,NOW()+INTERVAL '30 days')",
            queryParameters(id, nextHash));
        if (inserted != nullptr) {
            PQclear(inserted);
        }

        return ok({
            {"accessToken", accessToken},
            {"refreshToken", nextRefreshToken},
            {"token", accessToken}
        });
    });
}
