#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerStudents(crow::App<CorsMiddleware>& app, Database& db);
