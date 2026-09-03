import React, { useState, useRef, useEffect } from 'react';
import SpecularButton from '../components/SpecularButton';

export default function OTPPage({ setActivePage }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '', '', '']);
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
    if (value && index < 7) {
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
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
    const newOtp = [...otp];
    paste.split('').forEach((ch, i) => { newOtp[i] = ch; });
    setOtp(newOtp);
    if (paste.length === 8) {
      setTimeout(() => setVerified(true), 600);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 text-slate-900">
      <div className="w-full max-w-md space-y-8 text-center bg-white border border-slate-200 p-8 rounded-3xl shadow-lg">
        
        {!verified ? (
          <>
            {/* Auth 6 — OTP verification screen */}
            <div className="space-y-3">
              <div className="flex justify-center mb-2">
                <img src="/logo.jpg" alt="Vfinfit" className="w-12 h-12 rounded-full object-cover border border-slate-300 shadow-sm" />
              </div>
              <h1 className="text-2xl font-black text-slate-900">Verify your identity</h1>
              <p className="text-sm text-slate-600 font-medium">
                We sent an 8-digit code to your registered email and phone.
              </p>
            </div>

            {/* 8-digit OTP inputs */}
            <div className="flex justify-center gap-1.5" onPaste={handlePaste}>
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
                    className={`w-9 h-12 text-center text-lg font-black rounded-xl border transition-all focus:outline-none ${
                      digit
                        ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    } focus:border-blue-600 focus:bg-white`}
                  />
                  {/* Group separator after 4th digit */}
                  {index === 3 && (
                    <div className="flex items-center px-0.5 text-slate-400 text-base font-bold">—</div>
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
                  className="text-blue-600 font-bold hover:underline"
                >
                  Resend verification code
                </button>
              )}
            </div>

            {/* Action */}
            <SpecularButton
              label="Verify & Continue →"
              variant="blue"
              fullWidth
              disabled={!otp.every(d => d)}
              onClick={() => otp.every(d => d) && setVerified(true)}
            />
          </>
        ) : (
          <div className="py-8 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl">
              ✓
            </div>
            <h2 className="text-xl font-bold text-slate-900">Identity Verified</h2>
            <p className="text-sm text-slate-600">Your account is fully authenticated.</p>
            <SpecularButton
              label="Go to Vault →"
              variant="blue"
              onClick={() => setActivePage('vault')}
            />
          </div>
        )}

      </div>
    </div>
  );
}
