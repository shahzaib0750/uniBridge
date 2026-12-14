#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerAdmin(crow::App<CorsMiddleware>& app, Database& db);
