#include "students.h"

#include "database.h"
#include "helpers.h"

void registerStudents(crow::App<CorsMiddleware>& app, Database& db) {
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

}
