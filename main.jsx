import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { getUser } from "./api";
import { Admin, ServiceForm } from "./Admin";
import { Booking, Home, Login, MyBookings, Services } from "./Pages";
import "./style.css";

function App() {
  const [user, setUser] = useState(getUser());
  const go = useNavigate();
  const signIn = (data) => {
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    go(data.is_admin ? "/admin" : "/");
  };
  const signOut = () => {
    localStorage.removeItem("user");
    setUser(null);
    go("/");
  };
  const member = (page) => (user ? page : <Navigate to="/login" />);
  const admin = (page) => (user?.is_admin ? page : <Navigate to="/login" />);
  return (
    <>
      <nav>
        <Link className="logo" to="/">BookEase</Link>
        <div className="row">
          <Link className="btn ghost" to="/services">Services</Link>
          <Link className="btn ghost" to="/my-bookings">My Bookings</Link>
          {user?.is_admin && <Link className="btn ghost" to="/admin">Admin</Link>}
          {user ? <button className="btn" onClick={signOut}>Logout</button> : <Link className="btn" to="/login">Login / Register</Link>}
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/login" element={<Login signIn={signIn} />} />
        <Route path="/book/:id" element={member(<Booking />)} />
        <Route path="/my-bookings" element={member(<MyBookings />)} />
        <Route path="/admin" element={admin(<Admin />)} />
        <Route path="/admin/service/:id" element={admin(<ServiceForm />)} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

createRoot(document.getElementById("root")).render(<BrowserRouter><App /></BrowserRouter>);
