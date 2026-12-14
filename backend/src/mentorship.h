#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerMentorship(crow::App<CorsMiddleware>& app, Database& db);
