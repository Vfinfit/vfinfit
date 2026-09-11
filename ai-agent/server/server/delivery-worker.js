const {createStore}=require('./store');
const sheetSafe=value=>/^[=+\-@\t\r]/.test(String(value))?"'"+value:value;
async function dispatchDeliveries({store=createStore(),env=process.env,fetchImpl=fetch}={}) {
 const jobs=await store.call('/rest/v1/rpc/portal_claim_deliveries',{method:'POST',body:'{}'}),results=[];
 for(const job of jobs){
  let result={};
  try {
   let url,payload=job.payload,headers={'Content-Type':'application/json','Idempotency-Key':job.id};
   if(job.channel==='workflow'){url=env.N8N_CALLBACK_WEBHOOK_URL;if(env.N8N_WEBHOOK_SECRET)headers['X-Webhook-Secret']=env.N8N_WEBHOOK_SECRET;}
   else if(job.channel==='sheet'){url=env.GOOGLE_SHEET_WEBHOOK_URL;payload=Object.fromEntries(Object.entries(payload).map(([k,v])=>[k,sheetSafe(v)]));}
   else if(job.channel==='whatsapp'){
    if(job.payload.kind==='invoice'){
     if(!env.META_WHATSAPP_CLOUD_API_TOKEN||!env.META_WHATSAPP_PHONE_NUMBER_ID||!env.WHATSAPP_INVOICE_TEMPLATE_NAME)throw new Error('WhatsApp invoice template is not configured.');
     const invoices=await store.rows(`billing_invoices?id=eq.${encodeURIComponent(job.payload.invoice_id)}&select=*`);
     const invoice=invoices[0];if(!invoice)throw new Error('Invoice not found.');
     const receipts=await store.rows(`billing_receipts?invoice_id=eq.${invoice.id}&select=amount_minor`);
     const balance=invoice.total_minor-receipts.reduce((sum,r)=>sum+Number(r.amount_minor),0);
     const pdf=await require('./billing-pdf').billingPdf(invoice);
     const media=new FormData();media.append('messaging_product','whatsapp');media.append('file',new Blob([pdf],{type:'application/pdf'}),invoice.number+'.pdf');
     const mediaResponse=await fetchImpl(`https://graph.facebook.com/${env.META_GRAPH_API_VERSION||'v23.0'}/${env.META_WHATSAPP_PHONE_NUMBER_ID}/media`,{method:'POST',headers:{Authorization:'Bearer '+env.META_WHATSAPP_CLOUD_API_TOKEN},body:media,signal:AbortSignal.timeout(12000)});
     const uploaded=await mediaResponse.json();if(!mediaResponse.ok||!uploaded.id)throw new Error('Invoice PDF upload failed.');
     url=`https://graph.facebook.com/${env.META_GRAPH_API_VERSION||'v23.0'}/${env.META_WHATSAPP_PHONE_NUMBER_ID}/messages`;
     headers.Authorization='Bearer '+env.META_WHATSAPP_CLOUD_API_TOKEN;
     payload={messaging_product:'whatsapp',to:job.payload.to,type:'template',template:{name:env.WHATSAPP_INVOICE_TEMPLATE_NAME,language:{code:env.WHATSAPP_TEMPLATE_LANGUAGE||'en'},components:[{type:'header',parameters:[{type:'document',document:{id:uploaded.id,filename:invoice.number+'.pdf'}}]},{type:'body',parameters:[{type:'text',text:invoice.customer_snapshot.name||'Customer'},{type:'text',text:invoice.items.map(i=>i.description).join(', ').slice(0,500)},{type:'text',text:(balance/100).toFixed(2)}]}]}};
    }else{
    if(!env.META_WHATSAPP_CLOUD_API_TOKEN||!env.META_WHATSAPP_PHONE_NUMBER_ID||!env.CALLBACK_ADVISOR_PHONE||!env.CALLBACK_WHATSAPP_TEMPLATE)throw new Error('WhatsApp callback template is not configured.');
    url=`https://graph.facebook.com/${env.META_GRAPH_API_VERSION||'v23.0'}/${env.META_WHATSAPP_PHONE_NUMBER_ID}/messages`;
    headers.Authorization='Bearer '+env.META_WHATSAPP_CLOUD_API_TOKEN;
    payload={messaging_product:'whatsapp',to:env.CALLBACK_ADVISOR_PHONE.replace(/\D/g,''),type:'template',template:{name:env.CALLBACK_WHATSAPP_TEMPLATE,language:{code:env.WHATSAPP_TEMPLATE_LANGUAGE||'en'},components:[{type:'body',parameters:[{type:'text',text:job.payload.Name},{type:'text',text:job.payload.Phone},{type:'text',text:job.payload.Topic}]}]}};
    }
   }
   if(!url||new URL(url).protocol!=='https:')throw new Error('Delivery destination is not configured.');
   const response=await fetchImpl(url,{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw new Error('Provider returned HTTP '+response.status);
   const body=await response.json().catch(()=>({}));
   if(job.channel==='whatsapp'&&!body.messages?.[0]?.id)throw new Error('Provider did not acknowledge delivery.');
   result={status:'accepted',provider_id:body.messages?.[0]?.id||null,last_error:null};
  } catch(error){result={status:job.attempts>=5?'failed':'pending',last_error:error.message,available_at:new Date(Date.now()+60000*2**job.attempts).toISOString()};}
  await store.call(`/rest/v1/portal_delivery_outbox?id=eq.${job.id}&status=eq.sending&attempts=eq.${job.attempts}`,{method:'PATCH',body:JSON.stringify(result)});
  results.push({id:job.id,status:result.status});
 }
 return results;
}
module.exports={dispatchDeliveries};
