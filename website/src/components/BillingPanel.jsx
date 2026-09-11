import React, { useEffect, useState } from 'react';
import { authService } from '../services/supabaseAuth';
const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value/100);
export default function BillingPanel({requests,role}) {
  const [requestId,setRequestId]=useState(''),[data,setData]=useState(null),[selected,setSelected]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [items,setItems]=useState([{description:'',quantity:1,unitPrice:''}]);
  const [invoiceId,setInvoiceId]=useState(()=>crypto.randomUUID());
  const input='border rounded-lg p-2 bg-white text-slate-900';
  async function api(method='GET',body,suffix='') {
    const response=await fetch(`/api/portal/requests/${requestId}/billing${suffix}`,{method,headers:await authService.getAuthHeaders(),credentials:'same-origin',cache:'no-store',body:body?JSON.stringify(body):undefined});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to load billing.');return result;
  }
  async function load(){setError('');try{setData(await api());}catch(e){setError(e.message);}}
  useEffect(()=>{setData(null);setSelected(null);setInvoiceId(crypto.randomUUID());if(requestId)load();},[requestId]);
  async function action(fn){setBusy(true);setError('');try{await fn();await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  const invoice=data?.invoices.find(i=>i.id===selected);
  return <section className="bg-white border rounded-xl p-5 space-y-5 text-slate-900">
    <h2 className="text-xl font-semibold">Invoices and receipts</h2>
    <label className="block">Application<select className={input+' block w-full mt-2'} value={requestId} onChange={e=>setRequestId(e.target.value)}><option value="">Select an application</option>{requests.map(r=><option key={r.id} value={r.id}>{r.service?.name} — {r.customer?.name||r.id}</option>)}</select></label>
    {error&&<p role="alert" className="text-red-700">{error}</p>}
    {requestId&&role==='ADMIN'&&<form className="border rounded-xl p-4 space-y-3" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));action(async()=>{const result=await api('POST',{...values,items,id:invoiceId});setSelected(result.id);setInvoiceId(crypto.randomUUID());});}}>
      <h3 className="font-semibold">Issue an invoice</h3><p>Client details are loaded from this application. Issued invoices cannot be edited.</p>
      <label className="block">Coupon code<input className={input+' ml-3'} name="couponCode" placeholder="Optional coupon" maxLength={30}/></label>
      {items.map((item,index)=><div key={index} className="flex flex-wrap gap-2"><input className={input} aria-label="Item description" required maxLength={200} placeholder="Service or item" value={item.description} onChange={e=>setItems(items.map((x,i)=>i===index?{...x,description:e.target.value}:x))}/><input className={input+' w-24'} aria-label="Quantity" type="number" required min={1} max={10000} value={item.quantity} onChange={e=>setItems(items.map((x,i)=>i===index?{...x,quantity:e.target.value}:x))}/><input className={input} aria-label="Unit price" type="number" min={0} step="0.01" required placeholder="Unit price (INR)" value={item.unitPrice} onChange={e=>setItems(items.map((x,i)=>i===index?{...x,unitPrice:e.target.value}:x))}/>{items.length>1&&<button type="button" onClick={()=>setItems(items.filter((_,i)=>i!==index))}>Remove</button>}</div>)}
      <button type="button" className={input} disabled={items.length>=50} onClick={()=>setItems([...items,{description:'',quantity:1,unitPrice:''}])}>Add item</button><label className="block">Discount (INR)<input className={input+' ml-3'} name="discount" type="number" min={0} step="0.01" defaultValue="0"/></label><label className="block">Applicable tax (%)<input className={input+' ml-3'} name="taxPercent" type="number" min={0} max={100} step="0.01" defaultValue="0"/></label><button disabled={busy} className="bg-blue-700 text-white rounded-lg p-3">Issue invoice</button>
    </form>}
    {data&&!data.invoices.length&&<p>No invoices have been issued for this application.</p>}
    {data?.invoices.map(i=><button key={i.id} className={input+' block w-full text-left'} onClick={()=>setSelected(i.id)}>{i.number} · {money(i.total_minor)} · Balance {money(i.balance_minor)}</button>)}
    {invoice&&<>
      <div className="billing-document border rounded-xl p-6 space-y-4"><h2 className="text-2xl font-bold">VFinFit · Invoice {invoice.number}</h2><p>Issued {new Date(invoice.created_at).toLocaleDateString('en-IN')}</p><p>{invoice.customer_snapshot.name}<br/>{invoice.customer_snapshot.email}<br/>{invoice.customer_snapshot.address}</p><table className="w-full text-left"><thead><tr><th>Item</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{invoice.items.map((item,i)=><tr key={i}><td>{item.description}</td><td>{item.quantity}</td><td>{money(item.unit_minor)}</td><td>{money(item.quantity*item.unit_minor)}</td></tr>)}</tbody></table><p>Subtotal {money(invoice.subtotal_minor)} · Discount {money(invoice.discount_minor)} · Tax {money(invoice.tax_minor)}</p><p className="font-bold">Total {money(invoice.total_minor)} · Outstanding {money(invoice.balance_minor)}</p>
        {invoice.payment_qr&&<img src={invoice.payment_qr} alt={`UPI payment QR for ${invoice.number}`} width="180" height="180"/>}{invoice.payment_uri&&<a className="text-blue-700 underline" href={invoice.payment_uri}>Pay exact outstanding amount using UPI</a>}
        <h3 className="font-semibold">Confirmed payment receipts</h3>{data.receipts.filter(r=>r.invoice_id===invoice.id).map(r=><p key={r.id}>{r.number} · {money(r.amount_minor)} · {r.method} · Reference {r.reference} · {new Date(r.created_at).toLocaleDateString('en-IN')}</p>)}
      </div><button className={input} onClick={()=>window.print()}>Print / save PDF</button>{role!=='CUSTOMER'&&<button className={input+' ml-3'} disabled={busy} onClick={()=>action(()=>api('POST',{},`/${invoice.id}/notify`))}>Email invoice</button>}
      {role==='ADMIN'&&invoice.balance_minor>0&&<form className="border rounded-xl p-4 space-y-3" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));action(()=>api('POST',values,`/${invoice.id}/reconcile`));}}><h3 className="font-semibold">Record a verified payment</h3><p>Check the bank transaction or cash collection before recording payment. A receipt is issued immediately.</p><input className={input} name="amount" aria-label="Confirmed amount" type="number" required min="0.01" step="0.01" max={invoice.balance_minor/100}/><select className={input+' mx-2'} name="method"><option>UPI</option><option>BANK_TRANSFER</option><option>CASH</option></select><input className={input} name="reference" placeholder="Unique transaction / cash reference" required minLength={4} maxLength={150}/><button className={input+' block'} disabled={busy}>Confirm payment and issue receipt</button></form>}
    </>}
    <style>{'@media print{body *{visibility:hidden}.billing-document,.billing-document *{visibility:visible}.billing-document{position:absolute;left:0;top:0;width:100%;border:0}}'}</style>
  </section>;
}
