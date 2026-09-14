import React, { useState } from 'react';
import Dialog from './Dialog';
import { authService } from '../services/supabaseAuth';

export default function ClientAccess({ initialMode, onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  function change(next) { setMode(next); setStatus(null); setOtpSent(false); setChangingEmail(false); }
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
      setStatus({ success: true, canResend: true, text: result.verificationSent === false
        ? `Email changed to ${result.email || nextEmail}. Wait one minute, then use Resend verification.`
        : `Verification was sent to ${result.email || nextEmail}.` });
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
      else if (mode === 'reset') result = await authService.updatePassword(values.password);
      else if (mode === 'otp') result = otpSent ? await authService.verifyOTP(email, values.token) : await authService.sendOTP(email);
      else result = await authService.signIn({ ...values, roleHint: 'CUSTOMER' });
      if (!result?.success) throw new Error(result?.error || 'Unable to complete this request. Please retry.');
      if (mode === 'signup') { setStatus({ success: true, canResend: !!result.requiresEmailConfirmation, text: result.requiresEmailConfirmation ? 'Account created. Check your email to verify your address, then sign in.' : 'Account created. You can now sign in to your client portal.' }); setMode('login'); }
      else if (mode === 'forgot') setStatus({ success: true, text: 'If the account is eligible, a password reset link will arrive by email. Check your inbox and spam folder.' });
      else if (mode === 'reset') { setMode('login'); setStatus({ success: true, text: 'Password updated. Sign in with your new password.' }); }
      else if (mode === 'otp' && !otpSent) { setOtpSent(true); setStatus({ success: true, text: 'Check your email for a sign-in code.' }); }
      else location.assign(result.targetWorkspace || '/client');
    } catch (error) { setStatus({ text: error.message || 'Unable to connect. Please retry.' }); }
    finally { setBusy(false); }
  }
  const title = { login: 'Your client portal', signup: 'Create your account', otp: 'Sign in with a code', forgot: 'Reset your password', reset: 'Choose a new password' }[mode];
  const buttonText = { login: 'Sign in to client portal', signup: 'Create account', forgot: 'Send reset link', reset: 'Update password', otp: otpSent ? 'Verify code & sign in' : 'Send sign-in code' }[mode];
  return <Dialog title={title} onClose={onClose}>
    <p>{mode === 'signup' ? 'One account for your service requests, documents and invoices.' : 'Access the services and documents linked to your registered account.'}</p>
    {['login','signup'].includes(mode) && <div className="dialog-tabs"><button aria-pressed={mode === 'login'} onClick={() => change('login')}>Sign in</button><button aria-pressed={mode === 'signup'} onClick={() => change('signup')}>Create account</button></div>}
    {status && <><p role={status.success ? 'status' : 'alert'} className={`form-alert ${status.success ? 'success' : ''}`}>{status.text}</p>{status.canResend && <div className="dialog-foot"><button type="button" className="text-button" disabled={busy} onClick={resendVerification}>Resend verification</button><button type="button" className="text-button" disabled={busy} onClick={() => setChangingEmail(!changingEmail)}>Change email</button></div>}</>}
    {changingEmail ? <form onSubmit={changeRegistrationEmail}><label>New email address<input required name="newEmail" type="email" autoComplete="email" /></label><button disabled={busy} className="button">{busy ? 'Please wait…' : 'Send verification to new email'}</button></form> : <form onSubmit={submit}>
      {mode === 'signup' && <><label>Full name<input required name="name" autoComplete="name" maxLength={120} /></label><label>Mobile number<input name="phone" type="tel" autoComplete="tel" pattern="(?:\+?91[ -]?)?[6-9][0-9]{9}" /></label></>}
      {mode !== 'reset' && <label>Email address<input required name="email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} readOnly={mode === 'otp' && otpSent} /></label>}
      {['login','signup','reset'].includes(mode) && <label>Password<input required name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 8} maxLength={128} />{mode !== 'login' && <span className="password-help">Use at least 8 characters.</span>}</label>}
      {mode === 'otp' && otpSent && <label>Email code<input required name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" /></label>}
      {mode === 'signup' && <p className="form-note">We use your information to create and manage your account. Service scope and charges are agreed separately.</p>}
      <button disabled={busy} className="button">{busy ? 'Please wait…' : buttonText}</button>
    </form>}
    <div className="dialog-foot">{mode === 'login' ? <><button className="text-button" onClick={() => change('forgot')}>Forgot password?</button><button className="text-button" onClick={() => change('otp')}>Sign in with an email code</button></> : <button className="text-button" onClick={() => change('login')}>Back to sign in</button>}</div>
  </Dialog>;
}
