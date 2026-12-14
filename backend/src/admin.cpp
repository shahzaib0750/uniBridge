#include "admin.h"

#include "database.h"
#include "helpers.h"

void registerAdmin(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/admin/dashboard")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator"&&role!="university_admin")
            return fail(403,"Administrator access required");
        PGresult* users=db.query("SELECT count(*) FROM users");
        PGresult* events=db.query("SELECT count(*) FROM events");
        PGresult* opps=db.query("SELECT count(*) FROM opportunities");
        PGresult* posts=db.query("SELECT count(*) FROM forum_posts");
        if(!users||!events||!opps||!posts)return databaseError(nullptr);
        json data;
        data["users"] = std::stoi(PQgetvalue(users,0,0));
        data["events"] = std::stoi(PQgetvalue(events,0,0));
        data["opportunities"] = std::stoi(PQgetvalue(opps,0,0));
        data["forumPosts"] = std::stoi(PQgetvalue(posts,0,0));
        PQclear(users);PQclear(events);PQclear(opps);PQclear(posts);
        return ok(data);
    });

    CROW_ROUTE(app, "/api/admin/dashboard")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator")return fail(403,"Administrator access required");
        PGresult* users=db.query("SELECT count(*) FROM users");
        PGresult* events=db.query("SELECT count(*) FROM events");
        PGresult* opps=db.query("SELECT count(*) FROM opportunities");
        PGresult* posts=db.query("SELECT count(*) FROM forum_posts");
        if(!users||!events||!opps||!posts)return databaseError(nullptr);
        json data;
        data["users"] = std::stoi(PQgetvalue(users,0,0));
        data["events"] = std::stoi(PQgetvalue(events,0,0));
        data["opportunities"] = std::stoi(PQgetvalue(opps,0,0));
        data["forumPosts"] = std::stoi(PQgetvalue(posts,0,0));
        PQclear(users);PQclear(events);PQclear(opps);PQclear(posts);
        return ok(data);
    });

    CROW_ROUTE(app, "/api/v1/admin/users")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator"&&role!="university_admin")
            return fail(403,"Administrator access required");
        PGresult* result=db.query("SELECT id,full_name,email,role,status,created_at FROM users ORDER BY created_at DESC");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i){json item=rowToJson(result,i);item["fullName"]=item.value("full_name","");items.push_back(item);}
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/admin/users")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="super_administrator")return fail(403,"Administrator access required");
        PGresult* result=db.query("SELECT id,full_name,email,role,status,created_at FROM users ORDER BY created_at DESC");
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i){json item=rowToJson(result,i);item["fullName"]=item.value("full_name","");items.push_back(item);}
        PQclear(result);return ok({{"items",items}});
    });

}
