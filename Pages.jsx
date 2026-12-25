import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "./api";

const CATEGORIES = ["Barber Shop", "Hotels", "Function Halls"];
const SLOTS = ["10:00", "11:00", "12:00", "16:00", "17:00"];
export const rupees = (n) => "₹" + Number(n).toLocaleString("en-IN");

export function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = () => api(path).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [path]);
  return { data, error, setError, load };
}

function Cards({ list }) {
  return (
    <div className="grid">
      {list.map((s) => (
        <div className="box" key={s.id}>
          {s.image_url ? <img className="thumb" src={s.image_url} alt={s.name} /> : <div className="thumb" />}
          <h3>{s.name}</h3>
          <p>{s.category} · {rupees(s.price)}</p>
          <p>{s.description}</p>
          <Link className="btn" to={`/book/${s.id}`}>Book now</Link>
        </div>
      ))}
    </div>
  );
}

function ServiceList({ title, search }) {
  const { data, error } = useLoad("/services/");
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState("");
  const category = params.get("category") || "All";
  const list = (data || []).filter((s) =>
    (category === "All" || s.category === category) && s.name.toLowerCase().includes(text.toLowerCase()));
  return (
    <main>
      <h1>{title}</h1>
      {search && <label>Search<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search services" /></label>}
      <div className="row">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} className={"btn ghost" + (c === category ? " on" : "")} onClick={() => setParams({ category: c })}>{c}</button>
        ))}
      </div>
      {error && <div className="error">{error}</div>}
      {!data && !error && <p>Loading services...</p>}
      {data && list.length === 0 && <p>No services found.</p>}
      <Cards list={list} />
    </main>
  );
}

export const Home = () => <ServiceList title="Book salons, hotels and function halls" />;
export const Services = () => <ServiceList title="All services" search />;

export function Login({ signIn }) {
  const [isNew, setNew] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      signIn(await api(isNew ? "/register/" : "/login/", "POST", form));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const field = (key, label, type = "text") => (
    <label>{label}<input type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );
  return (
    <main className="narrow">
      <form className="box" onSubmit={submit}>
        <h1>{isNew ? "Create account" : "Login"}</h1>
        <div className="row">
          <button type="button" className={isNew ? "btn" : "btn ghost"} onClick={() => setNew(true)}>Register</button>
          <button type="button" className={isNew ? "btn ghost" : "btn"} onClick={() => setNew(false)}>Login</button>
        </div>
        {isNew && field("name", "Full name")}
        {field("email", isNew ? "Email" : "Email ", isNew ? "email" : "text")}
        {isNew && field("phone", "Phone", "tel")}
        {field("password", "Password", "password")}
        {error && <div className="error">{error}</div>}
        <button className="btn" disabled={busy}>{isNew ? "Register" : "Login"}</button>
      </form>
    </main>
  );
}

export function Booking() {
  const { id } = useParams();
  const go = useNavigate();
  const { data: service, error, setError } = useLoad(`/services/${id}/`);
  const [form, setForm] = useState({ date: "", time: "", guests: 1, notes: "" });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!form.time) return setError("Choose a time slot.");
    try {
      await api("/bookings/", "POST", { ...form, service: id });
      go("/my-bookings");
    } catch (err) {
      setError(err.message);
    }
  };
  if (!service) return <main>{error ? <div className="error">{error}</div> : <p>Loading...</p>}</main>;
  return (
    <main>
      <h1>Book your slot</h1>
      <form className="two" onSubmit={submit}>
        <div className="box">
          <label>Service<input value={service.name} readOnly /></label>
          <label>Date<input type="date" required value={form.date} onChange={set("date")} /></label>
          <b>Time slot</b>
          <div className="row">
            {SLOTS.map((t) => (
              <button type="button" key={t} className={"btn ghost" + (form.time === t ? " on" : "")} onClick={() => setForm({ ...form, time: t })}>{t}</button>
            ))}
          </div>
          <label>Guests (hotel / hall)<input type="number" min="1" value={form.guests} onChange={set("guests")} /></label>
          <label>Notes<input maxLength="300" value={form.notes} onChange={set("notes")} placeholder="Optional" /></label>
        </div>
        <div className="box">
          <h2>Booking summary</h2>
          <p>{service.name} · {service.category}</p>
          <p>{form.date || "Date not selected"} {form.time}</p>
          <h2>Total: {rupees(service.price)}</h2>
          {error && <div className="error">{error}</div>}
          <button className="btn">Confirm booking</button>
        </div>
      </form>
    </main>
  );
}

export function MyBookings() {
  const { data, error, setError, load } = useLoad("/bookings/");
  const cancel = (id) => api(`/bookings/${id}/`, "PATCH", { status: "Cancelled" }).then(load).catch((e) => setError(e.message));
  return (
    <main className="narrow">
      <h1>My bookings</h1>
      {error && <div className="error">{error}</div>}
      {data?.length === 0 && <p>No bookings yet. <Link to="/services">Choose a service</Link>.</p>}
      {data?.map((b) => (
        <div className="box" key={b.id}>
          <h3>{b.service_name}</h3>
          <p>{b.date} · {b.time} · {b.guests} guest(s)</p>
          <div className="row">
            <b>{b.status}</b>
            {b.status !== "Cancelled" && <button className="btn ghost" onClick={() => cancel(b.id)}>Cancel booking</button>}
          </div>
        </div>
      ))}
    </main>
  );
}
