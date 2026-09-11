import React, { useEffect, useState } from 'react';

export default function AdminMfa() {
  const [factor, setFactor] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function call(path, body = {}) {
    const response = await fetch('/api/auth/mfa/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to verify your authenticator.');
    return data;
  }
  async function setup() {
    setError(''); setBusy(true);
    try { setFactor(await call('setup')); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  useEffect(() => { setup(); }, []);
  async function verify(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await call('verify', { factorId: factor.factorId, code }); window.location.replace('/admin'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
    <section className="bg-white rounded-2xl p-8 max-w-md w-full space-y-5 text-slate-900">
      <h1 className="text-2xl font-bold">Verify administrator access</h1>
      <p>Use your authenticator app to complete sign-in.</p>
      {factor?.secret && <div className="space-y-3"><p>Add this account to your authenticator app using the setup key:</p><code className="block break-all bg-slate-100 p-3 select-all">{factor.secret}</code><p>Save the account, then enter its current six-digit code below.</p></div>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {factor ? <form onSubmit={verify} className="space-y-4"><label className="block">Authenticator code<input className="block w-full border rounded-lg p-3 mt-2" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e => setCode(e.target.value)} /></label><button disabled={busy} className="bg-blue-700 text-white rounded-lg px-5 py-3 disabled:opacity-50">{busy ? 'Verifying…' : 'Verify and continue'}</button></form> : <button onClick={setup} disabled={busy}>{busy ? 'Loading authenticator…' : 'Retry setup'}</button>}
      <a href="/?login=staff" className="block text-blue-700">Return to sign-in</a>
    </section>
  </main>;
}
