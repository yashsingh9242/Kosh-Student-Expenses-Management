const TOKEN_KEY = "kosh_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers,
      body: isFormData ? options.body : options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error("Cannot connect to backend server. Ensure the Express server is running on port 5000.");
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { message: text } : {};
  }

  if (!response.ok) {
    if (response.status >= 500 && !payload?.error) {
      throw new Error("Backend API is unreachable or returned a server error. Make sure the server is running.");
    }
    throw new Error(payload?.error || payload?.message || `Request failed (${response.status})`);
  }

  return payload;
}
