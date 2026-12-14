#pragma once

#include <crow.h>

#include "helpers.h"

struct Database;

void registerNotifications(crow::App<CorsMiddleware>& app, Database& db);
