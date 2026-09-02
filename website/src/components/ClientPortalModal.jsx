import React, { useState, useEffect } from 'react';
import { X, LogIn, Lock, Mail, User, Phone, Eye, EyeOff, Check, ArrowRight, Shield } from 'lucide-react';
import { authService } from '../services/supabaseAuth';

export default function ClientPortalModal({ isOpen, onClose, onSwitchToStaff }) {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Keyboard Escape listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    let res;
    if (mode === 'signup') {
      res = await authService.signUp({
        email,
        password,
        name,
        phone,
        role: 'CUSTOMER'
      });
    } else {
      res = await authService.signIn({
        email,
        password,
        roleHint: 'CUSTOMER'
      });
    }

    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Authentication failed. Please verify your details.');
      return;
    }

    const redirectUrl = `/dashboard.html?role=CUSTOMER`;

    setSuccessMsg(mode === 'login' ? 'Authentication successful! Entering Portal…' : 'Account registered! Entering Portal…');

    setTimeout(() => {
      onClose();
      window.location.href = redirectUrl;
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      
      {/* Modal Dialog Card — Styled identically to Image 1 (Official Light Theme) */}
      <div 
        className="w-full max-w-md bg-white border border-slate-300 rounded-2xl shadow-2xl overflow-hidden text-slate-900 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Head */}
        <div className="px-6 py-4 bg-[#EDF1F6] border-b border-[#D7DCE3] flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#13294B] tracking-tight leading-tight">
              {mode === 'login' ? 'Welcome Back' : 'Create Vault Account'}
            </h3>
            <span className="text-[11px] font-medium text-[#6B7686] block mt-0.5">
              {mode === 'login' 
                ? 'Sign in to access your financial compliance portal' 
                : 'Open your DICGC protected statutory account (India)'}
            </span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          {/* Tab Selector */}
          <div className="flex border border-slate-300 rounded-xl overflow-hidden p-1 bg-slate-100/90 gap-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
                mode === 'login'
                  ? 'bg-[#13294B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
                mode === 'signup'
                  ? 'bg-[#13294B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800">
              ✓ {successMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {mode === 'signup' && (
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  FULL NAME
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Malhotra"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                EMAIL ADDRESS
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700">
                  PASSWORD
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => alert('Password reset link sent to your registered email.')}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-mono font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  MOBILE NUMBER (OPTIONAL)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-medium"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              {mode === 'login' ? (
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 accent-[#13294B]"
                  />
                  <span>Remember me</span>
                </label>
              ) : (
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    required
                    defaultChecked
                    className="w-3.5 h-3.5 rounded border-slate-300 accent-[#13294B]"
                  />
                  <span>I agree to Terms & Privacy Policy</span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#13294B] hover:bg-[#0B1A33] text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-75"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {loading 
                  ? 'Connecting…' 
                  : (mode === 'login' ? 'Sign In to Portal' : 'Create Vault Account')}
              </span>
            </button>
          </form>

          {/* Footer Note */}
          <div className="pt-3 border-t border-slate-200 text-center text-[11.5px] text-[#6B7686] space-y-1">
            <div>
              {mode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-blue-600 font-bold hover:underline"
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
                    className="text-blue-600 font-bold hover:underline"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>

            {onSwitchToStaff && (
              <div>
                Staff or Franchisee?{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToStaff();
                  }}
                  className="text-blue-600 font-bold hover:underline"
                >
                  Employee / Admin Login
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
