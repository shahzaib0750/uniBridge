#include "forum.h"

#include "database.h"
#include "helpers.h"

void registerForum(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/forum/categories")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,name,description FROM forum_categories ORDER BY name");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/forum/posts")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT p.id,p.title,p.content,p.status,p.created_at,p.author_id,"
                        "u.full_name AS author_name,c.name AS category "
                        "FROM forum_posts p JOIN users u ON u.id=p.author_id "
                        "LEFT JOIN forum_categories c ON c.id=p.category_id "
                        "WHERE p.status='published'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND (p.title ILIKE $1 ESCAPE '\\' OR p.content ILIKE $1 ESCAPE '\\')";}
        sql+=" ORDER BY p.created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/forum/posts")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT p.id,p.title,p.content,p.status,p.created_at,p.author_id,"
                        "u.full_name AS author_name,c.name AS category "
                        "FROM forum_posts p JOIN users u ON u.id=p.author_id "
                        "LEFT JOIN forum_categories c ON c.id=p.category_id "
                        "WHERE p.status='published'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND p.title ILIKE $1 ESCAPE '\\'";}
        sql+=" ORDER BY p.created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/forum/posts").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        std::string title=body.value("title",""),content=body.value("content","");
        if(title.empty()||content.empty())return fail(400,"Title and content are required");
        PGresult* result=db.query(
            "INSERT INTO forum_posts(author_id,category_id,title,content,status)"
            " VALUES($1,(SELECT id FROM forum_categories WHERE name=$2 LIMIT 1),$3,$4,'published') RETURNING id",
            {(*auth).value("sub",""),body.value("category","General"),title,content});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create post");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Post created successfully");
    });

    CROW_ROUTE(app, "/api/forum/posts").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        PGresult* result=db.query(
            "INSERT INTO forum_posts(author_id,category_id,title,content,status)"
            " VALUES($1,(SELECT id FROM forum_categories WHERE name=$2 LIMIT 1),$3,$4,'published') RETURNING id",
            {(*auth).value("sub",""),body.value("category","General"),body.value("title",""),body.value("content","")});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(400,"Could not create post");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Post created successfully");
    });

    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query(
            "SELECT c.id,c.content,c.created_at,c.author_id,u.full_name AS author_name "
            "FROM forum_comments c JOIN users u ON u.id=c.author_id "
            "WHERE c.post_id=$1 ORDER BY c.created_at ASC",{std::to_string(id)});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/forum/posts/<int>/comments")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query(
            "SELECT c.id,c.content,c.created_at,c.author_id,u.full_name AS author_name "
            "FROM forum_comments c JOIN users u ON u.id=c.author_id "
            "WHERE c.post_id=$1 ORDER BY c.created_at ASC",{std::to_string(id)});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);std::string content=body.is_object()?body.value("content",""):"";
        if(content.empty())return fail(400,"Comment content is required");
        PGresult* result=db.query("INSERT INTO forum_comments(post_id,author_id,content)"
                                  " VALUES($1,$2,$3) RETURNING id",
                                  {std::to_string(id),(*auth).value("sub",""),content});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not add comment");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Comment added");
    });

    CROW_ROUTE(app, "/api/forum/posts/<int>/comments").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);std::string content=body.is_object()?body.value("content",""):"";
        PGresult* result=db.query("INSERT INTO forum_comments(post_id,author_id,content)"
                                  " VALUES($1,$2,$3) RETURNING id",
                                  {std::to_string(id),(*auth).value("sub",""),content});
        if(!result)return databaseError(result);
        json item=rowToJson(result,0);PQclear(result);return created(item,"Comment added");
    });

}
