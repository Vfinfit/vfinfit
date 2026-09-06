"use client";

import * as React from "react";
import { Send, Facebook, Twitter, Instagram, Linkedin, Sun, Moon, MapPin, Phone, Mail } from "lucide-react";

export default function Footerdemo({ onNavigate }) {
  const [email, setEmail] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setTimeout(() => setSubscribed(false), 4000);
      setEmail("");
    }
  };

  const nav = (view) => {
    if (onNavigate) {
      onNavigate(view);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="relative border-t border-slate-200 bg-white text-slate-900 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          
          {/* Column 1: Newsletter / Stay Connected */}
          <div className="relative space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-bai tracking-tight text-slate-900">
              Stay Connected
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Join our compliance newsletter for real-time GST, ITR updates, and regulatory tax alerts.
            </p>
            <form onSubmit={handleSubscribe} className="relative mt-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full h-11 pl-4 pr-12 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D24AB]/30 focus:border-[#1D24AB] transition-all"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 h-8 w-8 rounded-lg bg-[#1D24AB] hover:bg-[#161B87] text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-sm"
                title="Subscribe"
              >
                <Send className="h-4 w-4" />
                <span className="sr-only">Subscribe</span>
              </button>
            </form>
            {subscribed && (
              <p className="text-xs font-semibold text-emerald-600 animate-fadeIn">
                ✓ Thank you for subscribing to VFinFit updates!
              </p>
            )}
            <div className="absolute -right-4 top-0 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="mb-4 text-base font-bold uppercase tracking-wider text-slate-900">
              Quick Links
            </h3>
            <nav className="space-y-2.5 text-sm font-medium text-slate-600">
              <button
                onClick={() => nav("home")}
                className="block text-left hover:text-[#1D24AB] transition-colors cursor-pointer"
              >
                Home
              </button>
              <button
                onClick={() => nav("about")}
                className="block text-left hover:text-[#1D24AB] transition-colors cursor-pointer"
              >
                About Us
              </button>
              <button
                onClick={() => nav("services")}
                className="block text-left hover:text-[#1D24AB] transition-colors cursor-pointer"
              >
                Services &amp; Compliance Hub
              </button>
              <button
                onClick={() => nav("pricing")}
                className="block text-left hover:text-[#1D24AB] transition-colors cursor-pointer"
              >
                Pricing &amp; Plans
              </button>
              <button
                onClick={() => nav("contact")}
                className="block text-left hover:text-[#1D24AB] transition-colors cursor-pointer"
              >
                Contact &amp; Support
              </button>
              <button
                onClick={() => nav("client-login")}
                className="block text-left text-[#1D24AB] font-bold hover:underline cursor-pointer"
              >
                Customer Portal Login
              </button>
            </nav>
          </div>

          {/* Column 3: Contact Us */}
          <div>
            <h3 className="mb-4 text-base font-bold uppercase tracking-wider text-slate-900">
              Contact Us
            </h3>
            <address className="space-y-2.5 text-sm not-italic font-normal text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#1D24AB] shrink-0 mt-0.5" />
                <span>Sector 15, Urban Estate, Faridabad, Haryana, India 121007</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#1D24AB] shrink-0" />
                <a href="tel:+919999054101" className="hover:text-[#1D24AB] transition">
                  +91 99990 54101
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#1D24AB] shrink-0" />
                <a href="mailto:contact@vfinfit.com" className="hover:text-[#1D24AB] transition">
                  contact@vfinfit.com
                </a>
              </p>
              <p className="text-xs text-slate-500 pt-1">
                Mon - Sat: 9:00 AM - 7:00 PM IST
              </p>
            </address>
          </div>

          {/* Column 4: Follow Us */}
          <div className="relative space-y-4">
            <h3 className="text-base font-bold uppercase tracking-wider text-slate-900">
              Follow Us
            </h3>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:text-white hover:bg-[#1877F2] hover:border-[#1877F2] flex items-center justify-center transition-all shadow-2xs hover:scale-105"
                title="Follow us on Facebook"
              >
                <Facebook className="h-4 w-4" />
                <span className="sr-only">Facebook</span>
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:text-white hover:bg-[#1DA1F2] hover:border-[#1DA1F2] flex items-center justify-center transition-all shadow-2xs hover:scale-105"
                title="Follow us on Twitter"
              >
                <Twitter className="h-4 w-4" />
                <span className="sr-only">Twitter</span>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:text-white hover:bg-[#E4405F] hover:border-[#E4405F] flex items-center justify-center transition-all shadow-2xs hover:scale-105"
                title="Follow us on Instagram"
              >
                <Instagram className="h-4 w-4" />
                <span className="sr-only">Instagram</span>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 hover:text-white hover:bg-[#0A66C2] hover:border-[#0A66C2] flex items-center justify-center transition-all shadow-2xs hover:scale-105"
                title="Connect with us on LinkedIn"
              >
                <Linkedin className="h-4 w-4" />
                <span className="sr-only">LinkedIn</span>
              </a>
            </div>

            {/* Theme Toggle Indicator */}
            <div className="pt-2 flex items-center gap-3">
              <Sun className="h-4 w-4 text-amber-500" />
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isDarkMode ? "bg-[#1D24AB]" : "bg-slate-300"
                }`}
                title="Toggle visual mode"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    isDarkMode ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
              <Moon className="h-4 w-4 text-slate-500" />
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Policies */}
        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            © 2026 VFinfit Financial Technologies Pvt Ltd. All rights reserved.
          </p>
          <nav className="flex flex-wrap gap-5 text-xs sm:text-sm font-medium text-slate-600">
            <button
              onClick={() => nav("privacy")}
              className="hover:text-[#1D24AB] transition cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => nav("terms")}
              className="hover:text-[#1D24AB] transition cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              onClick={() => nav("contact")}
              className="hover:text-[#1D24AB] transition cursor-pointer"
            >
              Cookie Settings
            </button>
          </nav>
        </div>

      </div>
    </footer>
  );
}

export { Footerdemo };
