import React, { useState } from 'react';
import { X, LogIn, Lock, Mail, User, Phone, Eye, EyeOff, Check, ArrowRight, Shield } from 'lucide-react';

export default function ClientPortalModal({ isOpen, onClose, onSwitchToStaff }) {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setSuccessMsg(mode === 'login' ? 'Authentication successful! Loading your Vault…' : 'Account registered! Entering Portal…');
      
      const userObj = {
        id: `usr_${Date.now()}`,
        name: name || email.split('@')[0] || 'Vault Client',
        email: email || 'client@example.com',
        role: 'CUSTOMER'
      };

      try {
        localStorage.setItem('finfit_auth_session', JSON.stringify({ authenticated: true, role: 'CUSTOMER', user: userObj }));
      } catch (err) {}

      setTimeout(() => {
        onClose();
        window.location.href = '/dashboard.html';
      }, 900);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      
      {/* Modal Dialog Card */}
      <div 
        className="w-full max-w-md bg-[#111113] border border-white/[0.08] rounded-[24px] shadow-2xl overflow-hidden text-white p-6 sm:p-7 animate-fadeIn relative"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-white/[0.06]">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              {mode === 'login' ? 'Welcome Back' : 'Create Vault Account'}
            </h3>
            <p className="text-xs text-[#A8A8AD] mt-0.5">
              {mode === 'login' 
                ? 'Sign in to access your financial compliance portal' 
                : 'Open your FDIC/FSCS protected statutory account'}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-[#6B6B70] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-[#171719] border border-white/[0.06] rounded-xl p-1 mt-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
              mode === 'login'
                ? 'bg-white text-[#0A0A0A] shadow-md'
                : 'text-[#A8A8AD] hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
              mode === 'signup'
                ? 'bg-white text-[#0A0A0A] shadow-md'
                : 'text-[#A8A8AD] hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {successMsg && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-400">
            ✓ {successMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          
          {mode === 'signup' && (
            <div>
              <label className="text-xs text-[#A8A8AD] block mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6B70]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Malhotra"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#171719] border border-white/[0.08] rounded-xl text-xs text-white placeholder-[#6B6B70] focus:outline-none focus:border-[#6DA4F8] transition-all font-medium"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-[#A8A8AD] block mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6B70]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#171719] border border-white/[0.08] rounded-xl text-xs text-white placeholder-[#6B6B70] focus:outline-none focus:border-[#6DA4F8] transition-all font-medium"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs text-[#A8A8AD]">Password</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => alert('Password reset link sent to your registered email.')}
                  className="text-xs text-[#6DA4F8] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6B70]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-[#171719] border border-white/[0.08] rounded-xl text-xs text-white placeholder-[#6B6B70] focus:outline-none focus:border-[#6DA4F8] transition-all font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B6B70] hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="text-xs text-[#A8A8AD] block mb-1.5">Mobile Number (Optional)</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6B70]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#171719] border border-white/[0.08] rounded-xl text-xs text-white placeholder-[#6B6B70] focus:outline-none focus:border-[#6DA4F8] transition-all font-medium"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            {mode === 'login' ? (
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#A8A8AD]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-white/20 bg-[#171719] accent-[#6DA4F8]"
                />
                <span>Remember me</span>
              </label>
            ) : (
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#A8A8AD]">
                <input
                  type="checkbox"
                  required
                  defaultChecked
                  className="w-3.5 h-3.5 rounded border-white/20 bg-[#171719] accent-[#6DA4F8]"
                />
                <span>I agree to Terms & Privacy Policy</span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-white hover:bg-slate-100 text-[#0A0A0A] font-extrabold text-xs rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-75"
          >
            <LogIn className="w-4 h-4 text-[#00B774]" />
            <span>{loading ? 'Connecting…' : (mode === 'login' ? 'Sign In to Portal' : 'Create Vault Account')}</span>
          </button>
        </form>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-white/[0.06] text-center text-xs text-[#6B6B70] space-y-2">
          <div>
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="text-[#6DA4F8] hover:underline font-bold"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#6DA4F8] hover:underline font-bold"
                >
                  Sign In
                </button>
              </>
            )}
          </div>

          {onSwitchToStaff && (
            <div className="text-[11px] text-[#A8A8AD]">
              Staff or Franchisee?{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchToStaff();
                }}
                className="text-[#6DA4F8] hover:underline font-bold"
              >
                Employee / Admin Login
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
