cmake_minimum_required(VERSION 3.20)

project(UniBridge LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_subdirectory(backend)

enable_testing()
add_test(NAME api_health COMMAND cmake -E env APP_PORT=18080 curl -fsS http://127.0.0.1:18080/api/health)
