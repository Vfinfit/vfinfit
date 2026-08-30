import React, { useState } from 'react';
import { ShieldCheck, Eye, EyeOff, Lock, CheckCircle2 } from 'lucide-react';
import SpecularButton from '../components/SpecularButton';

export default function AuthPage({ setActivePage }) {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setActivePage('otp');
  };

  const trustQuotes = [
    { text: "Vfinfit's deposit protection gave me complete peace of mind.", author: "Priya S.", role: "Individual Taxpayer" },
    { text: "Zero hidden fees — exactly what they quoted is what I paid.", author: "Rajesh M.", role: "MSME Owner" },
  ];

  const [quoteIndex] = useState(0);

  return (
    <div className="min-h-[85vh] flex items-stretch text-slate-900 bg-white">
      
      {/* Left panel — Auth 4 sign-in form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Vfinfit Logo"
                className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm"
              />
              <span className="text-xl font-black text-slate-900">Vfinfit</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 pt-4">Sign in to your vault</h1>
            <p className="text-sm text-slate-600 font-medium">Access your DICGC protected statutory account dashboard</p>
          </div>

          {/* OAuth buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-sm cursor-pointer">
              <span className="text-base">G</span> Google
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-sm cursor-pointer">
              <span className="text-base">⌘</span> Apple
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs text-slate-400 font-medium">or continue with email</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@company.com"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 font-medium shadow-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 font-medium pr-10 shadow-xs"
                />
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
              baseColor="#1d54f7"
              textColor="#ffffff"
              lineColor="#3b78ff"
              intensity={0.8}
              className="w-full"
            >
              <Lock className="w-4 h-4" />
              Sign In Securely
            </SpecularButton>
          </form>

          <p className="text-xs text-slate-500 text-center font-medium">
            Don't have an account?{' '}
            <button onClick={() => setActivePage('overview')} className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer">
              Create insured vault
            </button>
          </p>
        </div>
      </div>

      {/* Right panel — Orbital trust ring showcase (Light Mode gradient) */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 border-l border-slate-200 items-center justify-center p-12 relative overflow-hidden">
        
        {/* Orbital rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[400px] h-[400px] rounded-full border border-blue-200 animate-[spin_60s_linear_infinite]" />
          <div className="absolute w-[300px] h-[300px] rounded-full border border-emerald-200 animate-[spin_45s_linear_infinite_reverse]" />
          <div className="absolute w-[200px] h-[200px] rounded-full border border-indigo-200 animate-[spin_30s_linear_infinite]" />
        </div>

        {/* Trust badge nodes on orbit */}
        <div className="absolute top-[15%] right-[20%] px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs text-emerald-800 font-mono font-bold shadow-sm">
          DICGC ₹50L ✓
        </div>
        <div className="absolute bottom-[25%] left-[15%] px-3 py-1.5 bg-white border border-blue-300 rounded-xl text-xs text-blue-800 font-mono font-bold shadow-sm">
          ISO 27001 ✓
        </div>
        <div className="absolute top-[40%] left-[10%] px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs text-amber-800 font-mono font-bold shadow-sm">
          0% FEES ✓
        </div>

        {/* Customer quote card */}
        <div className="relative z-10 max-w-sm text-center space-y-4 bg-white/90 backdrop-blur-md p-8 rounded-3xl border border-slate-200 shadow-xl">
          <img
            src="/logo.jpg"
            alt="Vfinfit"
            className="w-14 h-14 mx-auto rounded-full object-cover border-2 border-slate-200 shadow-md"
          />
          <blockquote className="text-sm text-slate-700 italic leading-relaxed font-medium">
            "{trustQuotes[quoteIndex].text}"
          </blockquote>
          <div>
            <div className="text-sm font-bold text-slate-900">{trustQuotes[quoteIndex].author}</div>
            <div className="text-xs text-slate-500 font-medium">{trustQuotes[quoteIndex].role}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
