find_package(Crow CONFIG REQUIRED)
find_package(PostgreSQL REQUIRED)
find_package(nlohmann_json CONFIG REQUIRED)
find_package(OpenSSL REQUIRED)

add_executable(unibridge_api
    src/main.cpp
)

target_include_directories(unibridge_api
    PRIVATE
        ${CMAKE_CURRENT_SOURCE_DIR}/include
)

target_link_libraries(unibridge_api
    PRIVATE
        Crow::Crow
        PostgreSQL::PostgreSQL
        nlohmann_json::nlohmann_json
        OpenSSL::Crypto
        crypt
)

target_compile_options(unibridge_api
    PRIVATE
        -Wall
        -Wextra
        -Wpedantic
)
