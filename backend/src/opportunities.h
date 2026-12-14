#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerOpportunities(crow::App<CorsMiddleware>& app, Database& db);
