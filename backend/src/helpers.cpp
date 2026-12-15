
#include "helpers.h"

#include <openssl/hmac.h>
#include <openssl/rand.h>
#include <openssl/crypto.h>
#include <crypt.h>

#include <cctype>
#include <cstdlib>
#include <ctime>
#include <sstream>

std::string env(const char* name, const std::string& fallback) {
    const char* value = std::getenv(name);
    if (value != nullptr && value[0] != '\0') {
        return value;
    }
    return fallback;
}

std::string b64url(const std::string& input) {
    const char alphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string output;
    unsigned int value = 0;

    for (std::size_t index = 0; index < input.size(); index += 3) {
        value = static_cast<unsigned char>(input[index]) << 16;
        if (index + 1 < input.size()) {
            value |= static_cast<unsigned char>(input[index + 1]) << 8;
        }
        if (index + 2 < input.size()) {
            value |= static_cast<unsigned char>(input[index + 2]);
        }

        output.push_back(alphabet[(value >> 18) & 63]);
        output.push_back(alphabet[(value >> 12) & 63]);
        if (index + 1 < input.size()) {
            output.push_back(alphabet[(value >> 6) & 63]);
        } else {
            output.push_back('=');
        }
        if (index + 2 < input.size()) {
            output.push_back(alphabet[value & 63]);
        } else {
            output.push_back('=');
        }
    }
    return output;
}

std::string b64urlDecode(const std::string& input) {
    std::string encoded = input;
    while (encoded.size() % 4 != 0) {
        encoded.push_back('=');
    }

    const std::string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    std::string output;
    unsigned int buffer = 0;
    int bits = 0;

    for (std::size_t index = 0; index < encoded.size(); ++index) {
        char character = encoded[index];
        if (character == '=') {
            break;
        }

        std::size_t position = alphabet.find(character);
        if (position == std::string::npos) {
            return "";
        }

        buffer = (buffer << 6) | static_cast<unsigned int>(position);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            output.push_back(static_cast<char>((buffer >> bits) & 0xff));
        }
    }
    return output;
}

std::string hmacSha256(const std::string& key, const std::string& data) {
    unsigned char digest[EVP_MAX_MD_SIZE];
    unsigned int length = 0;

    HMAC(EVP_sha256(), key.data(), static_cast<int>(key.size()),
         reinterpret_cast<const unsigned char*>(data.data()), data.size(),
         digest, &length);
    return std::string(reinterpret_cast<char*>(digest), length);
}

std::string hashPassword(const std::string& password) {
    unsigned char randomBytes[16];
    if (RAND_bytes(randomBytes, sizeof(randomBytes)) != 1) {
        return "";
    }

    const char characters[] = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    std::string salt = "$2b$12$";
    unsigned long long state = 0;

    for (int index = 0; index < 16; ++index) {
        state = (state * 257) ^ randomBytes[index];
    }
    for (int index = 0; index < 22; ++index) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        salt.push_back(characters[(state >> 32) % 64]);
    }

    crypt_data data;
    data.initialized = 0;
    char* result = crypt_r(password.c_str(), salt.c_str(), &data);
    if (result == nullptr) {
        return "";
    }
    return result;
}

bool verifyPassword(const std::string& password, const std::string& hash) {
    crypt_data data;
    data.initialized = 0;
    char* result = crypt_r(password.c_str(), hash.c_str(), &data);
    if (result == nullptr || std::string(result).size() != hash.size()) {
        return false;
    }
    return CRYPTO_memcmp(result, hash.data(), hash.size()) == 0;
}

std::string createJwt(const std::string& subject, const std::string& role, int ttlSeconds) {
    std::string secret = env("JWT_SECRET");
    if (secret.empty()) {
        return "";
    }

    json header = {{"alg", "HS256"}, {"typ", "JWT"}};
    long now = static_cast<long>(std::time(nullptr));
    json payload = {
        {"sub", subject},
        {"role", role},
        {"iat", now},
        {"exp", now + ttlSeconds}
    };

    std::string signingInput = b64url(header.dump()) + "." + b64url(payload.dump());
    return signingInput + "." + b64url(hmacSha256(secret, signingInput));
}

AuthUser verifyJwt(const std::string& token) {
    AuthUser result = {false, nullptr};
    std::string secret = env("JWT_SECRET");
    if (secret.empty()) {
        return result;
    }

    std::size_t firstDot = token.find('.');
    std::size_t secondDot = token.find('.', firstDot + 1);
    if (firstDot == std::string::npos || secondDot == std::string::npos) {
        return result;
    }

    std::string signingInput = token.substr(0, secondDot);
    std::string expectedSignature = b64url(hmacSha256(secret, signingInput));
    std::string suppliedSignature = token.substr(secondDot + 1);
    if (expectedSignature.size() != suppliedSignature.size() ||
        CRYPTO_memcmp(expectedSignature.data(), suppliedSignature.data(),
                      suppliedSignature.size()) != 0) {
        return result;
    }

    try {
        std::string encodedPayload = token.substr(firstDot + 1,
                                                  secondDot - firstDot - 1);
        json payload = json::parse(b64urlDecode(encodedPayload));
        if (!payload.contains("exp") || !payload["exp"].is_number_integer()) {
            return result;
        }
        if (payload["exp"].get<long>() < std::time(nullptr)) {
            return result;
        }
        result.valid = true;
        result.data = payload;
    } catch (...) {
        result.valid = false;
    }
    return result;
}

std::string escapeLike(const std::string& value) {
    std::string output;
    for (std::size_t index = 0; index < value.size(); ++index) {
        char character = value[index];
        if (character == '%' || character == '_' || character == '\\') {
            output.push_back('\\');
        }
        output.push_back(character);
    }
    return output;
}

crow::response jsonResponse(int status, const json& body) {
    crow::response response(status, body.dump());
    response.add_header("Content-Type", "application/json");
    return response;
}

crow::response ok(const json& data, const std::string& message) {
    return jsonResponse(200,
                        {{"success", true}, {"message", message}, {"data", data}});
}

crow::response created(const json& data, const std::string& message) {
    return jsonResponse(201,
                        {{"success", true}, {"message", message}, {"data", data}});
}

crow::response fail(int status, const std::string& message, const json& errors) {
    return jsonResponse(status,
                        {{"success", false}, {"message", message}, {"errors", errors}});
}

json bodyJson(const crow::request& request) {
    try {
        return json::parse(request.body);
    } catch (...) {
        return nullptr;
    }
}

AuthUser bearerUser(const crow::request& request) {
    AuthUser result = {false, nullptr};
    std::string authorization = request.get_header_value("Authorization");
    if (authorization.rfind("Bearer ", 0) != 0) {
        return result;
    }
    return verifyJwt(authorization.substr(7));
}

bool validEmail(const std::string& email) {
    if (email.empty()) {
        return false;
    }

    int atCount = 0;
    int atPosition = -1;
    for (std::size_t index = 0; index < email.size(); ++index) {
        if (email[index] == '@') {
            atCount++;
            atPosition = static_cast<int>(index);
        }
        if (email[index] == ' ') {
            return false;
        }
    }

    return atCount == 1 && atPosition > 0 &&
           atPosition + 1 < static_cast<int>(email.size());
}

int stringToInt(const std::string& text) {
    return std::atoi(text.c_str());
}

long resultRows(PGresult* result) {
    if (result == nullptr) {
        return 0;
    }
    return PQntuples(result);
}

json rowToJson(PGresult* result, int row) {
    json object;
    if (result == nullptr) {
        return object;
    }

    int columns = PQnfields(result);
    for (int column = 0; column < columns; ++column) {
        const char* name = PQfname(result, column);
        const char* value = PQgetvalue(result, row, column);
        if (PQgetisnull(result, row, column)) {
            object[name] = nullptr;
        } else {
            std::string text = value;
            if (text == "true" || text == "false") {
                object[name] = text == "true";
            } else {
                object[name] = text;
            }
        }
    }
    return object;
}

json rowsToJson(PGresult* result) {
    json items = json::array();
    if (result == nullptr) {
        return items;
    }

    int rows = PQntuples(result);
    for (int row = 0; row < rows; ++row) {
        items.push_back(rowToJson(result, row));
    }
    return items;
}

std::string randomToken() {
    unsigned char bytes[32];
    if (RAND_bytes(bytes, sizeof(bytes)) != 1) {
        return "";
    }
    return b64url(std::string(reinterpret_cast<char*>(bytes), sizeof(bytes)));
}

void CorsMiddleware::after_handle(crow::request& request,
                                  crow::response& response,
                                  context&) {
    std::string origin = request.get_header_value("Origin");
    std::string environment = env("APP_ENV", "development");
    bool allowed = false;

    if (environment != "production" &&
        (origin == "http://localhost:5500" ||
         origin == "http://127.0.0.1:5500" ||
         origin == "http://0.0.0.0:5500")) {
        allowed = true;
    }

    std::string configured = env("CORS_ORIGINS", env("CORS_ORIGIN"));
    std::istringstream origins(configured);
    std::string candidate;
    while (std::getline(origins, candidate, ',')) {
        std::size_t first = candidate.find_first_not_of(" \t");
        std::size_t last = candidate.find_last_not_of(" \t");
        if (first != std::string::npos) {
            candidate = candidate.substr(first, last - first + 1);
            if (candidate == origin && candidate != "*") {
                allowed = true;
            }
        }
    }

    if (allowed) {
        response.add_header("Access-Control-Allow-Origin", origin);
    }
    response.add_header("Vary", "Origin");
    response.add_header("Access-Control-Allow-Credentials", "true");
    response.add_header("Access-Control-Allow-Headers",
                        "Authorization, Content-Type");
    response.add_header("Access-Control-Allow-Methods",
                        "GET, POST, PUT, PATCH, DELETE, OPTIONS");
}
