import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, ArrowRight, Mail, ShieldCheck, RefreshCw } from 'lucide-react';
import { supabase, authService } from '../services/supabaseAuth';

export default function EmailVerified() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'already_verified' | 'expired' | 'invalid' | 'unauthenticated'
  const [errorMessage, setErrorMessage] = useState('');
  const [targetWorkspace, setTargetWorkspace] = useState('/client');
  const [userEmail, setUserEmail] = useState('');

  // Use refs to preserve initial URL fragments across React StrictMode double-invocations
  const initialHashRef = useRef(typeof window !== 'undefined' ? window.location.hash : '');
  const initialSearchRef = useRef(typeof window !== 'undefined' ? window.location.search : '');

  useEffect(() => {
    let active = true;

    async function handleVerification() {
      // 1. Parse Hash & Search Parameters from initial load
      const rawHash = (initialHashRef.current || window.location.hash || '').replace(/^#/, '');
      const rawSearch = initialSearchRef.current || window.location.search || '';
      const hashParams = new URLSearchParams(rawHash);
      const searchParams = new URLSearchParams(rawSearch);

      // Check for explicit error parameters passed by Supabase GoTrue
      const error = hashParams.get('error') || searchParams.get('error');
      const errorCode = hashParams.get('error_code') || searchParams.get('error_code');
      const errorDesc = hashParams.get('error_description') || searchParams.get('error_description');

      if (error || errorCode || errorDesc) {
        // Sanitize URL immediately
        try {
          window.history.replaceState(null, '', '/email-verified');
        } catch (e) {}

        if (errorCode === 'otp_expired' || /expired/i.test(errorDesc || '')) {
          if (active) {
            setStatus('expired');
            setErrorMessage('This verification link is no longer valid or has expired.');
          }
          return;
        }

        if (active) {
          setStatus('invalid');
          setErrorMessage('This verification link could not be verified.');
        }
        return;
      }

      const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
      const code = searchParams.get('code');
      const tokenType = hashParams.get('type') || searchParams.get('type');
      const hasTokensInUrl = !!(accessToken || refreshToken || code || tokenType);

      try {
        let session = null;

        // 2. Exchange PKCE code if present
        if (code && typeof supabase?.auth?.exchangeCodeForSession === 'function') {
          try {
            const { data, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
            if (!exchangeErr && data?.session) {
              session = data.session;
            }
          } catch (e) {
            console.warn('[email-verified] code exchange notice:', e.message);
          }
        }

        // 3. Set Session from Hash Tokens if present
        if (!session && accessToken && refreshToken && typeof supabase?.auth?.setSession === 'function') {
          try {
            const { data, error: setSessionErr } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken
            });
            if (!setSessionErr && data?.session) {
              session = data.session;
            }
          } catch (e) {
            console.warn('[email-verified] token setSession notice:', e.message);
          }
        }

        // 4. Retrieve existing session if no URL tokens provided or already established
        if (!session && typeof supabase?.auth?.getSession === 'function') {
          try {
            const { data } = await supabase.auth.getSession();
            session = data?.session;
          } catch (e) {}
        }

        // 5. CRITICAL URL SANITIZATION: Never leave access_token, refresh_token, or code in the address bar
        if (hasTokensInUrl) {
          try {
            window.history.replaceState(null, '', '/email-verified');
          } catch (e) {}
        }

        // 6. Direct unauthenticated visit check
        if (!session || !session.user) {
          // If URL had explicit signup token, it's a verified event
          if (tokenType === 'signup' || (accessToken && refreshToken)) {
            if (active) {
              setTargetWorkspace('/client');
              setStatus('success');
              triggerAnalytics('email_verification_success_page_view');
            }
            return;
          }

          // Attempt server session check via /api/auth/me before declaring unauthenticated
          const idRes = await authService.getVerifiedIdentity().catch(() => null);
          if (!active) return;

          if (idRes?.success && idRes.user) {
            const workspace = idRes.targetWorkspace || '/client';
            setTargetWorkspace(workspace);
            setUserEmail(idRes.user.email || '');
            setStatus('already_verified');
            triggerAnalytics('email_verification_success_page_view');
            return;
          }

          if (active) {
            setStatus('unauthenticated');
          }
          return;
        }

        // 7. Authoritative Server Identity & Role Verification
        // Do NOT trust untrusted query params like ?role=admin
        const idRes = await authService.getVerifiedIdentity().catch(() => null);

        if (!active) return;

        if (idRes?.success && idRes.user) {
          const authoritativeWorkspace = idRes.targetWorkspace || (
            idRes.role === 'ADMIN' ? '/admin' :
            idRes.role === 'AGENT' ? '/kiosk' :
            idRes.role === 'EMPLOYEE' ? '/employee' : '/client'
          );
          setTargetWorkspace(authoritativeWorkspace);
          setUserEmail(idRes.user.email || session.user.email || '');

          const isFreshVerification = tokenType === 'signup' || hasTokensInUrl;
          setStatus(isFreshVerification ? 'success' : 'already_verified');
          triggerAnalytics('email_verification_success_page_view');
        } else {
          setTargetWorkspace('/client');
          setUserEmail(session.user.email || '');
          setStatus('success');
          triggerAnalytics('email_verification_success_page_view');
        }
      } catch (err) {
        if (!active) return;
        try {
          window.history.replaceState(null, '', '/email-verified');
        } catch (e) {}

        const msg = String(err?.message || '');
        if (/expired/i.test(msg) || /otp_expired/i.test(msg)) {
          setStatus('expired');
          setErrorMessage('This verification link is no longer valid or has expired.');
        } else {
          setStatus('invalid');
          setErrorMessage('This verification link could not be verified.');
        }
      }
    }

    handleVerification();

    return () => {
      active = false;
    };
  }, []);

  function triggerAnalytics(eventName) {
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('finfit_analytics', { detail: { event: eventName } }));
      }
    } catch (e) {}
  }

  function handleContinueToPortal() {
    triggerAnalytics('email_verification_continue_clicked');
    // Authoritatively determined workspace destination
    window.location.assign(targetWorkspace || '/client');
  }

  function handleBackToHome() {
    window.location.assign('/');
  }

  function handleGoToSignIn() {
    window.location.assign('/?login=client');
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC] text-[#101828] flex flex-col justify-between font-sans selection:bg-[#1739B8] selection:text-white">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#1739B8] focus:text-white focus:rounded-lg"
      >
        Skip to main content
      </a>

      {/* Minimal Trusted Brand Header */}
      <header className="w-full border-b border-[rgba(23,57,184,0.08)] bg-white/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          <a
            href="/"
            className="flex items-center gap-3 no-underline group focus:outline-none focus:ring-2 focus:ring-[#1739B8] focus:ring-offset-2 rounded-lg"
            aria-label="vFINFIT Home"
          >
            <img
              src="/new-site/logo-icon.png"
              alt="vFINFIT Logo"
              width="38"
              height="38"
              className="w-8 h-8 sm:w-10 sm:h-10 transition-transform group-hover:scale-105"
            />
            <div className="flex flex-col">
              <span className="font-bold text-[#101828] text-base sm:text-lg tracking-tight leading-none">
                vFINFIT
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#1739B8] tracking-wider uppercase mt-1">
                TAX &amp; BUSINESS SOLUTIONS
              </span>
            </div>
          </a>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-medium text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            <span className="hidden sm:inline">Bank-Grade 256-bit Encryption</span>
            <span className="sm:hidden text-xs">Secure Portal</span>
          </div>
        </div>
      </header>

      {/* Main Centered Verification Area */}
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-8 sm:py-16"
      >
        <div className="w-full max-w-[620px] bg-white rounded-2xl sm:rounded-3xl border border-[rgba(23,57,184,0.12)] shadow-[0_12px_40px_-8px_rgba(23,57,184,0.08)] p-6 sm:p-10 text-center transition-all">
          {/* STATE 1: LOADING / VERIFYING */}
          {status === 'loading' && (
            <div
              role="status"
              aria-live="polite"
              className="py-12 sm:py-16 flex flex-col items-center justify-center space-y-4"
            >
              <div className="w-12 h-12 rounded-full border-3 border-[#1739B8] border-t-transparent animate-spin" />
              <h1 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">
                Verifying your email...
              </h1>
              <p className="text-sm text-slate-500 max-w-sm">
                Please wait a moment while we confirm your vFINFIT account credentials.
              </p>
            </div>
          )}

          {/* STATE 2: SUCCESS — EMAIL VERIFIED */}
          {status === 'success' && (
            <div
              role="region"
              aria-labelledby="success-heading"
              className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300"
            >
              {/* Verification Check Icon with subtle accent glow */}
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-emerald-50 text-[#16A34A] ring-8 ring-emerald-50/60 shadow-inner">
                  <CheckCircle2
                    className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2.25]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Tag / Category */}
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100/70 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Email Verified
                </span>
              </div>

              {/* Headings */}
              <div className="space-y-2">
                <h1
                  id="success-heading"
                  className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101828] tracking-tight leading-tight"
                >
                  You're good to go.
                </h1>
                <p className="text-base sm:text-lg font-semibold text-[#1739B8]">
                  Your email has been successfully verified.
                </p>
              </div>

              {/* Supporting Copy */}
              <div className="bg-slate-50 rounded-xl p-4 sm:p-5 border border-slate-100 text-sm sm:text-base text-slate-600 leading-relaxed text-center space-y-2">
                <p>
                  Your vFINFIT account is ready. Continue to your portal when you're ready.
                </p>
                {userEmail && (
                  <p className="text-xs sm:text-sm font-mono text-slate-500 pt-1 border-t border-slate-200/60">
                    Verified address: <strong className="text-slate-800">{userEmail}</strong>
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  You can now securely access your vFINFIT service requests, invoices, and compliance filing workspace.
                </p>
              </div>

              {/* Explicit User CTA (NON-NEGOTIABLE: Portal must not load until user clicks) */}
              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="button"
                  id="continue-to-portal-btn"
                  onClick={handleContinueToPortal}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white bg-[#1739B8] hover:bg-[#132c94] active:bg-[#0f2375] shadow-lg shadow-[#1739B8]/20 transition-all focus:outline-none focus:ring-4 focus:ring-[#1739B8]/30 cursor-pointer text-base"
                >
                  <span>Continue to Portal</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  id="back-to-website-btn"
                  onClick={handleBackToHome}
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm"
                >
                  Back to vFINFIT
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: ALREADY VERIFIED */}
          {status === 'already_verified' && (
            <div
              role="region"
              aria-labelledby="already-verified-heading"
              className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-blue-50 text-[#1739B8] ring-8 ring-blue-50/60">
                  <ShieldCheck className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2]" aria-hidden="true" />
                </div>
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-100/70 text-[#1739B8] border border-blue-200">
                  Account Verified
                </span>
              </div>

              <div className="space-y-2">
                <h1
                  id="already-verified-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#101828] tracking-tight"
                >
                  Your email is already verified.
                </h1>
                <p className="text-base text-slate-600">
                  Your vFINFIT account is active and verified. You can proceed to your portal.
                </p>
              </div>

              {userEmail && (
                <p className="text-xs sm:text-sm font-mono text-slate-500 bg-slate-50 py-2.5 px-4 rounded-lg border border-slate-100">
                  Account: <strong className="text-slate-800">{userEmail}</strong>
                </p>
              )}

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="button"
                  id="already-verified-portal-btn"
                  onClick={handleContinueToPortal}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white bg-[#1739B8] hover:bg-[#132c94] active:bg-[#0f2375] shadow-lg shadow-[#1739B8]/20 transition-all focus:outline-none focus:ring-4 focus:ring-[#1739B8]/30 cursor-pointer text-base"
                >
                  <span>Continue to Portal</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleBackToHome}
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg font-medium text-slate-600 hover:text-slate-900 transition-colors text-sm"
                >
                  Back to vFINFIT
                </button>
              </div>
            </div>
          )}

          {/* STATE 4: EXPIRED VERIFICATION LINK */}
          {status === 'expired' && (
            <div
              role="alert"
              aria-labelledby="expired-heading"
              className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/60">
                  <AlertCircle className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2]" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-2">
                <h1
                  id="expired-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#101828] tracking-tight"
                >
                  Verification link expired
                </h1>
                <p className="text-base text-amber-700 font-medium">
                  {errorMessage || 'This verification link is no longer valid.'}
                </p>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                For security reasons, email confirmation links expire after a short time. Please sign in or request a new verification email.
              </p>

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="button"
                  id="request-new-verification-btn"
                  onClick={handleGoToSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white bg-[#1739B8] hover:bg-[#132c94] shadow-md transition-all text-base cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#1739B8]/30"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Request a new verification email</span>
                </button>

                <button
                  type="button"
                  onClick={handleBackToHome}
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg font-medium text-slate-600 hover:text-slate-900 transition-colors text-sm"
                >
                  Back to vFINFIT
                </button>
              </div>
            </div>
          )}

          {/* STATE 5: INVALID VERIFICATION LINK */}
          {status === 'invalid' && (
            <div
              role="alert"
              aria-labelledby="invalid-heading"
              className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-rose-50 text-rose-600 ring-8 ring-rose-50/60">
                  <AlertCircle className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2]" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-2">
                <h1
                  id="invalid-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#101828] tracking-tight"
                >
                  Invalid verification link
                </h1>
                <p className="text-base text-rose-700 font-medium">
                  {errorMessage || 'This verification link could not be verified.'}
                </p>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                The verification token is incomplete or invalid. Please check your inbox for the most recent link or log in to resend.
              </p>

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="button"
                  id="invalid-go-login-btn"
                  onClick={handleGoToSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white bg-[#1739B8] hover:bg-[#132c94] shadow-md transition-all text-base cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#1739B8]/30"
                >
                  <span>Go to Client Sign in</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleBackToHome}
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg font-medium text-slate-600 hover:text-slate-900 transition-colors text-sm"
                >
                  Back to vFINFIT
                </button>
              </div>
            </div>
          )}

          {/* STATE 6: DIRECT VISIT UNAUTHENTICATED (No false verification claim) */}
          {status === 'unauthenticated' && (
            <div
              role="region"
              aria-labelledby="direct-heading"
              className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-slate-100 text-[#1739B8] ring-8 ring-slate-100/60">
                  <Mail className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2]" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-2">
                <h1
                  id="direct-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#101828] tracking-tight"
                >
                  Email verification
                </h1>
                <p className="text-base text-slate-700 font-medium">
                  Please complete verification from the link sent to your email.
                </p>
              </div>

              <p className="text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
                If you recently registered for a vFINFIT account, click the link in the confirmation email to activate your client portal access.
              </p>

              <div className="pt-2 flex flex-col gap-3">
                <button
                  type="button"
                  id="direct-sign-in-btn"
                  onClick={handleGoToSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-white bg-[#1739B8] hover:bg-[#132c94] shadow-md transition-all text-base cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#1739B8]/30"
                >
                  <span>Go to Client Sign in</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleBackToHome}
                  className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg font-medium text-slate-600 hover:text-slate-900 transition-colors text-sm"
                >
                  Back to vFINFIT
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Trust & Compliance Footer */}
      <footer className="w-full border-t border-[rgba(23,57,184,0.08)] bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>&copy; {new Date().getFullYear()} vFINFIT Financial Services Pvt. Ltd. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
              Authorised Tax &amp; GST Compliance Partner
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
