import React from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <Logo light />
          <p>Professional tax, compliance and financial solutions built around transparency.</p>
        </div>
        <div><h4>Company</h4><Link to="/about">About</Link><Link to="/blog">Insights</Link><Link to="/contact">Contact</Link></div>
        <div><h4>Trust</h4><Link to="/licensing">Licensing</Link><Link to="/security">Security</Link><Link to="/trust-center">Trust Center</Link></div>
        <div><h4>Support</h4><Link to="/faq">FAQ</Link><Link to="/download">Download</Link><Link to="/risk-disclosures">Risk disclosures</Link></div>
      </div>
      <div className="footer-bottom">© 2026 VFINFIT Tax Consultant. All rights reserved.</div>
    </footer>
  );
}