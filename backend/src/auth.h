#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerAuth(crow::App<CorsMiddleware>& app, Database& db);
