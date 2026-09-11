import React, { useEffect, useState } from 'react';
import { authService } from '../services/supabaseAuth';
import DocumentActions from './DocumentActions';
import BillingPanel from './BillingPanel';
import AdminManagement from './AdminManagement';
import AdminAssistant from './AdminAssistant';
const names = { ADMIN: 'Admin panel', AGENT: 'Kiosk workspace', EMPLOYEE: 'Employee workspace' };
const states = ['PENDING','IN_REVIEW','DOCUMENTS_REQUIRED','PROCESSING','COMPLETED','REJECTED','CANCELLED'];
export default function OperationsWorkspace({ identity }) {
  const role = identity.user.role;
  const [data,setData] = useState(null), [users,setUsers] = useState([]), [emails,setEmails] = useState([]);
  const [error,setError] = useState(''), [busy,setBusy] = useState(false), [view,setView] = useState('applications'), [detail,setDetail] = useState(null);
  const [history,setHistory]=useState(null);
  const [extension,setExtension]=useState(null);
  async function api(path,method='GET',body) {
    const headers = await authService.getAuthHeaders();
    const response = await fetch('/api/'+path,{method,headers,credentials:'same-origin',cache:'no-store',body:body?JSON.stringify(body):undefined});
    const result = await response.json();
    if(!response.ok) throw new Error(result.error||'Unable to complete this action.');
    return result;
  }
  async function load() {
    setError('');setBusy(true);
    try {
      setData(await api('portal/data'));
      if(role==='ADMIN') { setUsers((await api('admin/users')).users);setEmails(await api('portal/notifications')); }
    } catch(e) {setError(e.message);} finally {setBusy(false);}
  }
  useEffect(()=>{load();},[]);
  async function action(fn) {
    setBusy(true);setError('');
    try {await fn();await load();} catch(e){setError(e.message);} finally {setBusy(false);}
  }
  async function form(event,path,transform=x=>x) {
    event.preventDefault();const element=event.currentTarget;
    const values=transform(Object.fromEntries(new FormData(element)));
    await action(async()=>{await api(path,'POST',values);element.reset();});
  }
  async function documents(request) {
    setError('');try {setDetail({request,...await api(`portal/requests/${request.id}/documents`)});} catch(e){setError(e.message);}
  }
  async function openHistory(request) {
    setError('');try {setHistory({request,rows:await api(`portal/requests/${request.id}/history`)});} catch(e){setError(e.message);}
  }
  const input='border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900';
  const button='rounded-lg bg-blue-700 px-4 py-2 text-white disabled:opacity-50';
  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <header className="bg-slate-950 text-white px-6 py-5 flex flex-wrap gap-4 justify-between items-center"><div><p className="text-sm text-blue-300">VFinFit</p><h1 className="text-2xl font-bold">{names[role]}</h1></div><div>{identity.user.name}<button className="ml-5 underline" onClick={async()=>{await authService.signOut();location.assign('/?login=staff');}}>Sign out</button></div></header>
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <nav className="flex flex-wrap gap-3">{['applications',...(role!=='EMPLOYEE'?['customers']:[]),'payments',...(role==='ADMIN'?['users','email']:[])].map(tab=><button key={tab} aria-pressed={view===tab} className={view===tab?button:input} onClick={()=>{setView(tab);setDetail(null);setHistory(null);}}>{tab[0].toUpperCase()+tab.slice(1)}</button>)}<button className={input} disabled={busy} onClick={load}>Refresh</button></nav>
      {error&&<p role="alert" className="bg-red-50 border border-red-200 p-4 rounded-xl text-red-800">{error}</p>}{busy&&<p role="status">Loading…</p>}
      {data&&<div className="grid sm:grid-cols-3 gap-4">{[['Applications',data.requests.length],['Customers',data.customers.length],['Payment records',data.payments.length]].map(([name,count])=><div key={name} className="bg-white rounded-xl border p-5"><p>{name}</p><strong className="text-3xl">{count}</strong></div>)}</div>}
      {data&&view==='applications'&&<section className="bg-white p-5 rounded-xl border space-y-5"><h2 className="text-xl font-semibold">{role==='EMPLOYEE'?'Assigned applications':'Applications'}</h2>
        {role!=='EMPLOYEE'&&<form className="flex flex-wrap gap-3" onSubmit={e=>form(e,'portal/requests',values=>({...values,requestId:crypto.randomUUID()}))}><select name="customerId" required className={input}><option value="">Select customer</option>{data.customers.map(c=><option key={c.id} value={c.id}>{c.name} — {c.email}</option>)}</select><select name="serviceId" required className={input}><option value="">Select service</option>{data.services.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><input name="notes" placeholder="Application notes" maxLength={3000} className={input}/><button disabled={busy} className={button}>Create application</button></form>}
        {!data.requests.length&&<p>No applications are assigned yet.</p>}
        {data.requests.map(request=><article key={request.id} className="border rounded-lg p-4 flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold">{request.service?.name}</h3><p>{request.customer?.name} · <span className="font-medium text-blue-700">{request.status.replaceAll('_',' ')}</span></p><small className="text-slate-500 block">ID: {request.id}</small>{request.assignedToUserId&&<small className="text-emerald-700 font-medium block">Assignee: {users.find(u=>u.id===request.assignedToUserId)?.name||request.assignedToUserId}</small>}</div><div className="flex flex-wrap gap-2 items-center"><button className={input} onClick={()=>documents(request)}>Documents</button><button className={input} onClick={()=>openHistory(request)}>History</button>{role!=='AGENT'&&<select aria-label="Application status" className={input} disabled={busy} value={request.status} onChange={e=>action(()=>api(`portal/requests/${request.id}`,'PATCH',{status:e.target.value}))}>{states.map(s=><option key={s}>{s}</option>)}</select>}{role==='ADMIN'&&<select aria-label="Assign employee" value={request.assignedToUserId||''} className={input} disabled={busy} onChange={e=>action(()=>api(`portal/requests/${request.id}/assign`,'POST',{userId:e.target.value}))}><option value="" disabled>Assign employee</option>{users.filter(u=>u.role==='EMPLOYEE'&&u.status==='ACTIVE').map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>}</div></article>)}
      </section>}
      {history&&<section className="bg-white border rounded-xl p-5 space-y-3"><button className="float-right font-bold text-slate-500 hover:text-slate-900" onClick={()=>setHistory(null)}>✕ Close</button><h2 className="text-xl font-semibold">Application Status History</h2><p className="text-xs text-slate-500">{history.request.service?.name} — ID: {history.request.id}</p>{!history.rows.length&&<p className="text-sm text-slate-500">No status transitions recorded yet.</p>}{history.rows.map(h=><div key={h.id} className="border-t pt-2 mt-2 text-xs flex justify-between"><div><span className="font-bold">{h.previous_status||'ORIGIN'} → {h.new_status}</span><span className="block text-slate-500">By actor: {users.find(u=>u.id===h.actor_id)?.name||h.actor_id}</span></div><span className="text-slate-400">{new Date(h.created_at).toLocaleString('en-IN')}</span></div>)}</section>}
      {detail&&<section className="bg-white border rounded-xl p-5 space-y-3"><button className="float-right" onClick={()=>setDetail(null)}>Close</button><h2 className="text-xl font-semibold">Application documents</h2>{!detail.documents.length&&<p>No documents have been submitted.</p>}{detail.documents.map(doc=><article key={doc.id} className="border p-3 rounded-lg"><h3>{doc.type?.name} · {doc.status}</h3>{doc.values?.map(v=><div key={v.id}>{v.textValue||<button className="text-blue-700 underline" onClick={async()=>{try {const file=await api(`portal/requests/${detail.request.id}/files/${v.id}`);window.open(file.url,'_blank','noopener,noreferrer');}catch(e){setError(e.message);}}}>{v.fileName||'Download file'}</button>}</div>)}</article>)}{detail.deliverables.map(d=><p key={d.id}>{d.label||d.fileName}</p>)}</section>}
      {data&&view==='customers'&&<section className="bg-white rounded-xl border p-5 space-y-4"><h2 className="text-xl font-semibold">Register a customer</h2><form className="flex flex-wrap gap-3" onSubmit={e=>form(e,'portal/customers')}><input className={input} name="name" placeholder="Full name" required maxLength={120}/><input className={input} name="email" type="email" placeholder="Email" required/><input className={input} name="phone" type="tel" placeholder="Phone" maxLength={25}/><button className={button} disabled={busy}>Register customer</button></form><p className="text-sm text-slate-600">Creates a customer record. Account access requires verified registration or invitation.</p>{data.customers.map(c=><p key={c.id} className="border-t py-3">{c.name} · {c.email} · {c.phone}</p>)}</section>}
      {data&&view==='payments'&&<section className="bg-white border rounded-xl p-5"><h2 className="text-xl font-semibold mb-4">Payment history</h2>{!data.payments.length&&<p>No payment records.</p>}{data.payments.map(p=><p key={p.id} className="border-t py-3">{p.id} · {new Intl.NumberFormat('en-IN',{style:'currency',currency:p.currency||'INR'}).format(p.totalAmount)} · {p.status}</p>)}</section>}
      {view==='users'&&role==='ADMIN'&&<section className="bg-white border rounded-xl p-5 space-y-4"><h2 className="text-xl font-semibold">Accounts & User Management</h2>{users.map(u=><div className="border rounded-lg p-3 flex flex-wrap justify-between items-center gap-3" key={u.id}><div><span className="font-semibold">{u.name}</span> <span className="text-slate-500">· {u.email}</span><div className="mt-1 flex items-center gap-2"><span className={`px-2 py-0.5 rounded text-xs font-bold ${u.status==='ACTIVE'?'bg-emerald-100 text-emerald-800':u.status==='SUSPENDED'?'bg-amber-100 text-amber-800':'bg-rose-100 text-rose-800'}`}>{u.status||'ACTIVE'}</span><span className="text-xs text-slate-500">({u.role})</span></div></div><div className="flex flex-wrap gap-2 items-center"><select className={input+' text-xs'} aria-label={`Role for ${u.name}`} value={u.role} disabled={busy||u.id===identity.user.id} onChange={e=>action(()=>api('admin/users/'+u.id,'PATCH',{role:e.target.value}))}>{['CUSTOMER','AGENT','EMPLOYEE','ADMIN'].map(r=><option key={r}>{r}</option>)}</select><select className={input+' text-xs'} aria-label={`Status for ${u.name}`} value={u.status||'ACTIVE'} disabled={busy||u.id===identity.user.id} onChange={e=>action(()=>api('admin/users/'+u.id,'PATCH',{status:e.target.value}))}>{['ACTIVE','SUSPENDED','DISABLED'].map(s=><option key={s}>{s}</option>)}</select><button type="button" className={input+' text-xs'} disabled={busy||u.id===identity.user.id} onClick={()=>action(async()=>{const r=await api(`admin/users/${u.id}/reset-password`,'POST');alert(r.message||'Reset email sent.');})}>Reset Password</button><button type="button" className={input+' text-xs'} disabled={busy||u.id===identity.user.id} onClick={()=>action(async()=>{await api(`admin/users/${u.id}/revoke-sessions`,'POST');alert('Sessions revoked.');})}>Revoke Sessions</button></div></div>)}</section>}
      {view==='email'&&role==='ADMIN'&&<section className="bg-white border rounded-xl p-5"><h2 className="text-xl font-semibold">Email activity</h2>{!emails.length&&<p>No email jobs.</p>}{emails.map(job=><p key={job.id} className="border-t py-3">{job.event_type} · {job.status} · {job.attempts} attempts {job.last_error&&`· ${job.last_error}`} {job.status==='failed'&&<button className={input} disabled={busy} onClick={()=>action(()=>api(`portal/notifications/${job.id}/retry`,'POST'))}>Retry delivery</button>}</p>)}</section>}
      {detail&&<DocumentActions key={detail.request.id} detail={detail} role={role} api={api} refresh={()=>documents(detail.request)}/>}
      {view==='users'&&role==='ADMIN'&&<section className="bg-white border rounded-xl p-5 space-y-4"><h2 className="text-xl font-semibold">Invite an account</h2><form className="flex flex-wrap gap-3" onSubmit={e=>form(e,'admin/invitations')}><input className={input} name="name" placeholder="Full name" required maxLength={120}/><input className={input} name="email" type="email" placeholder="Email" required/><select className={input} name="role">{['CUSTOMER','AGENT','EMPLOYEE','ADMIN'].map(r=><option key={r}>{r}</option>)}</select><button className={button} disabled={busy}>Send invitation</button></form></section>}
      {data&&<BillingPanel requests={data.requests} role={role}/>}
      {role==='ADMIN'&&<AdminManagement users={users}/>}
      {role==='ADMIN'&&<AdminAssistant/>}
      <section className="bg-white border rounded-xl p-5 space-y-3"><h2 className="font-semibold">Browser extension</h2><p>Connect the document extension for 15 minutes. It can only use your authorized document workflows.</p><button className={input} onClick={async()=>{try{setExtension(await api('portal/extension-access','POST',{}));}catch(e){setError(e.message);}}}>Create extension connection code</button>{extension&&<><code className="block break-all select-all bg-slate-100 p-3">{extension.token}</code><p>Expires {new Date(extension.expiresAt).toLocaleTimeString()}.</p></>}</section>
    </div>
  </main>;
}
