#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerForum(crow::App<CorsMiddleware>& app, Database& db);
