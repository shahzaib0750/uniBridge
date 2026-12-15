#include "admin.h"

#include "database.h"
#include "helpers.h"

bool isAdministrator(const std::string& role, bool allowUniversityAdmin) {
    if (role == "admin" || role == "administrator" ||
        role == "super_administrator") {
        return true;
    }
    if (allowUniversityAdmin && role == "university_admin") {
        return true;
    }
    return false;
}

crow::response adminDashboard(Database& db,
                              const crow::request& request,
                              bool allowUniversityAdmin) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }
    if (!isAdministrator(auth.data.value("role", ""),
                          allowUniversityAdmin)) {
        return fail(403, "Administrator access required");
    }

    const char* queries[4] = {
        "SELECT count(*) FROM users",
        "SELECT count(*) FROM events",
        "SELECT count(*) FROM opportunities",
        "SELECT count(*) FROM forum_posts"
    };
    PGresult* results[4] = {nullptr, nullptr, nullptr, nullptr};
    bool available = true;

    for (int index = 0; index < 4; ++index) {
        results[index] = db.query(queries[index]);
        if (results[index] == nullptr) {
            available = false;
        }
    }
    if (!available) {
        for (int index = 0; index < 4; ++index) {
            if (results[index] != nullptr) {
                PQclear(results[index]);
            }
        }
        return databaseError(nullptr);
    }

    json data;
    data["users"] = stringToInt(PQgetvalue(results[0], 0, 0));
    data["events"] = stringToInt(PQgetvalue(results[1], 0, 0));
    data["opportunities"] = stringToInt(PQgetvalue(results[2], 0, 0));
    data["forumPosts"] = stringToInt(PQgetvalue(results[3], 0, 0));
    for (int index = 0; index < 4; ++index) {
        PQclear(results[index]);
    }
    return ok(data);
}

crow::response adminUsers(Database& db,
                          const crow::request& request,
                          bool allowUniversityAdmin) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }
    if (!isAdministrator(auth.data.value("role", ""),
                          allowUniversityAdmin)) {
        return fail(403, "Administrator access required");
    }

    PGresult* result = db.query(
        "SELECT id,full_name,email,role,status,created_at "
        "FROM users ORDER BY created_at DESC");
    if (result == nullptr) {
        return databaseError(result);
    }
    json items = rowsToJson(result);
    for (std::size_t index = 0; index < items.size(); ++index) {
        items[index]["fullName"] =
            items[index].value("full_name", "");
    }
    PQclear(result);
    return ok({{"items", items}});
}

void registerAdmin(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/admin/dashboard")
    ([&db](const crow::request& request) {
        return adminDashboard(db, request, true);
    });

    CROW_ROUTE(app, "/api/admin/dashboard")
    ([&db](const crow::request& request) {
        return adminDashboard(db, request, false);
    });

    CROW_ROUTE(app, "/api/v1/admin/users")
    ([&db](const crow::request& request) {
        return adminUsers(db, request, true);
    });

    CROW_ROUTE(app, "/api/admin/users")
    ([&db](const crow::request& request) {
        return adminUsers(db, request, false);
    });
}
