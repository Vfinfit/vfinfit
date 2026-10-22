import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { authService, supabase } from './services/supabaseAuth';
import './index.css';
import './new-site/new-site.css';
import './portal.css';
import Dialog from './new-site/Dialog';
import OperationsWorkspace from './components/OperationsWorkspace';
import BillingPanel from './components/BillingPanel';
import AdminMfa from './components/AdminMfa';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(value || 0));
const date = value => value ? new Date(value).toLocaleDateString('en-IN') : '—';
const label = value => String(value || '').replaceAll('_', ' ');

async function api(path, options = {}) {
  const authHeaders = await authService.getAuthHeaders();
  const response = await fetch('/api/portal' + path, {
    ...options,
    credentials: 'same-origin',
    headers: { ...authHeaders, ...options.headers },
    signal: AbortSignal.timeout(25000),
    cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || 'Unable to load your account. Please retry.');
  return data;
}

// ─── 1. Dedicated Password Reset Screen ──────────────────────────────────────
function PasswordResetView() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    let active = true;
    authService.getSession().then(session => {
      if (!active) return;
      if (session?.access_token) setReady(true);
      else setError('This recovery link is missing, expired, or already used. Request a new password reset email.');
    }).catch(() => { if (active) setError('Unable to verify this recovery link. Request a new password reset email.'); });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await authService.updatePassword(password);
      if (!res.success) throw new Error(res.error || 'Failed to update password.');
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-2xl space-y-6 text-slate-900">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-3 font-extrabold text-xl">
            VF
          </div>
          <h1 className="text-xl font-bold">Reset Your Password</h1>
          <p className="text-xs text-slate-500 mt-1">Enter your new secure password below to regain access.</p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">
            {error}
          </div>
        )}

        {success ? (
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold text-center">
              ✓ Your password has been successfully updated!
            </div>
            <a
              href="/?login=client"
              className="block w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-center rounded-xl text-xs shadow transition-all"
            >
              Sign In to Your Account
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">NEW PASSWORD</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">CONFIRM PASSWORD</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !ready}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow transition-all disabled:opacity-75"
            >
              {busy ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── 2. Dedicated Kiosk Workspace Shell ──────────────────────────────────────
function Portal({ identity }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [view, setView] = useState(new URLSearchParams(location.search).get('view') || 'overview');
  const [form, setForm] = useState(null);
  const [docs, setDocs] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [notice, setNotice] = useState('');
  const [selectedBillingRequest, setSelectedBillingRequest] = useState(new URLSearchParams(location.search).get('requestId') || '');
  const [selectedBillingInvoice, setSelectedBillingInvoice] = useState(new URLSearchParams(location.search).get('invoiceId') || '');
  const sequence = useRef(0);

  async function load() {
    const seq = ++sequence.current;
    setBusy(true);
    setError('');
    try {
      const idRes = await authService.getVerifiedIdentity();
      if (!idRes.success) throw new Error(idRes.error);
      const response = await api('/data');
      if (seq === sequence.current) setData(response);
    } catch (e) {
      if (seq === sequence.current) {
        setData(null);
        setDocs(null);
        setInvoice(null);
        setError(e.message);
      }
    } finally {
      if (seq === sequence.current) setBusy(false);
    }
  }

  useEffect(() => {
    load();
    const { data: subscription } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') {
        ++sequence.current;
        setData(null);
        setDocs(null);
        setInvoice(null);
        setError('You have signed out.');
        setBusy(false);
      }
    });
    const refresh = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => {
      subscription.subscription.unsubscribe();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  async function signOut() {
    await authService.signOut();
    location.replace('/?login=client');
  }

  async function openDocs(request) {
    setError('');
    setBusy(true);
    try {
      const result = await api(`/requests/${request.id}/documents`);
      setDocs({ request, ...result });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function download(requestId, id) {
    try {
      const result = await api(`/requests/${requestId}/files/${id}`);
      const url = new URL(result.url);
      if (url.protocol !== 'https:') throw new Error('Invalid download address.');
      window.open(url.href, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setNotice(e.message);
    }
  }

  const isAdmin = (data?.user?.role || identity?.user?.role) === 'ADMIN';

  return (
    <div className="portal-page">
      <header className="portal-header">
        <a className="brand" href="/">
          <img src="/new-site/logo-icon.png" width="37" height="37" alt="" />
          <span>vFINFIT<small>YOUR CLIENT PORTAL</small></span>
        </a>
        <div>
          <a href="/">Website</a>
          <button className="text-button" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <div className="portal-layout">
        <nav className="portal-nav" aria-label="Portal navigation">
          {['overview', 'requests', 'vault', 'payments', ...(isAdmin ? ['customers'] : []), 'notifications', 'account'].map(item => (
            <button key={item} aria-current={view === item ? 'page' : undefined} onClick={() => setView(item)}>
              {label(item)}
            </button>
          ))}
        </nav>

        <main className="portal-main">
          <div className="portal-title">
            <div>
              <p className="eyebrow">{data ? `${data.user.role} ACCOUNT` : 'SECURE ACCESS'}</p>
              <h1>{label(view)}</h1>
              <p>{data ? `Welcome, ${data.user.name}.` : 'Checking your account with the server.'}</p>
            </div>
            <button className="button button-outline" onClick={load} disabled={busy}>
              {busy ? 'Loading…' : 'Refresh'}
            </button>
          </div>

          {error && (
            <div role="alert" className="form-alert">
              {error} {!data && <a href="/?login=client">Sign in to your account</a>}
            </div>
          )}

          {notice && (
            <div className="portal-notice" role="status">
              {notice}
              <button onClick={() => setNotice('')} aria-label="Dismiss message">×</button>
            </div>
          )}

          {busy && !data && <p role="status">Loading your account…</p>}

          {data && (
            <>
              {view === 'overview' && (
                <>
                  <div className="metric-grid">
                    {[
                      ['Service requests', data.requests.length],
                      ['Invoiced total', money(data.billingSummary?.totalInvoiced ?? data.summary.net)],
                      ['Amount paid', money(data.billingSummary?.totalPaid ?? (data.summary.net - data.summary.pending))],
                      ['Outstanding balance', money(data.billingSummary?.totalOutstanding ?? data.summary.pending)],
                      ...(data.summary.refunds > 0 ? [['Refunds', money(data.summary.refunds)]] : [])
                    ].map(([name, value]) => (
                      <article className="metric" key={name}>
                        <span>{name}</span>
                        <strong>{value}</strong>
                      </article>
                    ))}
                  </div>
                  <p className="portal-caption">Total invoiced and outstanding balance reflect real-time billing records across all your applications.</p>
                  <div className="portal-panel">
                    <div className="panel-heading">
                      <h2>Your service requests</h2>
                      {data.user.role !== 'AGENT' && (
                        <button className="button button-small" onClick={() => setForm('request')}>
                          Request a service
                        </button>
                      )}
                    </div>
                    <RequestTable rows={data.requests.slice(0, 5)} invoices={data.invoices || []} openBilling={(requestId, invoiceId) => { setSelectedBillingRequest(requestId); setSelectedBillingInvoice(invoiceId); setView('payments'); }} openDocs={openDocs} admin={isAdmin} change={request => setForm(request)} refresh={load} />
                  </div>

                  {data.invoices && data.invoices.length > 0 && (
                    <div className="portal-panel">
                      <div className="panel-heading">
                        <h2>Recent Invoices &amp; Receipts</h2>
                        <button className="button button-small" onClick={() => setView('payments')}>
                          View all billing
                        </button>
                      </div>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Invoice #</th>
                              <th>Date</th>
                              <th>Service Application</th>
                              <th>Total Amount</th>
                              <th>Balance</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.invoices.slice(0, 5).map(inv => {
                              const req = data.requests.find(r => r.id === inv.request_id);
                              const isPaid = inv.balance_minor <= 0;
                              return (
                                <tr key={inv.id}>
                                  <td><strong>{inv.number}</strong></td>
                                  <td>{date(inv.created_at)}</td>
                                  <td>{req?.service?.name || req?.id?.slice(0, 8) || 'Application'}</td>
                                  <td>{money(inv.total_minor / 100)}</td>
                                  <td><strong className={isPaid ? 'text-emerald-600' : 'text-amber-600'}>{money(inv.balance_minor / 100)}</strong></td>
                                  <td>
                                    <span className="status-badge">
                                      {isPaid ? 'Paid' : 'Payment Due'}
                                    </span>
                                  </td>
                                  <td>
                                    <button
                                      className="button button-small"
                                      onClick={() => {
                                        setSelectedBillingRequest(inv.request_id);
                                        setSelectedBillingInvoice(inv.id);
                                        setView('payments');
                                      }}
                                    >
                                      {isPaid ? 'View Receipt' : 'Pay Now'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  <p className="portal-caption">Last refreshed {new Date(data.updatedAt).toLocaleString('en-IN')}.</p>
                </>
              )}

              {view === 'requests' && (
                <div className="portal-panel">
                  <div className="panel-heading">
                    <h2>Service requests</h2>
                    {data.user.role !== 'AGENT' && (
                      <button className="button button-small" onClick={() => setForm('request')}>
                        Request a service
                      </button>
                    )}
                  </div>
                  <RequestTable rows={data.requests} invoices={data.invoices || []} openBilling={(requestId, invoiceId) => { setSelectedBillingRequest(requestId); setSelectedBillingInvoice(invoiceId); setView('payments'); }} openDocs={openDocs} admin={isAdmin} change={request => setForm(request)} refresh={load} />
                </div>
              )}

              {view === 'vault' && (
                <div className="portal-panel">
                  <h2>Client Tax &amp; Document Vault</h2>
                  <p>Your secure vault contains finalized tax documents, filings, and certificates delivered by VFinFit.</p>
                  {data.deliverables && data.deliverables.length ? (
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Document Title</th>
                            <th>Service Application</th>
                            <th>Size</th>
                            <th>Delivered On</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.deliverables.map(d => {
                            const req = data.requests.find(r => r.id === d.serviceRequestId);
                            return (
                              <tr key={d.id}>
                                <td><strong>{d.label || d.fileName}</strong></td>
                                <td>{req?.service?.name || d.serviceRequestId?.slice(0, 8) || 'Service'}</td>
                                <td>{d.fileSize ? `${Math.round(d.fileSize / 1024)} KB` : '—'}</td>
                                <td>{date(d.createdAt)}</td>
                                <td>
                                  <button className="button button-small" onClick={() => download(d.serviceRequestId, d.id)}>
                                    Download
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty>
                      <div className="space-y-2 py-4">
                        <p className="font-semibold text-slate-700">Your tax vault is currently empty.</p>
                        <p className="text-xs text-slate-500 max-w-md mx-auto">Once our experts complete your filings or compliance requirements, official company deliverables and certificates will be securely archived and downloadable here.</p>
                      </div>
                    </Empty>
                  )}
                </div>
              )}

              {view === 'payments' && (
                <>
                  <div className="metric-grid">
                    {[
                      ['Total Invoiced', money(data.billingSummary?.totalInvoiced ?? 0)],
                      ['Total Paid', money(data.billingSummary?.totalPaid ?? 0)],
                      ['Outstanding Balance', money(data.billingSummary?.totalOutstanding ?? 0)],
                      ['Invoices Count', (data.invoices || []).length]
                    ].map(([name, value]) => (
                      <article className="metric" key={name}>
                        <span>{name}</span>
                        <strong>{value}</strong>
                      </article>
                    ))}
                  </div>

                  {data.invoices && data.invoices.length > 0 && (
                    <div className="portal-panel">
                      <div className="panel-heading">
                        <h2>All Invoices &amp; Receipts</h2>
                        <span className="portal-caption">Click an invoice to open its payment details, scan UPI QR, or download receipts.</span>
                      </div>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Invoice #</th>
                              <th>Date</th>
                              <th>Service Application</th>
                              <th>Total Amount</th>
                              <th>Paid</th>
                              <th>Outstanding</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.invoices.map(inv => {
                              const req = data.requests.find(r => r.id === inv.request_id);
                              const isPaid = inv.balance_minor <= 0;
                              const isSelected = selectedBillingInvoice === inv.id || (selectedBillingRequest === inv.request_id && !selectedBillingInvoice);
                              return (
                                <tr key={inv.id} className={isSelected ? 'bg-blue-50' : undefined}>
                                  <td><strong>{inv.number}</strong></td>
                                  <td>{date(inv.created_at)}</td>
                                  <td>{req?.service?.name || req?.id?.slice(0, 8) || 'Application'}</td>
                                  <td>{money(inv.total_minor / 100)}</td>
                                  <td>{money((inv.paid_minor || 0) / 100)}</td>
                                  <td><strong className={isPaid ? 'text-emerald-600' : 'text-amber-600'}>{money(inv.balance_minor / 100)}</strong></td>
                                  <td>
                                    <span className="status-badge">
                                      {isPaid ? 'Paid' : 'Payment Due'}
                                    </span>
                                  </td>
                                  <td>
                                    <button
                                      className="button button-small"
                                      onClick={() => {
                                        setSelectedBillingRequest(inv.request_id);
                                        setSelectedBillingInvoice(inv.id);
                                      }}
                                    >
                                      {isPaid ? 'View Receipt' : 'Pay / Manage'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <BillingPanel
                    requests={data.requests}
                    role={data.user.role}
                    initialRequestId={selectedBillingRequest}
                    initialInvoiceId={selectedBillingInvoice}
                  />

                  {data.payments && data.payments.length > 0 && (
                    <div className="portal-panel">
                      <h2>Legacy payments &amp; saved charges</h2>
                      <p>Amounts below come from saved payment records. Select a record to see its fee, discount and tax breakdown.</p>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Reference</th>
                              <th>Service</th>
                              <th>Amount</th>
                              <th>Refunded</th>
                              <th>Status</th>
                              <th>Details</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.payments.map(p => (
                              <tr key={p.id}>
                                <td>{date(p.createdAt)}</td>
                                <td>{p.id.slice(0, 8)}</td>
                                <td>{data.requests.find(r => r.id === p.serviceRequestId)?.service?.name || 'Service request'}</td>
                                <td>{money(p.totalAmount)}</td>
                                <td>{money(p.refundAmount)}</td>
                                <td><span className="status-badge">{label(p.status)}</span></td>
                                <td><button className="text-button" onClick={() => setInvoice(p)}>View</button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}

              {view === 'customers' && isAdmin && (
                <div className="portal-panel">
                  <div className="panel-heading">
                    <h2>Customers</h2>
                    <button className="button button-small" onClick={() => setForm('customer')}>Add customer</button>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead><tr><th>Name</th><th>Email</th><th>Phone</th></tr></thead>
                      <tbody>
                        {data.customers.map(c => (
                          <tr key={c.id}>
                            <td>{c.name || '—'}</td>
                            <td>{c.email || '—'}</td>
                            <td>{c.phone || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="portal-caption">Adding a customer record does not grant sign-in access. The client must register and verify their own email.</p>
                </div>
              )}

              {view === 'notifications' && <PortalNotifications rows={data.notifications||[]} refresh={load} />}

              {view === 'account' && (
                <div className="portal-panel account-panel">
                  <h2>Account information</h2>
                  <dl>
                    {[
                      ['Name', data.user.name],
                      ['Email', data.user.email],
                      ['Role', data.user.role],
                      ['Client reference', data.customer?.id || 'Staff account']
                    ].map(([k, v]) => (
                      <React.Fragment key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                  <p>Account permissions are verified by the server. Contact support to correct your profile or link an existing service record.</p>
                  <a className="button button-outline" href="/?login=client">Manage sign-in</a>
                </div>
              )}
            </>
          )}

          {form && (
            <PortalForm
              form={form}
              data={data}
              close={() => setForm(null)}
              saved={async message => {
                setForm(null);
                setNotice(message);
                await load();
              }}
            />
          )}

          {invoice && (
            <Dialog title="Payment record" onClose={() => setInvoice(null)}>
              <div className="print-record">
                <p>Reference: {invoice.id}</p>
                <dl className="payment-breakdown">
                  {[
                    ['Base fee', invoice.baseAmount],
                    ['Discount', invoice.discountAmount],
                    ['Tax', invoice.taxAmount],
                    ['Total', invoice.totalAmount],
                    ['Refunds', invoice.refundAmount]
                  ].map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt>{k}</dt>
                      <dd>{money(v)}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                {Math.abs(Number(invoice.baseAmount) - Number(invoice.discountAmount) + Number(invoice.taxAmount) - Number(invoice.totalAmount)) > 0.011 && (
                  <p className="form-alert">This saved breakdown does not reconcile. Contact support before relying on it.</p>
                )}
                <p>
                  Status: {label(invoice.status)}<br />
                  Date: {date(invoice.paidAt || invoice.createdAt)}<br />
                  Method: {label(invoice.method)}
                </p>
                <p className="form-note">This is a payment record. Contact the team for your issued tax invoice.</p>
                <button className="button" onClick={() => window.print()}>Print payment record</button>
              </div>
            </Dialog>
          )}

          {docs && (
            <Documents docs={docs} close={() => setDocs(null)} refresh={() => openDocs(docs.request)} download={download} />
          )}
        </main>
      </div>
    </div>
  );
}

function Empty({ children }) {
  return <div className="empty-state">{children}</div>;
}

const workflowSteps = {
  DRAFT: ['Intake', 0], INTAKE: ['Intake', 25], SUBMITTED: ['Intake', 25], PENDING: ['Intake', 25],
  CA_REVIEW: ['Under CA Review', 50], IN_REVIEW: ['Under CA Review', 50],
  CA_APPROVED: ['CA Approved — Payment required', 50], APPROVED: ['CA Approved — Payment required', 50],
  PAYMENT_PENDING: ['CA Approved — Payment required', 50],
  PROCESSING: ['Processing Documents', 75], COMPLETED: ['Completed & Delivered', 100],
};

function RequestTable({ rows, invoices, openBilling, openDocs, admin, change, refresh }) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Service</th>
            {admin && <th>Customer</th>}
            <th>Submitted</th>
            <th>Status</th>
            <th>Documents</th>
            {admin && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const invoice = invoices.find(item => item.request_id === r.id && item.balance_minor > 0);
            const [statusText, progress] = workflowSteps[r.status] || [label(r.status), 25];
            return (
            <tr key={r.id}>
              <td><strong>{r.service?.name || 'Service request'}</strong><small>{r.id.slice(0, 8)}</small></td>
              {admin && <td>{r.customer?.name || '—'}</td>}
              <td>{date(r.createdAt)}</td>
              <td><span className="status-badge">{statusText}</span>{workflowSteps[r.status] && <><small>Stage {Math.max(1, Math.ceil(progress / 25))}/4 · {progress}%</small><progress value={progress} max="100" style={{ width: 130, height: 5 }} /></>}{['PAYMENT_PENDING','CA_APPROVED','APPROVED'].includes(r.status) && <div role="status" className="mt-2 text-xs text-amber-800">CA approved. Payment required before processing.{invoice && <button className="text-button block mt-1" onClick={() => openBilling(r.id, invoice.id)}>View invoice & pay</button>}</div>}</td>
              <td><button className="text-button" onClick={() => openDocs(r)}>View documents</button></td>
              {admin && <td>{!r.approved_at && ['SUBMITTED','PENDING'].includes(r.status) ? <button className="text-button" onClick={async () => { try { await api('/requests/' + r.id + '/approve', { method: 'POST' }); await refresh(); } catch (error) { window.alert(error.message); } }}>Approve</button> : r.approved_at && ['SUBMITTED','PENDING'].includes(r.status) ? <button className="text-button" onClick={() => openBilling(r.id)}>Issue invoice</button> : r.status === 'PROCESSING' ? <button className="text-button" onClick={() => change(r)}>Mark complete</button> : null}</td>}
            </tr>
          )})}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty>No service requests yet. Choose a service to get started.</Empty>
  );
}

function PortalForm({ form, data, close, saved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(crypto.randomUUID());

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      if (form === 'request') {
        await api('/requests', { method: 'POST', body: JSON.stringify({ ...values, requestId: requestId.current, submit: true }) });
      } else if (form === 'customer') {
        await api('/customers', { method: 'POST', body: JSON.stringify(values) });
      } else {
        await api('/requests/' + form.id, { method: 'PATCH', body: JSON.stringify(values) });
      }
      await saved(form === 'request' ? 'Service request saved.' : form === 'customer' ? 'Customer record saved.' : 'Status updated. Notification queued.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={form === 'request' ? 'Request a service' : form === 'customer' ? 'Add customer' : 'Update request'} onClose={close}>
      {error && <p role="alert" className="form-alert">{error}</p>}
      <form onSubmit={submit}>
        {form === 'request' ? (
          <>
            {data.user.role === 'ADMIN' && (
              <label>Customer
                <select required name="customerId">
                  <option value="">Select a customer</option>
                  {data.customers.map(c => <option value={c.id} key={c.id}>{c.name} — {c.email}</option>)}
                </select>
              </label>
            )}
            <label>Service
              <select required name="serviceId">
                <option value="">Select a service</option>
                {data.services.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label>Anything we should know?
              <input name="notes" maxLength={3000} />
            </label>
            <p className="form-note">We will confirm the requirements and quote before work begins.</p>
          </>
        ) : form === 'customer' ? (
          <>
            <label>Name<input name="name" required minLength={2} maxLength={120} /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Phone<input name="phone" type="tel" /></label>
          </>
        ) : (
          <><label>Status
            <select name="status" defaultValue={form.status}>
              {(form.status === 'PROCESSING' ? ['PROCESSING','COMPLETED'] : [form.status]).map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label><label>Reason<input name="reason" required minLength={3} maxLength={1000}/></label></>
        )}
        <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </Dialog>
  );
}

function Documents({ docs, close, refresh, download }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e, type) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const values = [];
      const form = new FormData(e.currentTarget);
      for (const field of type.fields) {
        const value = form.get(field.id);
        if (value instanceof File) {
          if (!value.size) continue;
          if (value.size > 3 * 1024 * 1024) throw new Error('Each file must be smaller than 3 MB.');
          const data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(value);
          });
          values.push({ fieldId: field.id, fileName: value.name, mimeType: value.type, data });
        } else {
          values.push({ fieldId: field.id, textValue: value || '' });
        }
      }
      await api(`/requests/${docs.request.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({ documentTypeId: type.id, values })
      });
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title="Your documents" onClose={close}>
      <p>{docs.request.service?.name}</p>
      {error && <p role="alert" className="form-alert">{error}</p>}
      {!docs.requirements.length && !docs.deliverables.length && (
        <Empty>The team will confirm which documents are needed.</Empty>
      )}
      {docs.requirements.map(item => {
        const saved = docs.documents.find(d => d.documentTypeId === item.documentTypeId);
        return (
          <details className="document-form" key={item.documentTypeId}>
            <summary>{item.type.name} <span>{saved ? label(saved.status) : 'Not submitted'}</span></summary>
            {saved?.values.map(v => v.fileName ? (
              <button className="text-button" key={v.id} onClick={() => download(docs.request.id, v.id)}>
                {v.fileName} — Download
              </button>
            ) : (
              <p key={v.id}>{item.type.fields.find(f => f.id === v.fieldId)?.label}: {v.textValue}</p>
            ))}
            {saved?.status === 'REJECTED' && (
              <div className="p-3 my-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold">
                ⚠ Reviewer Rejection: {saved.reviewNote || 'Please submit an updated or corrected version.'}
              </div>
            )}
            {saved?.status === 'APPROVED' && (
              <div className="p-2 my-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold">
                ✓ Document approved by reviewer
              </div>
            )}
            {saved?.status !== 'APPROVED' && !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(docs.request.status) && (
              <form onSubmit={e => submit(e, item.type)}>
                {item.type.fields.sort((a, b) => a.order - b.order).map(f => (
                  <label key={f.id}>
                    {f.label}
                    {['FILE', 'PHOTO'].includes(f.fieldType) ? (
                      <input
                        type="file"
                        accept={(f.allowedMimeTypes?.length ? f.allowedMimeTypes : ['application/pdf', 'image/jpeg', 'image/png']).join(',')}
                        name={f.id}
                        required={f.required}
                      />
                    ) : ['SELECT', 'RADIO'].includes(f.fieldType) ? (
                      <select name={f.id} required={f.required}>
                        <option value="">Choose an option</option>
                        {(f.options || []).map(o => <option key={o.value} value={o.value}>{o.label || o.value}</option>)}
                      </select>
                    ) : (
                      <input
                        name={f.id}
                        type={f.fieldType === 'DATE' ? 'date' : f.fieldType === 'EMAIL' ? 'email' : f.fieldType === 'NUMBER' ? 'number' : 'text'}
                        defaultValue={saved?.values.find(v => v.fieldId === f.id)?.textValue || ''}
                        required={f.required}
                        minLength={f.minLength || undefined}
                        maxLength={f.maxLength || 5000}
                      />
                    )}
                  </label>
                ))}
                <button className="button" disabled={busy}>{busy ? 'Uploading…' : 'Submit document'}</button>
              </form>
            )}
          </details>
        );
      })}
      {docs.deliverables.length > 0 && (
        <>
          <h3>Completed files</h3>
          {docs.deliverables.map(d => (
            <button className="text-button" key={d.id} onClick={() => download(docs.request.id, d.id)}>
              {d.label || d.fileName} — Download
            </button>
          ))}
        </>
      )}
      {docs.history && docs.history.length > 0 && (
        <details className="document-form mt-4">
          <summary>Previous document versions ({docs.history.length})</summary>
          {docs.history.map(ver => (
            <div key={ver.id} className="border-t pt-2 mt-2 text-xs">
              <p><strong>{new Date(ver.created_at).toLocaleString('en-IN')}</strong> — Status: {label(ver.document_snapshot?.status || 'SUBMITTED')}</p>
              {ver.field_values?.map(fv => fv.fileName ? (
                <button key={fv.id} className="text-button" onClick={() => download(docs.request.id, fv.id)}>
                  {fv.fileName} (v.{new Date(ver.created_at).toLocaleDateString()})
                </button>
              ) : (
                <p key={fv.id}>{fv.textValue}</p>
              ))}
            </div>
          ))}
        </details>
      )}
    </Dialog>
  );
}

function PortalNotifications({rows,refresh}) {
  const [error,setError]=useState('');
  async function read(id){try{await api(`/notifications/${id}/read`,{method:'PATCH',body:'{}'});await refresh();}catch(e){setError(e.message);}}
  return <div className="portal-panel"><h2>Account notifications</h2><p>Application, invoice, receipt, payment and account updates appear here.</p>{error&&<p className="form-alert">{error}</p>}{!rows.length?<Empty>No notifications yet.</Empty>:<div className="notification-list">{rows.map(item=><article key={item.id} className="document-form"><h3>{item.title}</h3><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString('en-IN')}</small>{!item.read_at&&<button className="text-button" onClick={()=>read(item.id)}>Mark as read</button>}</article>)}</div>}</div>;
}

// ─── 4. Master Application Router & Route Guard ──────────────────────────────
function PortalApp() {
  const [identity, setIdentity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const pathname = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const requestedPortal = pathname.startsWith('/admin') ? 'admin' : pathname.startsWith('/kiosk') ? 'kiosk' : pathname.startsWith('/employee') ? 'employee' : 'client';
  const signInUrl = `/?login=${requestedPortal}`;

  // Check if current flow is password reset/recovery or email verification
  const isResetMode = pathname.includes('reset-password') || search.includes('type=recovery') || hash.includes('type=recovery');
  const isEmailVerified = pathname.includes('email-verified') || hash.includes('type=signup');

  useEffect(() => {
    if (isEmailVerified && !pathname.startsWith('/email-verified')) {
      window.location.replace('/email-verified' + window.location.search + window.location.hash);
      return;
    }

    if (isResetMode || isEmailVerified) {
      setLoading(false);
      return;
    }

    let active = true;

    async function checkIdentity() {
      setLoading(true);
      setError('');
      try {
        const idRes = await authService.getVerifiedIdentity();
        if (!active) return;

        if (!idRes.success || !idRes.user) {
          // Unauthenticated redirect based on requested surface
          window.location.replace(signInUrl);
          return;
        }

        setIdentity(idRes);
        if (idRes.mfaRequired && pathname.startsWith('/admin')) return;

        // Authoritative Route Boundary Check
        const role = idRes.user.role;
        const isImp = !!idRes.impersonating;

        if (role === 'ADMIN') {
          window.location.replace(idRes.targetWorkspace || '/admin');
          return;
        } else if (role === 'AGENT') {
          window.location.replace(idRes.targetWorkspace || '/kiosk');
          return;
        } else if (pathname.startsWith('/employee')) {
          if (role !== 'EMPLOYEE') { window.location.replace(idRes.targetWorkspace || '/client'); return; }
        } else if (pathname.startsWith('/client')) {
          if (role !== 'CUSTOMER' && !isImp) {
            window.location.replace(idRes.targetWorkspace || '/admin');
            return;
          }
        } else if (pathname === '/dashboard' || pathname === '/dashboard.html') {
          // Normalise generic dashboard URL to authoritative workspace
          if (!isImp) {
            if (role === 'CUSTOMER') window.history.replaceState(null, '', '/client');
            else if (role === 'AGENT') window.history.replaceState(null, '', '/kiosk');
            else if (role === 'ADMIN') window.history.replaceState(null, '', '/admin');
            else if (role === 'EMPLOYEE') window.history.replaceState(null, '', '/employee');
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    checkIdentity();

    return () => {
      active = false;
    };
  }, [pathname, isResetMode]);

  if (isResetMode) {
    return <PasswordResetView />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white space-y-4 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-extrabold text-xl shadow-xl shadow-blue-500/20 animate-pulse">
          VF
        </div>
        <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
          Verifying Authoritative Security Clearance…
        </p>
      </div>
    );
  }

  if (error || !identity?.user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-10 h-10 bg-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center mx-auto text-lg font-bold">
            !
          </div>
          <h2 className="text-base font-bold text-white">Access Verification Required</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {error || 'Your security session has expired or requires re-authentication.'}
          </p>
          <a
            href={signInUrl}
            className="inline-block px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow"
          >
            Return to Sign In
          </a>
        </div>
      </div>
    );
  }

  const role = identity.user.role;
  const isImpersonating = !!identity.impersonating;

  if (identity.mfaRequired && role === 'ADMIN' && pathname.startsWith('/admin')) {
    return <AdminMfa />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Admin Impersonation Persistent Banner ── */}
      {isImpersonating && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg sticky top-0 z-[100] text-xs font-bold border-b border-amber-600">
          <div className="flex items-center space-x-2">
            <span className="text-base">👁️</span>
            <span className="tracking-wide uppercase">ADMIN IMPERSONATION ACTIVE:</span>
            <span className="bg-slate-900 text-white px-2 py-0.5 rounded font-mono">
              Viewing as {identity.user.name || identity.user.email} ({identity.user.role})
            </span>
            <span className="text-amber-950 font-medium hidden md:inline">
              — Real Admin: {identity.originalAdmin?.email || 'admin@finfit.in'}
            </span>
          </div>
          <button
            onClick={async () => {
              await authService.exitImpersonation();
              window.location.href = '/admin';
            }}
            className="px-3.5 py-1 bg-slate-950 hover:bg-slate-800 text-white rounded-lg font-bold transition-all shadow cursor-pointer text-xs"
          >
            Exit Impersonation
          </button>
        </div>
      )}

      {/* ── Surface Routing Based on Authoritative Role ── */}
      <div className="flex-1">
        {['ADMIN', 'AGENT', 'EMPLOYEE'].includes(role) ? (
          <OperationsWorkspace identity={identity} />
        ) : (
          <Portal identity={identity} />
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<PortalApp />);
