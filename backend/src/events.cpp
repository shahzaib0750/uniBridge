#include "events.h"

#include "database.h"
#include "helpers.h"

bool canManageEvents(const std::string& role) {
    if (role == "admin" || role == "administrator" ||
        role == "university_admin") {
        return true;
    }
    return false;
}

crow::response createEvent(Database& db, const crow::request& request) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }
    if (!canManageEvents(auth.data.value("role", ""))) {
        return fail(403, "Only authorized users can create events");
    }

    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }
    std::string title = body.value("title", "");
    if (title.empty()) {
        return fail(400, "Event title is required");
    }

    int capacity = body.value("capacity", 0);
    PGresult* result = db.query(
        "INSERT INTO events("
        "title,description,location,start_at,end_at,capacity,organizer_id)"
        " VALUES($1,$2,$3,NULLIF($4,'')::timestamptz,"
        "NULLIF($5,'')::timestamptz,NULLIF($6,'')::integer,$7)"
        " RETURNING id",
        queryParameters(
            title,
            body.value("description", ""),
            body.value("location", ""),
            body.value("startAt", body.value("start_at", "")),
            body.value("endAt", body.value("end_at", "")),
            std::to_string(capacity),
            auth.data.value("sub", "")));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(400, "Could not create event");
    }

    json event = rowToJson(result, 0);
    PQclear(result);
    return created(event, "Event created successfully");
}

crow::response registerForEvent(Database& db,
                                const crow::request& request,
                                int eventId) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    std::string id = std::to_string(eventId);
    std::string userId = auth.data.value("sub", "");
    PGresult* event = db.query(
        "SELECT capacity,"
        "(SELECT count(*) FROM event_registrations er "
        "WHERE er.event_id=events.id AND er.status='registered') "
        "FROM events WHERE id=$1 AND status!='cancelled'",
        queryParameters(id));
    if (event == nullptr) {
        return databaseError(event);
    }
    if (PQntuples(event) == 0) {
        PQclear(event);
        return fail(404, "Event not found");
    }

    int capacity = stringToInt(PQgetvalue(event, 0, 0));
    int registered = stringToInt(PQgetvalue(event, 0, 1));
    PQclear(event);
    if (capacity > 0 && registered >= capacity) {
        return fail(409, "Event is full");
    }

    PGresult* result = db.query(
        "INSERT INTO event_registrations(event_id,user_id,status)"
        " VALUES($1,$2,'registered') ON CONFLICT(event_id,user_id)"
        " DO UPDATE SET status='registered' RETURNING id",
        queryParameters(id, userId));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(409, "Could not register");
    }
    PQclear(result);

    PGresult* notification = db.query(
        "INSERT INTO notifications(user_id,title,message,type)"
        " VALUES($1,'Event registration',"
        "'You are registered for an event','event')",
        queryParameters(userId));
    if (notification != nullptr) {
        PQclear(notification);
    }
    return created(nullptr, "Registered successfully");
}

void registerEvents(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/events")
    ([&db](const crow::request& request) {
        std::string search =
            request.url_params.get("search")
                ? request.url_params.get("search")
                : "";
        std::string sql =
            "SELECT id,title,description,location,start_at,end_at,"
            "capacity,status FROM events WHERE status!='cancelled'";
        QueryParameters parameters = queryParameters();
        if (!search.empty()) {
            parameters =
                queryParameters("%" + escapeLike(search) + "%");
            sql += " AND title ILIKE $1 ESCAPE '\\'";
        }
        sql += " ORDER BY start_at ASC NULLS LAST LIMIT 100";

        PGresult* result = db.query(sql.c_str(), parameters);
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/events")
    ([&db](const crow::request&) {
        PGresult* result = db.query(
            "SELECT id,title,description,location,start_at,end_at,"
            "capacity,status FROM events WHERE status!='cancelled'"
            " ORDER BY start_at ASC NULLS LAST LIMIT 100");
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT id,title,description,location,start_at,end_at,"
            "capacity,status FROM events WHERE id=$1",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(404, "Event not found");
        }
        json event = rowToJson(result, 0);
        PQclear(result);
        return ok(event);
    });

    CROW_ROUTE(app, "/api/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT id,title,description,location,start_at,end_at,"
            "capacity,status FROM events WHERE id=$1",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(404, "Event not found");
        }
        json event = rowToJson(result, 0);
        PQclear(result);
        return ok(event);
    });

    CROW_ROUTE(app, "/api/v1/events").methods("POST"_method)
    ([&db](const crow::request& request) {
        return createEvent(db, request);
    });

    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("POST"_method)
    ([&db](const crow::request& request, int id) {
        return registerForEvent(db, request, id);
    });

    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("DELETE"_method)
    ([&db](const crow::request& request, int id) {
        AuthUser auth = bearerUser(request);
        if (!auth.valid) {
            return fail(401, "Authentication required");
        }

        PGresult* result = db.query(
            "UPDATE event_registrations SET status='cancelled'"
            " WHERE event_id=$1 AND user_id=$2",
            queryParameters(std::to_string(id),
                            auth.data.value("sub", "")));
        if (result != nullptr) {
            PQclear(result);
        }
        return ok(nullptr, "Registration cancelled");
    });
}
