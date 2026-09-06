import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Phone, CheckCircle, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import SpecularButton from '../components/SpecularButton';
import { authService } from '../services/supabaseAuth';

export default function AuthPage({ setActivePage }) {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [branch, setBranch] = useState('client'); // 'client' or 'employee'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      let res;
      if (mode === 'signup') {
        // Flow A: New Client Signup -> creates role = "client"
        res = await authService.signUp({
          email: form.email,
          password: form.password,
          name: form.name,
          phone: form.phone,
          role: 'client',
        });
      } else {
        // Flow B/C: Direct Client or Employee/Kiosk Login
        res = await authService.signIn({
          email: form.email,
          password: form.password,
          roleHint: branch === 'employee' ? 'employee' : 'client',
        });
      }

      setLoading(false);

      if (!res.success) {
        setErrorMsg(res.error || 'Authentication failed. Please verify your credentials.');
        return;
      }

      // Check users.role and route to destination
      const role = (res.user?.role || 'client').toLowerCase();
      let destination = '/dashboard';

      if (role === 'kiosk') {
        destination = '/dashboard?role=kiosk';
      } else if (role === 'employee' || role === 'admin') {
        destination = '/dashboard?role=employee';
      }

      setSuccessMsg(
        mode === 'signup'
          ? 'Account successfully created! Entering your secure portal…'
          : `Signed in as ${res.user?.name || 'Authorized User'}. Redirecting…`
      );

      setTimeout(() => {
        window.location.href = destination;
      }, 700);
    } catch (err) {
      setLoading(false);
      setErrorMsg(err.message || 'An unexpected authentication error occurred.');
    }
  };

  const trustQuotes = [
    { text: "Vfinfit's statutory deposit protection and automated compliance gave our business complete peace of mind.", author: "Priya S.", role: "Individual Taxpayer & MSME Director" },
    { text: "Zero hidden fees and real-time MCA tracking — exactly what they quoted is what we paid.", author: "Rajesh M.", role: "Enterprise Client" },
  ];

  return (
    <div className="min-h-[85vh] flex items-stretch text-slate-900 dreamy-pastel-bg">
      
      {/* Left panel — Single Shared Login & Signup Surface with Dreamy Pastel Box */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md space-y-6 dreamy-pastel-bg border border-white/80 rounded-3xl p-8 shadow-[0_20px_50px_rgba(29,36,171,0.12)]">
          
          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Vfinfit Logo"
                className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm"
              />
              <span className="text-xl font-black text-[#071747]">Vfinfit</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 pt-2 font-['Outfit']">
              {mode === 'login' ? 'Sign In to Vfinfit' : 'Create Protected Account'}
            </h1>
            <p className="text-xs text-slate-600 font-medium">
              {mode === 'login'
                ? 'Single shared portal for Clients, Employees, and Kiosk Terminals'
                : 'Open your DICGC-protected statutory account (India)'}
            </p>
          </div>

          {/* Mode Switcher: Sign In vs Sign Up */}
          <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-100/80 gap-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setMode('login'); setErrorMsg(''); }}
              className={`flex-1 py-2 rounded-lg transition-all text-center cursor-pointer ${
                mode === 'login' ? 'bg-[#071747] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setBranch('client'); setErrorMsg(''); }}
              className={`flex-1 py-2 rounded-lg transition-all text-center cursor-pointer ${
                mode === 'signup' ? 'bg-[#071747] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Branch Switcher for Sign In: Client vs Employee/Kiosk */}
          {mode === 'login' && (
            <div className="flex items-center justify-between text-xs font-bold px-1 text-slate-500">
              <span>Account Type:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBranch('client')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    branch === 'client' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Client Portal
                </button>
                <button
                  type="button"
                  onClick={() => setBranch('employee')}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    branch === 'employee' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Employee / Kiosk
                </button>
              </div>
            </div>
          )}

          {/* Feedback Messages */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">FULL NAME</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Vikram Malhotra"
                      required
                      className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#071747] font-medium"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">PHONE NUMBER (WHATSAPP)</label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#071747] font-medium font-mono"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {branch === 'employee' && mode === 'login' ? 'OFFICIAL WORK EMAIL / USER ID' : 'EMAIL ADDRESS'}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={branch === 'employee' ? 'employee@finfit.io' : 'name@company.com'}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#071747] font-medium"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">PASSWORD</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#071747] font-medium"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <SpecularButton
              type="submit"
              size="md"
              radius={12}
              baseColor="#071747"
              textColor="#ffffff"
              lineColor="#38bdf8"
              intensity={0.8}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <span>Verifying credentials…</span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  {mode === 'login' ? 'Sign In Securely' : 'Create Vault Account'}
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </SpecularButton>
          </form>

          {/* Quick switch helper */}
          <div className="pt-2 text-center">
            {mode === 'login' ? (
              <p className="text-xs text-slate-500 font-medium">
                Need a new client vault?{' '}
                <button
                  onClick={() => { setMode('signup'); setBranch('client'); setErrorMsg(''); }}
                  className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer underline"
                >
                  Create Account
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-500 font-medium">
                Already have an account?{' '}
                <button
                  onClick={() => { setMode('login'); setErrorMsg(''); }}
                  className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer underline"
                >
                  Sign In
                </button>
              </p>
            )}
          </div>

        </div>
      </div>

      {/* Right panel — Orbital Trust Showcase */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 border-l border-slate-200 items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[400px] h-[400px] rounded-full border border-blue-200 animate-[spin_60s_linear_infinite]" />
          <div className="absolute w-[300px] h-[300px] rounded-full border border-emerald-200 animate-[spin_45s_linear_infinite_reverse]" />
          <div className="absolute w-[200px] h-[200px] rounded-full border border-indigo-200 animate-[spin_30s_linear_infinite]" />
        </div>

        <div className="absolute top-[15%] right-[20%] px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs text-emerald-800 font-mono font-bold shadow-sm">
          DICGC ₹50L ✓
        </div>
        <div className="absolute bottom-[25%] left-[15%] px-3 py-1.5 bg-white border border-blue-300 rounded-xl text-xs text-blue-800 font-mono font-bold shadow-sm">
          ISO 27001 ✓
        </div>
        <div className="absolute top-[40%] left-[10%] px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs text-amber-800 font-mono font-bold shadow-sm">
          0% HIDDEN FEES ✓
        </div>

        <div className="relative z-10 max-w-sm text-center space-y-4 bg-white/90 backdrop-blur-md p-8 rounded-3xl border border-slate-200 shadow-xl">
          <img
            src="/logo.jpg"
            alt="Vfinfit"
            className="w-14 h-14 mx-auto rounded-full object-cover border-2 border-slate-200 shadow-md"
          />
          <blockquote className="text-xs text-slate-700 italic leading-relaxed font-medium">
            "{trustQuotes[0].text}"
          </blockquote>
          <div>
            <div className="text-sm font-bold text-slate-900">{trustQuotes[0].author}</div>
            <div className="text-[11px] text-slate-500 font-medium">{trustQuotes[0].role}</div>
          </div>
        </div>
      </div>

    </div>
  );
}
