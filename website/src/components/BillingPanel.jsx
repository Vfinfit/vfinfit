import React, { useEffect, useState } from 'react';
import { authService } from '../services/supabaseAuth';
const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value/100);
export default function BillingPanel({requests,role,initialRequestId,initialInvoiceId}) {
  const [requestId,setRequestId]=useState(initialRequestId||(requests.length===1?requests[0].id:'')),[data,setData]=useState(null),[selected,setSelected]=useState(initialInvoiceId||null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [items,setItems]=useState([{description:'',quantity:1,unitPrice:''}]);
  const [invoiceId,setInvoiceId]=useState(()=>crypto.randomUUID());
  const input='border rounded-lg p-2 bg-white text-slate-900';
  async function api(method='GET',body,suffix='') {
    const response=await fetch(`/api/portal/requests/${requestId}/billing${suffix}`,{method,headers:await authService.getAuthHeaders(),credentials:'same-origin',cache:'no-store',body:body?JSON.stringify(body):undefined});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to load billing.');return result;
  }
  async function load(){
    setError('');
    try{
      const res=await api();
      setData(res);
      if(initialInvoiceId&&res?.invoices?.some(i=>i.id===initialInvoiceId)){
        setSelected(initialInvoiceId);
      }else if(res?.invoices?.length===1&&!selected){
        setSelected(res.invoices[0].id);
      }
    }catch(e){setError(e.message);}
  }
  useEffect(()=>{if(initialRequestId)setRequestId(initialRequestId);},[initialRequestId]);
  useEffect(()=>{if(initialInvoiceId)setSelected(initialInvoiceId);},[initialInvoiceId]);
  useEffect(()=>{setData(null);if(!initialInvoiceId)setSelected(null);setInvoiceId(crypto.randomUUID());if(requestId)load();},[requestId]);
  useEffect(()=>{
    const orderId=new URLSearchParams(location.search).get('cashfree_order_id');let pending;
    try{pending=JSON.parse(sessionStorage.getItem('vfinfit_cashfree_pending')||'null');}catch{}
    if(!orderId||!pending||pending.orderId!==orderId||!requests.some(r=>r.id===pending.requestId))return;
    setRequestId(pending.requestId);setSelected(pending.invoiceId);setBusy(true);
    (async()=>{try{const response=await fetch(`/api/portal/requests/${pending.requestId}/billing/${pending.invoiceId}/cashfree/status?order_id=${encodeURIComponent(orderId)}`,{headers:await authService.getAuthHeaders(),credentials:'same-origin',cache:'no-store'});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to verify payment.');if(result.status==='PAID')sessionStorage.removeItem('vfinfit_cashfree_pending');setError(result.status==='PAID'?'Payment verified. Your receipt is ready.':'Payment is not complete. No receipt has been issued.');}catch(e){setError(e.message);}finally{setBusy(false);history.replaceState({},'',location.pathname);}})();
  },[requests]);
  async function action(fn){setBusy(true);setError('');try{await fn();await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function payCashfree(invoice){
    setBusy(true);setError('');
    try{
      const order=await api('POST',{},`/${invoice.id}/cashfree/order`);
      sessionStorage.setItem('vfinfit_cashfree_pending',JSON.stringify({orderId:order.orderId,requestId,invoiceId:invoice.id}));
      if(!window.Cashfree){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://sdk.cashfree.com/js/v3/cashfree.js';script.onload=resolve;script.onerror=()=>reject(new Error('Secure checkout could not be loaded.'));document.head.appendChild(script);});}
      const checkout=window.Cashfree({mode:order.mode});
      const result=await checkout.checkout({paymentSessionId:order.paymentSessionId,redirectTarget:'_self'});
      if(result?.error)throw new Error(result.error.message||'Checkout could not be opened.');
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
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
        {invoice.balance_minor<=0?<div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg font-bold text-sm">✓ Paid in Full · No outstanding balance</div>:(
          <>
            {role==='CUSTOMER'&&data.cashfree_enabled&&<button type="button" disabled={busy} className="block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-60" onClick={()=>payCashfree(invoice)}>{busy?'Opening secure checkout…':`Pay ${money(invoice.balance_minor)} securely`}</button>}
            {invoice.payment_qr&&<div className="space-y-2"><p className="text-sm font-medium text-slate-700">Scan UPI QR to Pay Outstanding Balance:</p><img src={invoice.payment_qr} alt={`UPI payment QR for ${invoice.number}`} width="180" height="180"/></div>}
            {invoice.payment_uri&&<a className="inline-block text-blue-700 font-semibold underline text-sm" href={invoice.payment_uri}>Pay exact outstanding amount ({money(invoice.balance_minor)}) using UPI app</a>}
          </>
        )}
        <h3 className="font-semibold pt-2">Confirmed payment receipts</h3>
        {!data.receipts.filter(r=>r.invoice_id===invoice.id).length&&<p className="text-sm text-slate-500">No payment receipts have been issued yet.</p>}
        {data.receipts.filter(r=>r.invoice_id===invoice.id).map(r=><div key={r.id} className="border-t pt-2 flex flex-wrap justify-between items-center gap-2"><div><span className="font-bold">{r.number}</span> · {money(r.amount_minor)} · {r.method} · Ref: {r.reference} · <small className="text-slate-500">{new Date(r.created_at).toLocaleDateString('en-IN')}</small></div><div className="flex gap-2"><button type="button" className={input+' text-xs'} onClick={()=>action(async()=>{const response=await fetch('/api/portal/requests/'+requestId+'/billing/'+invoice.id+'/receipts/'+r.id+'/pdf',{headers:await authService.getAuthHeaders(),credentials:'same-origin'});if(!response.ok)throw new Error('Unable to download receipt.');const url=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=url;link.download=r.number+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);})}>Download receipt PDF</button>{role!=='CUSTOMER'&&<><button type="button" className={input+' text-xs'} disabled={busy} onClick={()=>action(()=>api('POST',{kind:'receipt'},`/${invoice.id}/notify`))}>Email receipt</button><button type="button" className={input+' text-xs'} disabled={busy} onClick={()=>action(()=>api('POST',{kind:'receipt',channel:'whatsapp'},`/${invoice.id}/notify`))}>WhatsApp receipt</button></>}</div></div>)}
      </div><button className={input} onClick={()=>window.print()}>Print / save PDF</button><button className={input+' ml-3'} onClick={()=>action(async()=>{const response=await fetch('/api/portal/requests/'+requestId+'/billing/'+invoice.id+'/pdf',{headers:await authService.getAuthHeaders(),credentials:'same-origin'});if(!response.ok)throw new Error('Unable to download invoice.');const url=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=url;link.download=invoice.number+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);})}>Download issued PDF</button>{role!=='CUSTOMER'&&<button className={input+' ml-3'} disabled={busy} onClick={()=>action(()=>api('POST',{},`/${invoice.id}/notify`))}>Email invoice</button>}{role!=='CUSTOMER'&&<button className={input+' ml-3'} disabled={busy} onClick={()=>action(()=>api('POST',{channel:'whatsapp'},'/'+invoice.id+'/notify'))}>WhatsApp invoice</button>}
      {role==='ADMIN'&&invoice.balance_minor>0&&<form className="border rounded-xl p-4 space-y-3" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));action(()=>api('POST',values,`/${invoice.id}/reconcile`));}}><h3 className="font-semibold">Record a verified payment</h3><p>Check the bank transaction or cash collection before recording payment. A receipt is issued immediately.</p><input className={input} name="amount" aria-label="Confirmed amount" type="number" required min="0.01" step="0.01" max={invoice.balance_minor/100}/><select className={input+' mx-2'} name="method"><option>UPI</option><option>BANK_TRANSFER</option><option>CASH</option></select><input className={input} name="reference" placeholder="Unique transaction / cash reference" required minLength={4} maxLength={150}/><button className={input+' block'} disabled={busy}>Confirm payment and issue receipt</button></form>}
    </>}
    <style>{'@media print{body *{visibility:hidden}.billing-document,.billing-document *{visibility:visible}.billing-document{position:absolute;left:0;top:0;width:100%;border:0}}'}</style>
  </section>;
}
