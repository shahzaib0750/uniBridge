#pragma once

#include <crow.h>
#include <nlohmann/json.hpp>
#include <libpq-fe.h>

#include <optional>
#include <algorithm>
#include <cctype>
#include <sstream>
#include <string>
#include <vector>

using json = nlohmann::json;

struct CorsMiddleware {
    struct context {};

    void before_handle(crow::request&, crow::response&, context&) {}
    void after_handle(crow::request& request, crow::response& response, context&);
};

std::string env(const char* name, const std::string& fallback = "");
std::string b64url(const std::string& input);
std::string b64urlDecode(const std::string& input);
std::string hmacSha256(const std::string& key, const std::string& data);
std::string hashPassword(const std::string& password);
bool verifyPassword(const std::string& password, const std::string& hash);
std::string createJwt(const std::string& subject, const std::string& role, int ttlSeconds);
std::optional<json> verifyJwt(const std::string& token);
std::string escapeLike(const std::string& value);
crow::response jsonResponse(int status, const json& body);
crow::response ok(const json& data = nullptr, const std::string& message = "Operation completed successfully");
crow::response created(const json& data = nullptr, const std::string& message = "Created successfully");
crow::response fail(int status, const std::string& message,
                    const json& errors = json::array());
json bodyJson(const crow::request& req);
std::optional<json> bearerUser(const crow::request& req);
bool validEmail(const std::string& email);
long resultRows(PGresult* result);
json rowToJson(PGresult* result, int row);
std::string randomToken();
