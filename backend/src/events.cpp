#include "events.h"

#include "database.h"
#include "helpers.h"

void registerEvents(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/events")
    ([&db](const crow::request& req) {
        std::string search = req.url_params.get("search") ? req.url_params.get("search") : "";
        std::string sql = "SELECT id,title,description,location,start_at,end_at,capacity,status "
                          "FROM events WHERE status!='cancelled'";
        std::vector<std::string> params;
        if (!search.empty()) { params.push_back("%" + escapeLike(search) + "%"); sql += " AND title ILIKE $1 ESCAPE '\\'"; }
        sql += " ORDER BY start_at ASC NULLS LAST LIMIT 100";
        PGresult* result = db.query(sql.c_str(), params);
        if (!result) return databaseError(result);
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/events")
    ([&db](const crow::request& req) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE status!='cancelled' ORDER BY start_at ASC NULLS LAST LIMIT 100");
        if (!result) return databaseError(result);
        json items = json::array();
        for (int i = 0; i < PQntuples(result); ++i) items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items", items}});
    });

    CROW_ROUTE(app, "/api/v1/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE id=$1", {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result)==0) { PQclear(result); return fail(404,"Event not found"); }
        json event = rowToJson(result,0);
        PQclear(result);
        return ok(event);
    });

    CROW_ROUTE(app, "/api/events/<int>")
    ([&db](const crow::request&, int id) {
        PGresult* result = db.query("SELECT id,title,description,location,start_at,end_at,capacity,status "
                                    "FROM events WHERE id=$1", {std::to_string(id)});
        if (!result) return databaseError(result);
        if (PQntuples(result)==0) { PQclear(result); return fail(404,"Event not found"); }
        json event = rowToJson(result,0);
        PQclear(result);
        return ok(event);
    });

    CROW_ROUTE(app, "/api/v1/events").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth = bearerUser(req);
        if (!auth) return fail(401,"Authentication required");
        std::string role = (*auth).value("role","");
        if (role!="admin" && role!="administrator" && role!="university_admin")
            return fail(403,"Only authorized users can create events");
        json body=bodyJson(req);
        if (!body.is_object()) return fail(400,"A valid JSON request body is required");
        std::string title=body.value("title","");
        if(title.empty()) return fail(400,"Event title is required");
        PGresult* result=db.query(
            "INSERT INTO events(title,description,location,start_at,end_at,capacity,organizer_id)"
            " VALUES($1,$2,$3,NULLIF($4,'')::timestamptz,NULLIF($5,'')::timestamptz,"
            "NULLIF($6,'')::integer,$7) RETURNING id",
            {title,body.value("description",""),body.value("location",""),
             body.value("startAt",body.value("start_at","")),body.value("endAt",body.value("end_at","")),
             std::to_string(body.value("capacity",0)),(*auth).value("sub","")});
        if(!result) return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create event");}
        json event=rowToJson(result,0); PQclear(result);
        return created(event,"Event created successfully");
    });

    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req); if(!auth)return fail(401,"Authentication required");
        std::string uid=(*auth).value("sub","");
        PGresult* event=db.query("SELECT capacity,(SELECT count(*) FROM event_registrations er "
                                 "WHERE er.event_id=events.id AND er.status='registered') FROM events "
                                 "WHERE id=$1 AND status!='cancelled",{std::to_string(id)});
        if(!event)return databaseError(event);
        if(PQntuples(event)==0){PQclear(event);return fail(404,"Event not found");}
        int capacity=std::stoi(PQgetvalue(event,0,0));
        int count=std::stoi(PQgetvalue(event,0,1));
        PQclear(event);
        if(capacity>0&&count>=capacity)return fail(409,"Event is full");
        PGresult* result=db.query("INSERT INTO event_registrations(event_id,user_id,status)"
                                  " VALUES($1,$2,'registered') ON CONFLICT(event_id,user_id)"
                                  " DO UPDATE SET status='registered' RETURNING id",
                                  {std::to_string(id),uid});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(409,"Could not register");}
        PQclear(result);
        db.query("INSERT INTO notifications(user_id,title,message,type)"
                 " VALUES($1,'Event registration','You are registered for an event','event')",{uid});
        return created(nullptr,"Registered successfully");
    });

    CROW_ROUTE(app, "/api/v1/events/<int>/register").methods("DELETE"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req); if(!auth)return fail(401,"Authentication required");
        db.query("UPDATE event_registrations SET status='cancelled' WHERE event_id=$1 AND user_id=$2",
                 {std::to_string(id),(*auth).value("sub","")});
        return ok(nullptr,"Registration cancelled");
    });

}
