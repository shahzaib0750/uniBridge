#pragma once

#include <crow.h>
#include <libpq-fe.h>

#include <string>

struct QueryParameters {
    int count;
    std::string values[8];
};

QueryParameters queryParameters();
QueryParameters queryParameters(const std::string& first);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth,
                                const std::string& sixth);
QueryParameters queryParameters(const std::string& first,
                                const std::string& second,
                                const std::string& third,
                                const std::string& fourth,
                                const std::string& fifth,
                                const std::string& sixth,
                                const std::string& seventh);

struct Database {
    std::string conninfo;

    explicit Database(std::string connection);
    PGconn* connect() const;
    PGresult* query(const char* sql,
                    const QueryParameters& parameters = queryParameters()) const;
};

void initializeDatabase(const Database& db);
crow::response databaseError(PGresult* result);
