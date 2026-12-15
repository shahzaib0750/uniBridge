#include "universities.h"

#include "database.h"
#include "helpers.h"

void registerUniversities(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/universities")
    ([&db](const crow::request&) {
        PGresult* result = db.query(
            "SELECT id,name,slug,location,website,description "
            "FROM universities ORDER BY name");
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/universities/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT id,name,slug,location,website,description "
            "FROM universities WHERE id=$1",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(404, "University not found");
        }
        json item = rowToJson(result, 0);
        PQclear(result);
        return ok(item);
    });

    CROW_ROUTE(app, "/api/v1/universities/<int>/departments")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT id,name,code,description FROM departments "
            "WHERE university_id=$1 ORDER BY name",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/university/departments")
    ([&db](const crow::request&) {
        PGresult* result = db.query(
            "SELECT id,name,code,description "
            "FROM departments ORDER BY name");
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/university/societies")
    ([](const crow::request&) {
        return ok({{"items", json::array()}});
    });

    CROW_ROUTE(app, "/api/university/contacts")
    ([](const crow::request&) {
        return ok({{"items", json::array()}});
    });
}
