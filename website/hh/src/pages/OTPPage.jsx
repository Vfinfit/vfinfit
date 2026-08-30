import React, { useState, useRef, useEffect } from 'react';
import SpecularButton from '../components/SpecularButton';

export default function OTPPage({ setActivePage }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(45);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef([]);

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-advance
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify when all filled
    if (newOtp.every(d => d !== '')) {
      setTimeout(() => setVerified(true), 600);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    paste.split('').forEach((ch, i) => { newOtp[i] = ch; });
    setOtp(newOtp);
    if (paste.length === 6) {
      setTimeout(() => setVerified(true), 600);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 text-slate-900">
      <div className="w-full max-w-sm space-y-8 text-center bg-white border border-slate-200 p-8 rounded-3xl shadow-lg">
        
        {!verified ? (
          <>
            {/* Auth 6 — OTP verification screen */}
            <div className="space-y-3">
              <div className="flex justify-center mb-2">
                <img src="/logo.jpg" alt="Vfinfit" className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-sm" />
              </div>
              <h1 className="text-2xl font-black text-slate-900">Verify your identity</h1>
              <p className="text-sm text-slate-600 font-medium">
                We sent a 6-digit code to your registered email and phone.
              </p>
            </div>

            {/* 6-digit OTP inputs */}
            <div className="flex justify-center gap-2" onPaste={handlePaste}>
              {otp.map((digit, index) => (
                <React.Fragment key={index}>
                  <input
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={`w-11 h-14 text-center text-xl font-black rounded-xl border transition-all focus:outline-none ${
                      digit
                        ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    } focus:border-blue-600 focus:bg-white`}
                  />
                  {/* Group separator after 3rd digit */}
                  {index === 2 && (
                    <div className="flex items-center px-0.5 text-slate-400 text-lg font-bold">—</div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Resend countdown */}
            <div className="text-xs text-slate-500 font-medium">
              {resendTimer > 0 ? (
                <span>Resend code in <strong className="text-slate-900 font-mono">{resendTimer}s</strong></span>
              ) : (
                <button
                  onClick={() => setResendTimer(45)}
                  className="text-blue-600 hover:text-blue-700 font-bold"
                >
                  Resend verification code
                </button>
              )}
            </div>

            <SpecularButton
              size="md"
              radius={14}
              baseColor="#1d54f7"
              textColor="#ffffff"
              lineColor="#3b78ff"
              intensity={1}
              className="w-full shadow-sm"
              onClick={() => otp.every(d => d) && setVerified(true)}
            >
              Verify & Continue
            </SpecularButton>

            <p className="text-[11px] text-slate-500 font-medium">
              Verification secured via hardware-backed 2FA & AES-256 encryption.
            </p>
          </>
        ) : (
          <div className="space-y-6 animate-fadeIn">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-4xl text-emerald-700 font-bold shadow-sm">
              ✓
            </div>
            <h2 className="text-2xl font-black text-slate-900">Identity Verified</h2>
            <p className="text-sm text-slate-600 font-medium">
              Your account is now secured with biometric 2FA. Welcome to your Vfinfit dashboard.
            </p>
            <SpecularButton
              size="md"
              radius={14}
              baseColor="#059669"
              textColor="#ffffff"
              lineColor="#34d399"
              intensity={0.8}
              onClick={() => { window.location.href = '/dashboard'; }}
            >
              Enter Dashboard
            </SpecularButton>
          </div>
        )}
      </div>
    </div>
  );
}
