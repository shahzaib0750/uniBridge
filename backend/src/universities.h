#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerUniversities(crow::App<CorsMiddleware>& app, Database& db);
