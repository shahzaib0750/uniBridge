#include "students.h"

#include "database.h"
#include "helpers.h"

crow::response getStudentProfile(Database& db,
                                 const crow::request& request,
                                 const std::string& missingMessage) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    PGresult* result = db.query(
        "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,sp.bio,"
        "sp.skills,sp.interests,sp.profile_picture_url,sp.visibility "
        "FROM users u LEFT JOIN student_profiles sp ON sp.user_id=u.id "
        "WHERE u.id=$1",
        queryParameters(auth.data.value("sub", "")));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQntuples(result) == 0) {
        PQclear(result);
        return fail(404, missingMessage);
    }

    json profile = rowToJson(result, 0);
    profile["fullName"] = profile.value("full_name", "");
    PQclear(result);
    return ok(profile);
}

crow::response updateStudentProfile(Database& db,
                                    const crow::request& request) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }

    std::string id = auth.data.value("sub", "");
    int semester = body.value("semester", 0);
    PGresult* result = db.query(
        "INSERT INTO student_profiles("
        "user_id,department,semester,bio,profile_picture_url,visibility)"
        " VALUES($1,$2,$3,$4,$5,$6)"
        " ON CONFLICT(user_id) DO UPDATE SET "
        "department=EXCLUDED.department,"
        "semester=EXCLUDED.semester,"
        "bio=EXCLUDED.bio,"
        "profile_picture_url=EXCLUDED.profile_picture_url,"
        "visibility=EXCLUDED.visibility,"
        "updated_at=NOW()",
        queryParameters(
            id,
            body.value("department", ""),
            std::to_string(semester),
            body.value("bio", ""),
            body.value("profilePictureUrl", ""),
            body.value("visibility", "public")));
    if (result == nullptr) {
        return databaseError(result);
    }
    PQclear(result);
    return ok(nullptr, "Profile updated successfully");
}

void registerStudents(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/students/me")
    ([&db](const crow::request& request) {
        return getStudentProfile(db, request, "Student profile not found");
    });

    CROW_ROUTE(app, "/api/profile/me")
    ([&db](const crow::request& request) {
        return getStudentProfile(db, request, "Profile not found");
    });

    CROW_ROUTE(app, "/api/profile/me").methods("PUT"_method)
    ([&db](const crow::request& request) {
        return updateStudentProfile(db, request);
    });

    CROW_ROUTE(app, "/api/v1/students/me").methods("PUT"_method)
    ([&db](const crow::request& request) {
        return updateStudentProfile(db, request);
    });

    CROW_ROUTE(app, "/api/v1/students")
    ([&db](const crow::request& request) {
        std::string department =
            request.url_params.get("department")
                ? request.url_params.get("department")
                : "";
        std::string search =
            request.url_params.get("search")
                ? request.url_params.get("search")
                : "";

        std::string sql =
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,"
            "sp.bio,sp.profile_picture_url "
            "FROM users u JOIN student_profiles sp ON sp.user_id=u.id "
            "WHERE u.status='active' AND sp.visibility='public'";
        QueryParameters parameters = queryParameters();

        if (!department.empty()) {
            parameters = queryParameters(department);
            sql += " AND sp.department=$1";
        }
        if (!search.empty()) {
            std::string searchValue = "%" + escapeLike(search) + "%";
            if (parameters.count == 0) {
                parameters = queryParameters(searchValue);
                sql += " AND (u.full_name ILIKE $1 ESCAPE '\\\\'";
                sql += " OR sp.department ILIKE $1 ESCAPE '\\\\')";
            } else {
                parameters = queryParameters(department, searchValue);
                sql += " AND (u.full_name ILIKE $2 ESCAPE '\\\\'";
                sql += " OR sp.department ILIKE $2 ESCAPE '\\\\')";
            }
        }
        sql += " ORDER BY u.full_name LIMIT 100";

        PGresult* result = db.query(sql.c_str(), parameters);
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQresultStatus(result) != PGRES_TUPLES_OK) {
            PQclear(result);
            return databaseError(nullptr);
        }

        json items = rowsToJson(result);
        for (std::size_t index = 0; index < items.size(); ++index) {
            items[index]["fullName"] =
                items[index].value("full_name", "");
        }
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/students")
    ([&db](const crow::request& request) {
        std::string search =
            request.url_params.get("search")
                ? request.url_params.get("search")
                : "";
        std::string sql =
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,"
            "sp.bio FROM users u "
            "JOIN student_profiles sp ON sp.user_id=u.id "
            "WHERE u.status='active' AND sp.visibility='public'";
        QueryParameters parameters = queryParameters();

        if (!search.empty()) {
            parameters = queryParameters("%" + escapeLike(search) + "%");
            sql += " AND u.full_name ILIKE $1 ESCAPE '\\'";
        }
        sql += " ORDER BY u.full_name LIMIT 100";

        PGresult* result = db.query(sql.c_str(), parameters);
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
    });

    CROW_ROUTE(app, "/api/v1/students/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,"
            "sp.bio,sp.profile_picture_url,sp.visibility "
            "FROM users u JOIN student_profiles sp ON sp.user_id=u.id "
            "WHERE u.id=$1",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(404, "Student not found");
        }

        json student = rowToJson(result, 0);
        student["fullName"] = student.value("full_name", "");
        PQclear(result);
        return ok(student);
    });

    CROW_ROUTE(app, "/api/students/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query(
            "SELECT u.id,u.full_name,u.email,sp.department,sp.semester,"
            "sp.bio FROM users u "
            "JOIN student_profiles sp ON sp.user_id=u.id WHERE u.id=$1",
            queryParameters(std::to_string(id)));
        if (result == nullptr) {
            return databaseError(result);
        }
        if (PQntuples(result) == 0) {
            PQclear(result);
            return fail(404, "Student not found");
        }

        json student = rowToJson(result, 0);
        PQclear(result);
        return ok(student);
    });
}
