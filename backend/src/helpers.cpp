#include "helpers.h"

#include <openssl/hmac.h>
#include <openssl/rand.h>
#include <openssl/sha.h>
#include <crypt.h>

#include <algorithm>
#include <cctype>
#include <cstdlib>
#include <cstdint>
#include <ctime>
#include <sstream>

std::string env(const char* name, const std::string& fallback) {
    const char* value = std::getenv(name);
    return value && *value ? value : fallback;
}

std::string b64url(const std::string& input) {
    static const char* alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string out;
    unsigned int v;
    for (size_t i = 0; i < input.size(); i += 3) {
        v = static_cast<unsigned char>(input[i]) << 16;
        if (i + 1 < input.size()) v |= static_cast<unsigned char>(input[i + 1]) << 8;
        if (i + 2 < input.size()) v |= static_cast<unsigned char>(input[i + 2]);
        out.push_back(alphabet[(v >> 18) & 63]);
        out.push_back(alphabet[(v >> 12) & 63]);
        if (i + 1 < input.size()) out.push_back(alphabet[(v >> 6) & 63]);
        else out.push_back('=');
        if (i + 2 < input.size()) out.push_back(alphabet[v & 63]);
        else out.push_back('=');
    }
    return out;
}

std::string b64urlDecode(const std::string& input) {
    std::string in = input;
    while (in.size() % 4) in.push_back('=');
    static const std::string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string out;
    unsigned int buffer = 0;
    int bits = 0;
    for (char c : in) {
        if (c == '=') break;
        size_t pos = alphabet.find(c);
        if (pos == std::string::npos) return {};
        buffer = (buffer << 6) | static_cast<unsigned int>(pos);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out.push_back(static_cast<char>((buffer >> bits) & 0xff));
        }
    }
    return out;
}

std::string hmacSha256(const std::string& key, const std::string& data) {
    unsigned char digest[EVP_MAX_MD_SIZE];
    unsigned int length = 0;
    HMAC(EVP_sha256(), key.data(), static_cast<int>(key.size()),
         reinterpret_cast<const unsigned char*>(data.data()), data.size(), digest, &length);
    return std::string(reinterpret_cast<char*>(digest), length);
}

std::string hashPassword(const std::string& password) {
    unsigned char random[16];
    RAND_bytes(random, sizeof(random));
    static const char* chars = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    std::string salt("$2b$12$");
    uint64_t state = 0;
    for (unsigned char byte : random) state = (state * 257) ^ byte;
    for (int i = 0; i < 22; ++i) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        salt.push_back(chars[(state >> 32) % 64]);
    }
    crypt_data data{};
    char* result = crypt_r(password.c_str(), salt.c_str(), &data);
    return result ? result : "";
}

bool verifyPassword(const std::string& password, const std::string& hash) {
    crypt_data data{};
    char* result = crypt_r(password.c_str(), hash.c_str(), &data);
    return result && std::string(result) == hash;
}

std::string createJwt(const std::string& subject, const std::string& role, int ttlSeconds) {
    const std::string secret = env("JWT_SECRET");
    if (secret.empty()) return "";
    json header = {{"alg", "HS256"}, {"typ", "JWT"}};
    long now = static_cast<long>(std::time(nullptr));
    json payload = {{"sub", subject}, {"role", role},
                    {"iat", now}, {"exp", now + ttlSeconds}};
    std::string signing = b64url(header.dump()) + "." + b64url(payload.dump());
    return signing + "." + b64url(hmacSha256(secret, signing));
}

std::optional<json> verifyJwt(const std::string& token) {
    const std::string secret = env("JWT_SECRET");
    if (secret.empty()) return std::nullopt;
    size_t first = token.find('.');
    size_t second = token.find('.', first + 1);
    if (first == std::string::npos || second == std::string::npos) return std::nullopt;
    std::string signing = token.substr(0, second);
    std::string signature = b64url(hmacSha256(secret, signing));
    if (signature != token.substr(second + 1)) return std::nullopt;
    try {
        json payload = json::parse(b64urlDecode(token.substr(first + 1, second - first - 1)));
        if (!payload.contains("exp") || payload["exp"].get<long>() < std::time(nullptr)) return std::nullopt;
        return payload;
    } catch (...) {
        return std::nullopt;
    }
}

std::string escapeLike(const std::string& value) {
    std::string out;
    for (char c : value) {
        if (c == '%' || c == '_' || c == '\\') out.push_back('\\');
        out.push_back(c);
    }
    return out;
}

crow::response jsonResponse(int status, const json& body) {
    crow::response response(status, body.dump());
    response.add_header("Content-Type", "application/json");
    return response;
}

crow::response ok(const json& data, const std::string& message) {
    return jsonResponse(200, {{"success", true}, {"message", message}, {"data", data}});
}

crow::response created(const json& data, const std::string& message) {
    return jsonResponse(201, {{"success", true}, {"message", message}, {"data", data}});
}

crow::response fail(int status, const std::string& message, const json& errors) {
    return jsonResponse(status, {{"success", false}, {"message", message}, {"errors", errors}});
}

json bodyJson(const crow::request& req) {
    try { return json::parse(req.body); } catch (...) { return nullptr; }
}

std::optional<json> bearerUser(const crow::request& req) {
    std::string auth = req.get_header_value("Authorization");
    if (auth.rfind("Bearer ", 0) != 0) return std::nullopt;
    return verifyJwt(auth.substr(7));
}

bool validEmail(const std::string& email) {
    size_t at = email.find('@');
    return at != std::string::npos && at > 0 && at + 1 < email.size() &&
           email.find(' ', at) == std::string::npos;
}

long resultRows(PGresult* result) {
    return result ? PQntuples(result) : 0;
}

json rowToJson(PGresult* result, int row) {
    json object;
    if (!result) return object;
    for (int column = 0; column < PQnfields(result); ++column) {
        const char* name = PQfname(result, column);
        const char* value = PQgetvalue(result, row, column);
        if (PQgetisnull(result, row, column)) object[name] = nullptr;
        else {
            std::string text = value;
            if (text == "true" || text == "false") object[name] = text == "true";
            else object[name] = text;
        }
    }
    return object;
}

std::string randomToken() {
    unsigned char bytes[32];
    if (RAND_bytes(bytes, sizeof(bytes)) != 1) return "";
    return b64url(std::string(reinterpret_cast<char*>(bytes), sizeof(bytes)));
}

void CorsMiddleware::after_handle(crow::request& request, crow::response& response, context&) {
    const std::string origin = request.get_header_value("Origin");
    const std::string environment = env("APP_ENV", "development");
    bool allowed = false;

    if (environment != "production" &&
        (origin == "http://localhost:5500" || origin == "http://127.0.0.1:5500" ||
         origin == "http://0.0.0.0:5500")) {
        allowed = true;
    }

    std::string configured = env("CORS_ORIGINS", env("CORS_ORIGIN"));
    std::istringstream origins(configured);
    std::string candidate;
    while (std::getline(origins, candidate, ',')) {
        const auto first = candidate.find_first_not_of(" \t");
        const auto last = candidate.find_last_not_of(" \t");
        if (first != std::string::npos) {
            candidate = candidate.substr(first, last - first + 1);
            if (candidate == origin && candidate != "*") allowed = true;
        }
    }

    if (allowed) response.add_header("Access-Control-Allow-Origin", origin);
    response.add_header("Vary", "Origin");
    response.add_header("Access-Control-Allow-Credentials", "true");
    response.add_header("Access-Control-Allow-Headers", "Authorization, Content-Type");
    response.add_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
}
