#include <crow.h>

#include "helpers.h"
#include "database.h"
#include "auth.h"
#include "students.h"
#include "events.h"
#include "opportunities.h"
#include "mentorship.h"
#include "forum.h"
#include "universities.h"
#include "notifications.h"
#include "admin.h"

#include <iostream>
#include <sstream>
#include <string>

int main() {
    crow::App<CorsMiddleware> app;

    std::ostringstream connection;
    connection << "host=" << env("DB_HOST", "127.0.0.1")
               << " port=" << env("DB_PORT", "5432")
               << " dbname=" << env("DB_NAME", "unibridge_db")
               << " user=" << env("DB_USER", "unibridge_user")
               << " password=" << env("DB_PASSWORD", "");
    Database db(connection.str());

    if (env("JWT_SECRET").empty()) {
        std::cerr << "Warning: JWT_SECRET is not configured. Authentication is disabled.\n";
    }

    initializeDatabase(db);

    CROW_ROUTE(app, "/api/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        response["service"] = "UniBridge API";
        response["message"] = "Backend is running";
        return response;
    });

    CROW_ROUTE(app, "/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        return response;
    });

    CROW_ROUTE(app, "/api/v1/health")
    ([] {
        crow::json::wvalue response;
        response["status"] = "ok";
        response["service"] = "UniBridge API";
        response["message"] = "Backend is running";
        return response;
    });

    CROW_ROUTE(app, "/api/<path>").methods("OPTIONS"_method)
    ([](const crow::request&, const std::string&) {
        return crow::response(204);
    });

    registerAuth(app, db);
    registerStudents(app, db);
    registerEvents(app, db);
    registerOpportunities(app, db);
    registerMentorship(app, db);
    registerForum(app, db);
    registerUniversities(app, db);
    registerNotifications(app, db);
    registerAdmin(app, db);

    app.bindaddr(env("APP_HOST", "0.0.0.0"))
       .port(static_cast<uint16_t>(std::stoi(env("APP_PORT", "18080"))))
       .multithreaded()
       .run();
    return 0;
}
