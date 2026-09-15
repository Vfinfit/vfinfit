import React, { useState, useEffect } from 'react';
import { X, LogIn, Lock, Mail, Shield, User, ArrowLeft, KeyRound } from 'lucide-react';
import { authService } from '../services/supabaseAuth';

export default function StaffLoginModal({ isOpen, onClose, onSwitchToClient }) {
  const [role, setRole] = useState('ADMIN'); // 'ADMIN' or 'AGENT'
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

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

  const isAdmin = role === 'ADMIN';
  const emailPlaceholder = isAdmin ? 'admin@finfit.io' : 'kiosk_delhi@finfit.io';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const emailToUse = (userId && userId.includes('@')) ? userId : userId.trim();

    if (otpMode && !otpSent) {
      const sent = await authService.sendOTP(emailToUse);
      setLoading(false);
      if (!sent.success) { setError(sent.error); return; }
      setOtpSent(true); setPassword(''); setSuccess('If this account is eligible, a sign-in code will arrive by email.'); return;
    }
    const res = otpMode ? await authService.verifyOTP(emailToUse, password) : await authService.signIn({
      email: emailToUse,
      password: password,
      roleHint: role,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || 'Authentication failed. Please check credentials.');
      return;
    }

    // Authoritative role resolution & strict workspace routing
    const userRole = res.user?.role || (res.targetWorkspace === '/admin' ? 'ADMIN' : res.targetWorkspace === '/kiosk' ? 'AGENT' : res.targetWorkspace === '/employee' ? 'EMPLOYEE' : 'CUSTOMER');
    const targetUrl = userRole === 'ADMIN'
      ? '/dashboard.html?role=ADMIN'
      : userRole === 'AGENT'
      ? '/dashboard.html?role=AGENT'
      : (res.targetWorkspace || '/dashboard.html');

    let msg = `✓ Authenticated as ${userRole}. Redirecting to Dashboard…`;
    if (userRole === 'CUSTOMER') {
      msg = '✓ Client credentials recognized. Redirecting to Dashboard…';
    }

    setSuccess(msg);
    setTimeout(() => {
      onClose();
      window.location.href = targetUrl;
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      
      {/* Modal Dialog Card with Dreamy Pastel Wash */}
      <div 
        className="w-full max-w-md dreamy-pastel-bg border border-white/80 rounded-2xl shadow-2xl overflow-hidden text-slate-900 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Head */}
        <div className="px-6 py-4 bg-[#EDF1F6] border-b border-[#D7DCE3] flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#13294B] tracking-tight leading-tight">
              Dashboard Portal Login
            </h3>
            <span className="text-[11px] font-medium text-[#6B7686] block mt-0.5">
              Supabase Authenticated Access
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
              onClick={() => { setRole('ADMIN'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
                isAdmin 
                  ? 'bg-[#13294B] text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin Portal
            </button>
            <button
              type="button"
              onClick={() => { setRole('AGENT'); setError(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center ${
                !isAdmin 
                  ? 'bg-[#13294B] text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kiosk / Employee
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800">
              {typeof success === 'string' ? success : `✓ Authenticated as ${role}. Redirecting to Workspace…`}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                REGISTERED STAFF EMAIL
              </label>
              <input
                type="email"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder={emailPlaceholder}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-mono font-medium"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700">
                  {otpMode ? 'EMAIL CODE' : 'PASSWORD'}
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    setError('');
                    const email = userId?.trim();
                    if (!email || !email.includes('@')) {
                      setError('Please enter your registered staff email above, then click Forgot Password.');
                      return;
                    }
                    const result = await authService.resetPasswordForEmail(email);
                    if (result.success) setSuccess('If this account exists, password recovery instructions will arrive by email.');
                    else setError(result.error);
                  }}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                type={otpMode ? 'text' : 'password'}
                required={!otpMode || otpSent}
                disabled={otpMode && !otpSent}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#13294B] focus:bg-white transition-all font-mono font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#13294B] hover:bg-[#0B1A33] text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-75"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Please wait…' : otpMode && !otpSent ? 'Send sign-in code' : 'Sign in to workspace'}</span>
            </button>
          </form>
          <button className="text-blue-700 text-sm underline" onClick={() => { setOtpMode(!otpMode); setOtpSent(false); setPassword(''); setError(''); setSuccess(false); }}>{otpMode ? 'Use a password' : 'Sign in with an email code'}</button>

          {/* Footer Note */}
          <div className="pt-3 border-t border-slate-200 text-center text-[11.5px] text-[#6B7686] space-y-1">
            <div>For admin, kiosk and employee accounts.</div>
            <div>
              Looking for your customer account?{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onSwitchToClient) onSwitchToClient();
                }}
                className="text-blue-600 font-bold hover:underline"
              >
                Go to Client Portal
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
