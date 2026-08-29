import React from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

const links = [
  ["/", "Overview"],
  ["/products", "Products"],
  ["/licensing", "Licensing"],
  ["/fees", "Fees"],
  ["/security", "Security"],
  ["/trust-center", "Trust Center"],
  ["/about", "About"]
];

export default function Navbar() {
  return (
    <header className="navbar">
      <Link to="/" className="brand-link"><Logo /></Link>
      <nav className="desktop-nav">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === "/"}>{label}</NavLink>
        ))}
      </nav>
      <div className="nav-actions">
        <Link className="verify-btn" to="/licensing"><ShieldCheck size={15}/> Verify</Link>
        <Link className="nav-login" to="/auth">Login</Link>
        <Link className="nav-cta" to="/contact">Talk to an expert</Link>
        <button className="menu-btn"><Menu size={20}/></button>
      </div>
    </header>
  );
}