#include "auth.h"

#include "database.h"
#include "helpers.h"

void registerAuth(crow::App<CorsMiddleware>& app, Database& db) {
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
}
