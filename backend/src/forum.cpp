#include "forum.h"

#include "database.h"
#include "helpers.h"

crow::response listForumPosts(Database& db,
                              const crow::request& request,
                              bool searchContent) {
    std::string search =
        request.url_params.get("search")
            ? request.url_params.get("search")
            : "";
    std::string sql =
        "SELECT p.id,p.title,p.content,p.status,p.created_at,p.author_id,"
        "u.full_name AS author_name,c.name AS category "
        "FROM forum_posts p JOIN users u ON u.id=p.author_id "
        "LEFT JOIN forum_categories c ON c.id=p.category_id "
        "WHERE p.status='published'";
    QueryParameters parameters = queryParameters();

    if (!search.empty()) {
        parameters = queryParameters("%" + escapeLike(search) + "%");
        if (searchContent) {
            sql += " AND (p.title ILIKE $1 ESCAPE '\\'"
                   " OR p.content ILIKE $1 ESCAPE '\\')";
        } else {
            sql += " AND p.title ILIKE $1 ESCAPE '\\'";
        }
    }
    sql += " ORDER BY p.created_at DESC LIMIT 100";

    PGresult* result = db.query(sql.c_str(), parameters);
    if (result == nullptr) {
        return databaseError(result);
    }
    json items = rowsToJson(result);
    PQclear(result);
    return ok({{"items", items}});
}

crow::response createForumPost(Database& db,
                               const crow::request& request,
                               bool validateFields) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    json body = bodyJson(request);
    if (!body.is_object()) {
        return fail(400, "A valid JSON request body is required");
    }
    std::string title = body.value("title", "");
    std::string content = body.value("content", "");
    if (validateFields && (title.empty() || content.empty())) {
        return fail(400, "Title and content are required");
    }

    PGresult* result = db.query(
        "INSERT INTO forum_posts(author_id,category_id,title,content,status)"
        " VALUES($1,(SELECT id FROM forum_categories "
        "WHERE name=$2 LIMIT 1),$3,$4,'published') RETURNING id",
        queryParameters(auth.data.value("sub", ""),
                        body.value("category", "General"),
                        title,
                        content));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(400, "Could not create post");
    }

    json item = rowToJson(result, 0);
    PQclear(result);
    return created(item, "Post created successfully");
}

crow::response listComments(Database& db, int postId) {
    PGresult* result = db.query(
        "SELECT c.id,c.content,c.created_at,c.author_id,"
        "u.full_name AS author_name "
        "FROM forum_comments c JOIN users u ON u.id=c.author_id "
        "WHERE c.post_id=$1 ORDER BY c.created_at ASC",
        queryParameters(std::to_string(postId)));
    if (result == nullptr) {
        return databaseError(result);
    }
    json items = rowsToJson(result);
    PQclear(result);
    return ok({{"items", items}});
}

crow::response createComment(Database& db,
                             const crow::request& request,
                             int postId,
                             bool validateContent) {
    AuthUser auth = bearerUser(request);
    if (!auth.valid) {
        return fail(401, "Authentication required");
    }

    json body = bodyJson(request);
    std::string content =
        body.is_object() ? body.value("content", "") : "";
    if (validateContent && content.empty()) {
        return fail(400, "Comment content is required");
    }

    PGresult* result = db.query(
        "INSERT INTO forum_comments(post_id,author_id,content)"
        " VALUES($1,$2,$3) RETURNING id",
        queryParameters(std::to_string(postId),
                        auth.data.value("sub", ""),
                        content));
    if (result == nullptr) {
        return databaseError(result);
    }
    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        PQclear(result);
        return fail(400, "Could not add comment");
    }

    json item = rowToJson(result, 0);
    PQclear(result);
    return created(item, "Comment added");
}

void registerForum(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/forum/categories")
    ([&db](const crow::request&) {
        PGresult* result = db.query(
            "SELECT id,name,description FROM forum_categories ORDER BY name");
        if (result == nullptr) {
            return databaseError(result);
        }
        json items = rowsToJson(result);
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/forum/posts")
    ([&db](const crow::request& request) {
        return listForumPosts(db, request, true);
    });

    CROW_ROUTE(app, "/api/forum/posts")
    ([&db](const crow::request& request) {
        return listForumPosts(db, request, false);
    });

    CROW_ROUTE(app, "/api/v1/forum/posts").methods("POST"_method)
    ([&db](const crow::request& request) {
        return createForumPost(db, request, true);
    });

    CROW_ROUTE(app, "/api/forum/posts").methods("POST"_method)
    ([&db](const crow::request& request) {
        return createForumPost(db, request, false);
    });

    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments")
    ([&db](const crow::request&, int id) {
        return listComments(db, id);
    });

    CROW_ROUTE(app, "/api/forum/posts/<int>/comments")
    ([&db](const crow::request&, int id) {
        return listComments(db, id);
    });

    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& request, int id) {
        return createComment(db, request, id, true);
    });

    CROW_ROUTE(app, "/api/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& request, int id) {
        return createComment(db, request, id, false);
    });
}
