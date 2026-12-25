const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export const getUser = () => JSON.parse(localStorage.getItem("user") || "null");

export async function api(path, method = "GET", body) {
  const user = getUser();
  const headers = { "Content-Type": "application/json" };
  if (user) headers.Authorization = `Token ${user.token}`;
  const res = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.removeItem("user");
    window.location.assign("/login");
  }
  if (!res.ok) {
    const text = Object.entries(data).map(([k, v]) => (["detail", "non_field_errors"].includes(k) ? v : `${k}: ${v}`)).join(" ");
    throw new Error(text || "Something went wrong. Try again.");
  }
  return data;
}
