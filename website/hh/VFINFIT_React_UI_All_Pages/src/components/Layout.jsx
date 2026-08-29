import React from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout({ children, dark = false }) {
  return <div className={dark ? "site dark-site" : "site"}><Navbar />{children}<Footer /></div>;
}