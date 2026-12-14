#include "opportunities.h"

#include "database.h"
#include "helpers.h"

void registerOpportunities(crow::App<CorsMiddleware>& app, Database& db) {
    CROW_ROUTE(app, "/api/v1/opportunities")
    ([&db](const crow::request& req) {
        std::string search=req.url_params.get("search")?req.url_params.get("search"):"";
        std::string sql="SELECT id,title,type,organization,description,location,deadline,status FROM opportunities "
                        "WHERE status='open'";
        std::vector<std::string> params;
        if(!search.empty()){params.push_back("%"+escapeLike(search)+"%");sql+=" AND title ILIKE $1 ESCAPE '\\'";}
        sql+=" ORDER BY created_at DESC LIMIT 100";
        PGresult* result=db.query(sql.c_str(),params);
        if(!result)return databaseError(result);
        json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/opportunities")
    ([&db](const crow::request&) {
        PGresult* result=db.query("SELECT id,title,type,organization,description,location,deadline,status "
                                  "FROM opportunities WHERE status='open' ORDER BY created_at DESC LIMIT 100");
        if(!result)return databaseError(result);
        json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);
        return ok({{"items",items}});
    });

    CROW_ROUTE(app, "/api/v1/opportunities/<int>")
    ([&db](const crow::request&,int id) {
        PGresult* result=db.query("SELECT id,title,type,organization,description,location,deadline,status "
                                  "FROM opportunities WHERE id=$1",{std::to_string(id)});
        if(!result)return databaseError(result);
        if(PQntuples(result)==0){PQclear(result);return fail(404,"Opportunity not found");}
        json item=rowToJson(result,0);PQclear(result);return ok(item);
    });

    CROW_ROUTE(app, "/api/v1/opportunities").methods("POST"_method)
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        std::string role=(*auth).value("role","");
        if(role!="admin"&&role!="administrator"&&role!="university_admin")return fail(403,"Only authorized users can manage opportunities");
        json body=bodyJson(req);if(!body.is_object())return fail(400,"A valid JSON request body is required");
        PGresult* result=db.query(
            "INSERT INTO opportunities(title,type,organization,description,location,deadline,creator_id)"
            " VALUES($1,$2,$3,$4,$5,NULLIF($6,'')::timestamptz,$7) RETURNING id",
            {body.value("title",""),body.value("type","internship"),body.value("organization",""),
             body.value("description",""),body.value("location",""),
             body.value("deadline",""),(*auth).value("sub","")});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(400,"Could not create opportunity");}
        json item=rowToJson(result,0);PQclear(result);return created(item,"Opportunity created successfully");
    });

    CROW_ROUTE(app, "/api/v1/opportunities/<int>/apply").methods("POST"_method)
    ([&db](const crow::request& req,int id) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        json body=bodyJson(req);PGresult* result=db.query(
            "INSERT INTO opportunity_applications(opportunity_id,user_id,cover_letter,status)"
            " VALUES($1,$2,$3,'submitted') ON CONFLICT(opportunity_id,user_id)"
            " DO UPDATE SET cover_letter=EXCLUDED.cover_letter,status='submitted',created_at=NOW() RETURNING id",
            {std::to_string(id),(*auth).value("sub",""),body.is_object()?body.value("coverLetter",body.value("cover_letter","")):""});
        if(!result)return databaseError(result);
        if(PQresultStatus(result)!=PGRES_TUPLES_OK){PQclear(result);return fail(409,"Could not submit application");}
        PQclear(result);
        return created(nullptr,"Application submitted successfully");
    });

    CROW_ROUTE(app, "/api/v1/applications/me")
    ([&db](const crow::request& req) {
        auto auth=bearerUser(req);if(!auth)return fail(401,"Authentication required");
        PGresult* result=db.query(
            "SELECT oa.id,oa.opportunity_id,oa.status,oa.created_at,o.title,o.organization,o.type "
            "FROM opportunity_applications oa JOIN opportunities o ON o.id=oa.opportunity_id "
            "WHERE oa.user_id=$1 ORDER BY oa.created_at DESC",
            {(*auth).value("sub","")});
        if(!result)return databaseError(result);json items=json::array();
        for(int i=0;i<PQntuples(result);++i)items.push_back(rowToJson(result,i));
        PQclear(result);return ok({{"items",items}});
    });

}
