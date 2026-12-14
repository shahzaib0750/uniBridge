#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerEvents(crow::App<CorsMiddleware>& app, Database& db);
