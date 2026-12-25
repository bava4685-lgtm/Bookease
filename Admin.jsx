import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "./api";
import { rupees, useLoad } from "./Pages";

export function Admin() {
  const services = useLoad("/services/");
  const bookings = useLoad("/bookings/");
  const stats = useLoad("/stats/");
  const [error, setError] = useState("");
  const run = (promise) => promise
    .then(() => { setError(""); services.load(); bookings.load(); stats.load(); })
    .catch((e) => setError(e.message));
  const remove = (path) => window.confirm("Delete this item?") && run(api(path, "DELETE"));
  const setStatus = (id, status) => run(api(`/bookings/${id}/`, "PATCH", { status }));
  return (
    <main>
      <div className="row"><h1>Admin panel</h1><Link className="btn" to="/admin/service/new">+ Add service</Link></div>
      {error && <div className="error">{error}</div>}
      <div className="grid">
        {[["Services", "services"], ["Bookings today", "today"], ["Pending", "pending"]].map(([label, key]) => (
          <div className="box" key={key}><p>{label}</p><h1>{stats.data?.[key] ?? "-"}</h1></div>
        ))}
      </div>
      <div className="box">
        <h2>Services</h2>
        <table>
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Actions</th></tr></thead>
          <tbody>
            {services.data?.map((s) => (
              <tr key={s.id}><td>{s.name}</td><td>{s.category}</td><td>{rupees(s.price)}</td>
                <td><div className="row">
                  <Link className="btn ghost" to={`/admin/service/${s.id}`}>Edit</Link>
                  <button className="btn ghost" onClick={() => remove(`/services/${s.id}/`)}>Delete</button>
                </div></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="box">
        <h2>Bookings</h2>
        <table>
          <thead><tr><th>Customer</th><th>Service</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {bookings.data?.map((b) => (
              <tr key={b.id}><td>{b.customer}</td><td>{b.service_name}</td><td>{b.date} {b.time}</td><td>{b.status}</td>
                <td><div className="row">
                  {b.status === "Pending" && <button className="btn" onClick={() => setStatus(b.id, "Confirmed")}>Approve</button>}
                  {b.status !== "Cancelled" && <button className="btn ghost" onClick={() => setStatus(b.id, "Cancelled")}>Cancel</button>}
                  <button className="btn ghost" onClick={() => remove(`/bookings/${b.id}/`)}>Delete</button>
                </div></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

const EMPTY = { name: "", category: "Barber Shop", price: "", description: "", image_url: "" };

export function ServiceForm() {
  const { id } = useParams();
  const isNew = id === "new";
  const go = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  useEffect(() => {
    if (isNew) setForm(EMPTY);
    else api(`/services/${id}/`).then(setForm).catch((e) => setError(e.message));
  }, [id]);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(isNew ? "/services/" : `/services/${id}/`, isNew ? "POST" : "PUT", form);
      go("/admin");
    } catch (err) {
      setError(err.message);
    }
  };
  const field = (key, label, props) => (
    <label>{label}<input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} /></label>
  );
  return (
    <main className="narrow">
      <h1>{isNew ? "Add service" : "Edit service"}</h1>
      <form className="box" onSubmit={submit}>
        {field("name", "Service name", { required: true })}
        <label>Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option>Barber Shop</option><option>Hotels</option><option>Function Halls</option>
          </select>
        </label>
        {field("price", "Price (₹)", { type: "number", min: 0, required: true })}
        {field("description", "Description")}
        {field("image_url", "Image URL", { type: "url" })}
        {error && <div className="error">{error}</div>}
        <div className="row"><button className="btn">Save service</button><Link className="btn ghost" to="/admin">Cancel</Link></div>
      </form>
    </main>
  );
}
