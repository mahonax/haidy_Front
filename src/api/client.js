export const STORE_API_BASE = (import.meta.env.VITE_STORE_API_BASE || "http://localhost:4000").replace(/\/$/, "");
export const ADMIN_API_BASE = (import.meta.env.VITE_ADMIN_API_BASE || `${STORE_API_BASE}/admin`).replace(/\/$/, "");

let csrfTokenCache = "";

export function setCsrfToken(token) {
  csrfTokenCache = token || "";
}

export function getCsrfToken() {
  return csrfTokenCache;
}

export async function apiFetch(url, options = {}, { admin = false } = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (admin && ["POST", "PUT", "PATCH", "DELETE"].includes((options.method || "GET").toUpperCase())) {
    if (csrfTokenCache) headers["x-csrf-token"] = csrfTokenCache;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: admin ? "include" : "same-origin",
  });

  if (options.responseType === "blob") {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.blob();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function isSafeImageUrl(url) {
  const value = String(url || "").trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveMediaUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (value.startsWith("/uploads/")) {
    return `${STORE_API_BASE}${value}`;
  }
  return value;
}

export async function uploadAdminImage(file) {
  if (!file) {
    throw new Error("اختر صورة أولاً");
  }
  const formData = new FormData();
  formData.append("image", file);

  return apiFetch(
    `${ADMIN_API_BASE}/uploads`,
    {
      method: "POST",
      body: formData,
    },
    { admin: true }
  );
}
