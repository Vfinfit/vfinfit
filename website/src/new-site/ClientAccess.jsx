import React, { useEffect, useState } from 'react';
import Dialog from './Dialog';
import { Eye, EyeOff } from 'lucide-react';
import { authService, supabase } from '../services/supabaseAuth';

const roleOptions = [
  ['client', 'Client', 'CUSTOMER'],
  ['employee', 'Employee', 'EMPLOYEE'],
  ['kiosk', 'Kiosk', 'AGENT'],
  ['admin', 'Admin', 'ADMIN'],
];

export default function ClientAccess({ initialMode, initialRole = 'client', oauthReturn = false, onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [portalRole, setPortalRole] = useState(initialRole);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  const [mfaFactor, setMfaFactor] = useState(null);
  const [mfaCode, setMfaCode] = useState('');

  // Password reset specific state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState(initialMode === 'reset' ? 'verifying' : 'idle');

  // Recovery Session Verification & Auth State Listeners
  useEffect(() => {
    if (mode !== 'reset') return;
    let active = true;

    async function checkRecoverySession() {
      setRecoveryStatus('verifying');

      // 1. Inspect URL parameters and hash fragments
      const hash = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(hash);
      const searchParams = new URLSearchParams(window.location.search);

      const errorDesc = hashParams.get('error_description') || searchParams.get('error_description') ||
                        hashParams.get('error') || searchParams.get('error');
      const errorCode = hashParams.get('error_code') || searchParams.get('error_code');

      if (errorDesc || errorCode === 'otp_expired' || errorDesc?.toLowerCase().includes('expired') || errorDesc?.toLowerCase().includes('invalid')) {
        if (active) {
          setRecoveryStatus('invalid');
          setStatus({ text: 'Your password reset link is invalid or has expired. Please request a new link.' });
        }
        return;
      }

      const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
      const code = searchParams.get('code');

      try {
        let currentSession = null;

        // Exchange PKCE authorization code if present
        if (code && typeof supabase?.auth?.exchangeCodeForSession === 'function') {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          currentSession = data?.session;
        }

        // Establish session from recovery hash parameters
        if (!currentSession && accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (error) throw error;
          currentSession = data?.session;
        }

        // Inspect existing active Supabase session
        if (!currentSession) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            currentSession = data.session;
          }
        }

        if (!currentSession || !currentSession.user) {
          if (active) {
            setRecoveryStatus('missing');
            setStatus({ text: 'No active password recovery session found. Please request a new reset link.' });
          }
          return;
        }

        // Clean tokens from address bar to prevent history leakage
        try {
          if (window.location.hash || window.location.search.includes('code=')) {
            window.history.replaceState(null, '', '/reset-password');
          }
        } catch (e) {}

        if (active) {
          setRecoveryStatus('valid');
          setStatus(null);
        }
      } catch (err) {
        if (active) {
          console.warn('[recovery verification error]', err.message);
          setRecoveryStatus('invalid');
          setStatus({ text: 'Your password reset link is invalid or has expired. Please request a new link.' });
        }
      }
    }

    checkRecoverySession();

    // Listen for PASSWORD_RECOVERY event from Supabase SDK
    const { data: authListener } = (supabase?.auth?.onAuthStateChange ? supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session?.user)) {
        setRecoveryStatus('valid');
        setStatus(null);
      }
    }) : { data: null });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe?.();
    };
  }, [mode]);

  const oauthProcessedRef = React.useRef(false);

  useEffect(() => {
    if (!oauthReturn || mode === 'reset' || oauthProcessedRef.current) return;
    oauthProcessedRef.current = true;
    setBusy(true);
    (async () => {
      try {
        const result = await authService.validateGoogleSession();
        if (result?.cancelled) {
          window.history.replaceState({}, '', '/?login=client');
          setStatus(null);
          return;
        }
        if (result?.success && result?.role === 'CUSTOMER') {
          window.history.replaceState({}, '', '/');
          window.location.assign(result.targetWorkspace || '/client');
          return;
        }
        window.history.replaceState({}, '', '/?login=client');
        setStatus({
          text: result?.error || 'Google sign-in could not be completed. Use the Google account linked to your client profile.',
          notFound: !!result?.notFound
        });
      } finally {
        setBusy(false);
      }
    })();
  }, [oauthReturn]);

  function change(next) {
    setMode(next);
    setStatus(null);
    setOtpSent(false);
    setChangingEmail(false);
    setPassword('');
    setConfirmPassword('');
    if (next === 'reset') setRecoveryStatus('verifying');
    else setRecoveryStatus('idle');
  }

  async function resendVerification() {
    setBusy(true);
    const result = await authService.resendVerification(email);
    setStatus(result?.success
      ? { success: true, canResend: true, text: 'Verification email sent. Check your inbox and spam folder.' }
      : { canResend: true, text: result?.error || 'Could not resend verification email.' });
    setBusy(false);
  }

  async function changeRegistrationEmail(event) {
    event.preventDefault();
    const nextEmail = String(new FormData(event.currentTarget).get('newEmail') || '').trim().toLowerCase();
    setBusy(true);
    const result = await authService.changeRegistrationEmail(nextEmail);
    if (result?.success) {
      setEmail(result.email || nextEmail);
      setChangingEmail(false);
      setStatus({
        success: true, canResend: true, text: result.verificationSent === false
          ? `Email changed to ${result.email || nextEmail}. Wait one minute, then use Resend verification.`
          : `Verification was sent to ${result.email || nextEmail}.`
      });
    } else setStatus({ canResend: true, text: result?.error || 'Could not change the registration email.' });
    setBusy(false);
  }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setStatus(null);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      let result;
      if (mode === 'signup') result = await authService.signUp(values);
      else if (mode === 'forgot') result = await authService.resetPasswordForEmail(email);
      else if (mode === 'reset') {
        const pw = String(values.password || password || '').trim();
        const confirmPw = String(values.confirmPassword || confirmPassword || '').trim();

        if (!pw) throw new Error('Please enter a new password.');
        if (pw.length < 8) throw new Error('Password must be at least 8 characters long.');
        if (pw.length > 128) throw new Error('Password cannot exceed 128 characters.');
        if (pw !== confirmPw) throw new Error('Passwords do not match. Please re-enter.');

        result = await authService.updatePassword(pw);
        if (!result?.success) throw new Error(result?.error || 'Unable to update password. Please retry.');

        try { sessionStorage.removeItem('finfit_recovery_tokens'); } catch (e) {}
        setRecoveryStatus('completed');
        setStatus({ success: true, text: 'Password updated successfully! You can now sign in with your new password.' });
        setPassword('');
        setConfirmPassword('');
        setBusy(false);
        return;
      }
      else if (mode === 'otp') result = otpSent ? await authService.verifyOTP(email, values.token) : await authService.sendOTP(email);
      else result = await authService.signIn({ ...values, roleHint: roleOptions.find(([key]) => key === portalRole)?.[2] || 'CUSTOMER' });

      if (!result?.success) throw new Error(result?.error || 'Unable to complete this request. Please retry.');

      if (mode === 'signup') {
        setStatus({ success: true, canResend: !!result.requiresEmailConfirmation, text: result.requiresEmailConfirmation ? 'Account created. Check your email to verify your address, then sign in.' : 'Account created. You can now sign in to your client portal.' });
        setMode('login');
      }
      else if (mode === 'forgot') {
        setStatus({ success: true, text: 'If an account exists for this email, you will receive password reset instructions. Check your inbox and spam folder.' });
      }
      else if (mode === 'otp' && !otpSent) {
        setOtpSent(true);
        setStatus({ success: true, text: 'Check your email for a sign-in code.' });
      }
      else {
        if (result.role === 'ADMIN' && result.mfaRequired) {
          const setup = await authService.setupAdminMfa();
          if (!setup?.success || !setup.factorId) throw new Error(setup?.error || 'Unable to prepare administrator verification.');
          setMfaFactor(setup);
          setMfaCode('');
          setStatus(null);
          return;
        }
        location.assign(result.targetWorkspace || '/client');
      }
    } catch (error) {
      setStatus({ text: error.message || 'Unable to connect. Please retry.' });
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true); setStatus(null);
    const result = await authService.signInWithGoogle();
    if (!result?.success) {
      setStatus({ text: result?.error || 'Google sign-in could not be started.' });
      setBusy(false);
    }
  }

  async function verifyAdminMfa(event) {
    event.preventDefault(); setBusy(true); setStatus(null);
    const result = await authService.verifyAdminMfa(mfaFactor?.factorId, mfaCode);
    const role = result?.role || result?.user?.role;
    if (result?.success && role === 'ADMIN' && !result.mfaRequired) {
      location.assign(result.targetWorkspace || '/admin');
    } else {
      setStatus({ text: result?.error || 'The authenticator code could not be verified.' });
      setBusy(false);
    }
  }

  async function resetAdminMfa() {
    setBusy(true); setStatus(null); setMfaCode('');
    try {
      const setup = await authService.setupAdminMfa({ reset: true });
      if (!setup?.success || !setup.factorId) throw new Error(setup?.error || 'Unable to prepare new authenticator key.');
      setMfaFactor(setup);
      setStatus({ success: true, text: 'New authenticator key generated. Scan the new QR code or enter the key in your app.' });
    } catch (error) {
      setStatus({ text: error.message || 'Unable to reset authenticator.' });
    } finally {
      setBusy(false);
    }
  }

  async function cancelAdminMfa(close = false) {
    await authService.signOut();
    setMfaFactor(null); setMfaCode(''); setStatus(null); setBusy(false);
    if (close) onClose();
  }

  const roleLabel = roleOptions.find(([key]) => key === portalRole)?.[1] || 'Client';
  const title = {
    login: `${roleLabel} portal`,
    signup: 'Create your client account',
    otp: `${roleLabel} code sign-in`,
    forgot: 'Reset your password',
    reset: 'Choose a new password'
  }[mode];

  const buttonText = {
    login: `Sign in to ${roleLabel.toLowerCase()} portal`,
    signup: 'Create account',
    forgot: 'Send reset link',
    reset: 'Update password',
    otp: otpSent ? 'Verify code & sign in' : 'Send sign-in code'
  }[mode];

  if (mfaFactor) return (
    <Dialog title="Secure admin access" onClose={() => cancelAdminMfa(true)}>
      <p>Administrator accounts require a six-digit code from an authenticator app.</p>
      {mfaFactor.qrCode && <div className="mfa-setup"><p>Scan this QR code with Google Authenticator, Microsoft Authenticator, Authy, or another TOTP app.</p><img src={mfaFactor.qrCode} alt="Administrator authenticator setup QR code" /></div>}
      {mfaFactor.secret && <div className="mfa-secret"><span>Manual setup key</span><code>{mfaFactor.secret}</code></div>}
      {status && <p role="alert" className={`form-alert ${status.success ? 'success' : ''}`}>{status.text}</p>}
      <form onSubmit={verifyAdminMfa}>
        <label>Authenticator code<input required name="mfaCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={mfaCode} onChange={event => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /></label>
        <p className="form-note" style={{ margin: '4px 0 12px' }}>Make sure your device time is set to automatic.</p>
        <button disabled={busy || mfaCode.length !== 6} className="button">{busy ? 'Verifying…' : 'Verify and open admin portal'}</button>
      </form>
      <div className="dialog-foot">
        <button type="button" className="text-button" disabled={busy} onClick={() => cancelAdminMfa(false)}>Return to sign in</button>
        <button type="button" className="text-button" disabled={busy} onClick={resetAdminMfa}>Reset setup key / Use new device</button>
      </div>
    </Dialog>
  );

  return (
    <Dialog title={title} onClose={onClose}>
      <p>
        {mode === 'signup'
          ? 'One account for your service requests, documents and invoices.'
          : mode === 'reset'
          ? 'Enter your new password below. Passwords must be at least 8 characters long.'
          : mode === 'forgot'
          ? 'Enter your registered email address to receive secure password reset instructions.'
          : 'Use your registered account. Your verified role determines the workspace that opens.'}
      </p>

      {!['reset', 'signup', 'forgot'].includes(mode) && (
        <div className="portal-role-tabs" role="group" aria-label="Choose portal">
          {roleOptions.map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={portalRole === key}
              onClick={() => { setPortalRole(key); setStatus(null); setOtpSent(false); }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {['login', 'signup'].includes(mode) && portalRole === 'client' && (
        <div className="dialog-tabs">
          <button type="button" aria-pressed={mode === 'login'} onClick={() => change('login')}>Sign in</button>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => change('signup')}>Create account</button>
        </div>
      )}

      {status && (
        <>
          <p role={status.success ? 'status' : 'alert'} className={`form-alert ${status.success ? 'success' : ''}`}>
            {status.text}
          </p>
          {status.canResend && (
            <div className="dialog-foot">
              <button type="button" className="text-button" disabled={busy} onClick={resendVerification}>Resend verification</button>
              <button type="button" className="text-button" disabled={busy} onClick={() => setChangingEmail(!changingEmail)}>Change email</button>
            </div>
          )}
          {status.notFound && (
            <div className="dialog-foot" style={{ marginTop: '8px' }}>
              <button type="button" className="text-button" id="oauth-create-client-btn" onClick={() => change('signup')}>Create client account</button>
              <button type="button" className="text-button" id="oauth-sign-in-email-btn" onClick={() => change('login')}>Sign in with password</button>
            </div>
          )}
        </>
      )}

      {/* ── Mode: Reset Password Special Views (Verifying, Invalid/Expired, Completed) ── */}
      {mode === 'reset' && recoveryStatus === 'verifying' && (
        <div className="recovery-box">
          <p>Verifying your password recovery link…</p>
        </div>
      )}

      {mode === 'reset' && (recoveryStatus === 'invalid' || recoveryStatus === 'missing') && (
        <div className="recovery-box">
          <button type="button" className="button" id="request-new-reset-btn" onClick={() => change('forgot')}>
            Request a new reset link
          </button>
        </div>
      )}

      {mode === 'reset' && recoveryStatus === 'completed' && (
        <div className="recovery-box">
          <button type="button" className="button" id="sign-in-after-reset-btn" onClick={() => change('login')}>
            Sign in to your account
          </button>
        </div>
      )}

      {/* ── Standard / Valid Recovery Form ── */}
      {changingEmail ? (
        <form onSubmit={changeRegistrationEmail}>
          <label>New email address<input required name="newEmail" type="email" autoComplete="email" /></label>
          <button disabled={busy} className="button">{busy ? 'Please wait…' : 'Send verification to new email'}</button>
        </form>
      ) : (
        (mode !== 'reset' || recoveryStatus === 'valid') && (
          <form onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <label>Full name<input required name="name" autoComplete="name" maxLength={120} /></label>
                <label>Mobile number<input name="phone" type="tel" autoComplete="tel" pattern="(?:\+?91[ -]?)?[6-9][0-9]{9}" /></label>
              </>
            )}

            {mode !== 'reset' && (
              <label>
                Email address
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  readOnly={mode === 'otp' && otpSent}
                />
              </label>
            )}

            {['login', 'signup'].includes(mode) && (
              <label>
                Password
                <div className="password-input-wrap">
                  <input
                    required
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'login' ? 1 : 8}
                    maxLength={128}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {mode !== 'login' && <span className="password-help">Use at least 8 characters.</span>}
              </label>
            )}

            {mode === 'reset' && (
              <>
                <label>
                  New password
                  <div className="password-input-wrap">
                    <input
                      required
                      name="password"
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <span className="password-help">Use at least 8 characters.</span>
                </label>

                <label>
                  Confirm new password
                  <div className="password-input-wrap">
                    <input
                      required
                      name="confirmPassword"
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={event => setConfirmPassword(event.target.value)}
                      placeholder="Re-enter your new password"
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span className="password-help" style={{ color: '#b91c1c' }}>Passwords do not match.</span>
                  )}
                  {confirmPassword && password === confirmPassword && (
                    <span className="password-help" style={{ color: '#15803d' }}>Passwords match.</span>
                  )}
                </label>
              </>
            )}

            {mode === 'otp' && otpSent && (
              <label>Email code<input required name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" /></label>
            )}

            {mode === 'signup' && (
              <p className="form-note">We use your information to create and manage your account. Service scope and charges are agreed separately.</p>
            )}

            <button
              disabled={busy || (mode === 'reset' && (password.length < 8 || password !== confirmPassword))}
              className="button"
              id="auth-submit-btn"
            >
              {busy ? (mode === 'reset' ? 'Updating password…' : 'Please wait…') : buttonText}
            </button>
          </form>
        )
      )}

      {mode === 'login' && portalRole === 'client' && (
        <>
          <div className="auth-divider"><span>or</span></div>
          <button
            type="button"
            className="google-auth-button"
            disabled={busy}
            onClick={signInWithGoogle}
            aria-label="Continue with Google"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.41Z" />
              <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.36l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.62A10 10 0 0 0 12 22Z" />
              <path fill="#FBBC05" d="M6.39 13.93A6 6 0 0 1 6.08 12c0-.67.11-1.32.31-1.93V7.45H3.04A10 10 0 0 0 2 12c0 1.61.38 3.14 1.04 4.55l3.35-2.62Z" />
              <path fill="#EA4335" d="M12 5.94c1.47 0 2.79.51 3.83 1.5l2.87-2.88A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.96 5.45l3.35 2.62C7.18 7.7 9.39 5.94 12 5.94Z" />
            </svg>
            <span>{oauthReturn && busy ? 'Completing Google sign-in…' : busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
          </button>
          <p className="google-auth-note">Available only for an existing client account with the same verified email address.</p>
        </>
      )}

      <div className="dialog-foot">
        {mode === 'login' ? (
          <>
            <button type="button" className="text-button" id="forgot-password-link" onClick={() => change('forgot')}>Forgot password?</button>
            <button type="button" className="text-button" onClick={() => change('otp')}>Sign in with an email code</button>
          </>
        ) : mode === 'forgot' ? (
          <button type="button" className="text-button" id="back-to-login-link" onClick={() => change('login')}>Back to sign in</button>
        ) : (
          <button type="button" className="text-button" id="back-to-login-link" onClick={() => change('login')}>Back to sign in</button>
        )}
      </div>
    </Dialog>
  );
}

