#include "notifications.h"

#include "database.h"
#include "helpers.h"

AuthUser requireUser(const crow::request& request) {
    return bearerUser(request);
}

void registerNotifications(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/notifications")
    ([&db](const crow::request& request) {
        AuthUser auth = requireUser(request);
        if (!auth.valid) {
            return fail(401, "Authentication required");
        }

        PGresult* result = db.query(
            "SELECT id,title,message,type,is_read,created_at "
            "FROM notifications WHERE user_id=$1 "
            "ORDER BY created_at DESC",
            queryParameters(auth.data.value("sub", "")));
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/notifications/unread-count")
    ([&db](const crow::request& request) {
        AuthUser auth = requireUser(request);
        if (!auth.valid) {
            return fail(401, "Authentication required");
        }

        PGresult* result = db.query(
            "SELECT count(*) FROM notifications "
            "WHERE user_id=$1 AND is_read=false",
            queryParameters(auth.data.value("sub", "")));
        if (result == nullptr) {
            return databaseError(result);
        }
        int count = stringToInt(PQgetvalue(result, 0, 0));
        PQclear(result);
        return ok({{"count", count}});
    });

    CROW_ROUTE(app, "/api/v1/notifications/read-all").methods("PATCH"_method)
    ([&db](const crow::request& request) {
        AuthUser auth = requireUser(request);
        if (!auth.valid) {
            return fail(401, "Authentication required");
        }

        PGresult* result = db.query(
            "UPDATE notifications SET is_read=true WHERE user_id=$1",
            queryParameters(auth.data.value("sub", "")));
        if (result != nullptr) {
            PQclear(result);
        }
        return ok(nullptr, "Notifications marked as read");
    });

    CROW_ROUTE(app, "/api/v1/notifications/<int>/read").methods("PATCH"_method)
    ([&db](const crow::request& request, int id) {
        AuthUser auth = requireUser(request);
        if (!auth.valid) {
            return fail(401, "Authentication required");
        }

        PGresult* result = db.query(
            "UPDATE notifications SET is_read=true "
            "WHERE id=$1 AND user_id=$2",
            queryParameters(std::to_string(id),
                            auth.data.value("sub", "")));
        if (result != nullptr) {
            PQclear(result);
        }
        return ok(nullptr, "Notification marked as read");
    });
}
