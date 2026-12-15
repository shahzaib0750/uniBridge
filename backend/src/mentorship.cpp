#include "mentorship.h"

#include "database.h"
#include "helpers.h"

crow::response createMentorshipRequest(Database& db,
                                       const crow::request& request,
                                       bool acceptStringMentorId,
                                       bool sendNotification) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }

    std::string mentorId =
        std::to_string(body.value("mentorId", body.value("mentor_id", 0)));
    if (acceptStringMentorId && body.contains("mentorId") &&
        body["mentorId"].is_string()) {
        mentorId = body["mentorId"].get<std::string>();
    }

    PGresult* result = db.query(
        "INSERT INTO mentorship_requests("
        "student_id,mentor_id,message,status)"
        " VALUES($1,$2,$3,'pending') "
        "ON CONFLICT(student_id,mentor_id) DO UPDATE SET "
        "message=EXCLUDED.message,status='pending',updated_at=NOW() "
        "RETURNING id",
        queryParameters(auth.data.value("sub", ""),
                        mentorId,
                        body.value("message", "")));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(409, "Could not create request");
    }

    json item = rowToJson(result, 0);
    PQclear(result);
    if (sendNotification) {
        PGresult* notification = db.query(
            "INSERT INTO notifications(user_id,title,message,type)"
            " VALUES($1,'Mentorship request',"
            "'A student sent you a mentorship request','mentorship')",
            queryParameters(mentorId));
        if (notification != nullptr) {
            PQclear(notification);
        }
    }
    return created(item, sendNotification
                              ? "Mentorship request submitted"
                              : "Request submitted");
}

crow::response listMentorshipRequests(Database& db,
                                      const crow::request& request) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    std::string userId = auth.data.value("sub", "");
    PGresult* result = db.query(
        "SELECT mr.id,mr.student_id,mr.mentor_id,mr.message,mr.status,"
        "mr.created_at,su.full_name AS student_name,"
        "mu.full_name AS mentor_name "
        "FROM mentorship_requests mr "
        "JOIN users su ON su.id=mr.student_id "
        "JOIN users mu ON mu.id=mr.mentor_id "
        "WHERE mr.student_id=$1 OR mr.mentor_id=$1 "
        "ORDER BY mr.created_at DESC",
        queryParameters(userId));
    if (result == nullptr) {
        return databaseError(result);
    }
    json items = rowsToJson(result);
    PQclear(result);
    return ok({{"items", items}});
}

void registerMentorship(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/mentorship/requests").methods("POST"_method)
    ([&db](const crow::request& request) {
        return createMentorshipRequest(db, request, true, true);
    });

    CROW_ROUTE(app, "/api/v1/mentorship/requests")
    ([&db](const crow::request& request) {
        return listMentorshipRequests(db, request);
    });

    CROW_ROUTE(app, "/api/mentorship-requests")
    ([&db](const crow::request& request) {
        return listMentorshipRequests(db, request);
    });

    CROW_ROUTE(app, "/api/mentorship-requests").methods("POST"_method)
    ([&db](const crow::request& request) {
        return createMentorshipRequest(db, request, false, false);
    });
}
