#include "notifications.h"

#include "database.h"
#include "helpers.h"

void registerNotifications(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/notifications")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query("SELECT id,title,message,type,is_read,created_at FROM notifications "
                                  "WHERE user_id=$1 ORDER BY created_at DESC",{(*auth).value("sub","")});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/notifications/unread-count")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query("SELECT count(*) FROM notifications WHERE user_id=$1 AND is_read=false",
                                  {(*auth).value("sub","")});
        if(!result)return databaseError(result);int count=std::stoi(PQgetvalue(result,0,0));PQclear(result);
        return ok({{"count",count}});
    });

    CROW_ROUTE(app, "/api/v1/notifications/read-all").methods("PATCH"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE notifications SET is_read=true WHERE user_id=$1",{(*auth).value("sub","")});
        return ok(nullptr,"Notifications marked as read");
    });

    CROW_ROUTE(app, "/api/v1/notifications/<int>/read").methods("PATCH"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2",
                 {std::to_string(id),(*auth).value("sub","")});
        return ok(nullptr,"Notification marked as read");
    });

}
