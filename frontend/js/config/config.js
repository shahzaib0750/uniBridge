const configuredApiUrl = window.UNIBRIDGE_API_BASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);
const apiBaseUrl = configuredApiUrl
  || (localHosts.has(window.location.hostname) ? "http://127.0.0.1:18080" : null);

if (!apiBaseUrl) {
  throw new Error(
    "UniBridge API URL is not configured. Set window.UNIBRIDGE_API_BASE_URL before loading the app."
  );
}

const parsedApiUrl = new URL(apiBaseUrl, window.location.origin);
if (!["http:", "https:"].includes(parsedApiUrl.protocol)) {
  throw new Error("UniBridge API URL must use HTTP or HTTPS.");
}
if (parsedApiUrl.port === "5500") {
  throw new Error("UniBridge API URL points to the frontend server. Configure the C++ backend URL instead.");
}

export const APP_CONFIG = Object.freeze({
  appName: "UniBridge",
  apiBaseUrl: parsedApiUrl.origin,
});
