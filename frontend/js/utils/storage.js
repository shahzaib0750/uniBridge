const USER_KEY = "unibridge.user";
const TOKEN_KEY = "unibridge.accessToken";
const REFRESH_TOKEN_KEY = "unibridge.refreshToken";

export function saveUser(user) {
  if (!user) {
    sessionStorage.removeItem(USER_KEY);
    return;
  }

  const safeUser = {
    id: user.id,
    role: user.role,
    fullName: user.fullName || user.name,
    email: user.email,
    department: user.department,
    semester: user.semester,
  };

  sessionStorage.setItem(USER_KEY, JSON.stringify(safeUser));
}

export function getSavedUser() {
  try {
    const value = sessionStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function saveAccessToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function getAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveRefreshToken(token) {
  if (token) {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}
