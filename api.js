const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export const getUser = () => JSON.parse(localStorage.getItem("user") || "null");

// DEMO MODE: live site has no real backend URL, so data is kept in this browser only
const DEMO = import.meta.env.PROD && /127\.0\.0\.1|localhost/.test(BASE);

const SEED = {
  users: [],
  bookings: [],
  services: [
    ["Haircut", "Barber Shop", 200], ["Shave", "Barber Shop", 120],
    ["Deluxe Room", "Hotels", 1500], ["Family Suite", "Hotels", 2800],
    ["Marriage Hall", "Function Halls", 25000], ["Party Hall", "Function Halls", 15000],
  ].map(([name, category, price], i) => ({ id: i + 1, name, category, price, description: "", image_url: "" })),
};

function demoApi(path, method, body) {
  const db = JSON.parse(localStorage.getItem("demo") || "null") || structuredClone(SEED);
  const me = getUser();
  const [kind, id] = path.split("/").filter(Boolean);
  const done = (value) => { localStorage.setItem("demo", JSON.stringify(db)); return value; };
  const fail = (text) => { throw new Error(text); };
  const session = (u) => ({ token: u.email, name: u.name, is_admin: !!u.admin });

  if (kind === "register") {
    const email = body.email.toLowerCase();
    if (db.users.some((u) => u.email === email)) fail("This email is already registered.");
    if (body.password.length < 8) fail("Password needs at least 8 characters.");
    const user = { name: body.name, email, password: body.password };
    db.users.push(user);
    return done(session(user));
  }
  if (kind === "login") {
    if (body.email === "admin" && body.password === "admin123") return session({ email: "admin", name: "Admin", admin: true });
    const user = db.users.find((u) => u.email === body.email.toLowerCase() && u.password === body.password);
    return user ? session(user) : fail("Wrong email or password.");
  }
  if (kind === "stats") {
    const today = new Date().toLocaleDateString("en-CA");
    return {
      services: db.services.length,
      today: db.bookings.filter((b) => b.date === today && b.status !== "Cancelled").length,
      pending: db.bookings.filter((b) => b.status === "Pending").length,
    };
  }

  const list = db[kind];
  const index = list.findIndex((x) => x.id === Number(id));
  if (method === "GET") {
    if (id) return list[index] || fail("Not found.");
    return kind === "bookings" && !me.is_admin ? list.filter((b) => b.owner === me.token) : list;
  }
  if (method === "DELETE") {
    if (kind === "services" && db.bookings.some((b) => b.service === Number(id))) fail("This service has bookings, so it cannot be deleted.");
    list.splice(index, 1);
    return done(null);
  }
  if (method === "PUT" || method === "PATCH") {
    list[index] = { ...list[index], ...body };
    return done(list[index]);
  }
  let row = { ...body, id: Date.now() };
  if (kind === "bookings") {
    const service = db.services.find((s) => s.id === Number(body.service));
    if (body.date < new Date().toLocaleDateString("en-CA")) fail("Choose today or a future date.");
    const taken = list.some((b) => b.service === service.id && b.date === body.date && b.status !== "Cancelled" &&
      (service.category !== "Barber Shop" || b.time === body.time));
    if (taken) fail("That slot is already booked. Choose another.");
    row = { ...row, service: service.id, service_name: service.name, customer: me.name, owner: me.token, status: "Pending" };
  }
  list.push(row);
  return done(row);
}

export async function api(path, method = "GET", body) {
  if (DEMO) return demoApi(path, method, body);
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
