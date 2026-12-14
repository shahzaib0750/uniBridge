#pragma once

#include <crow.h>
#include <libpq-fe.h>

#include <string>
#include <vector>

struct Database {
    std::string conninfo;

    explicit Database(std::string connection);
    PGconn* connect() const;
    PGresult* query(const char* sql, const std::vector<std::string>& params = {}) const;
};

void initializeDatabase(const Database& db);
crow::response databaseError(PGresult* result);
