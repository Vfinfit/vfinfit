const test=require('node:test'),assert=require('node:assert/strict');
const {scanFile,validateSignature}=require('../ai-agent/server/server/file-security');
const {publicAssistant}=require('../ai-agent/server/server/public-assistant');
const {dispatchDeliveries,providerError}=require('../ai-agent/server/server/delivery-worker');
test('file security validates content and records a clean provider result',async()=>{
 const pdf=Buffer.from('%PDF-1.7 test');assert.equal(validateSignature(pdf,'application/pdf'),true);
 const status=await scanFile(pdf,'application/pdf','test.pdf',{env:{MALWARE_SCAN_URL:'https://scanner.test'},fetchImpl:async()=>new Response(JSON.stringify({clean:true}),{status:200})});
 assert.equal(status,'malware_scan_clean');
 await assert.rejects(()=>scanFile(Buffer.from('bad'),'application/pdf','bad.pdf',{env:{}}),/does not match/);
});
test('public assistant falls back to catalog when the AI provider is out of credit',async()=>{
 const store={rows:async query=>query.startsWith('service?')?[{name:'GST registration',description:'Registration and compliance help.'}]:[]};
 const handler=publicAssistant({store,env:{OPENAI_API_KEY:'test'},fetchImpl:async()=>new Response(JSON.stringify({error:{code:'credit_balance_exhausted'}}),{status:429})});
 const res={statusCode:200,set(){},status(code){this.statusCode=code;return this;},json(value){this.body=value;return this;}};
 await handler({body:{message:'I need GST registration'}},res);
 assert.equal(res.statusCode,200);assert.equal(res.body.provider,'service-catalog');assert.match(res.body.reply,/GST registration/);
});
test('WhatsApp receipt opens the approved template and then delivers the PDF',async()=>{
 const jobs=[{id:'job-1',channel:'whatsapp',attempts:1,payload:{kind:'receipt',invoice_id:'invoice-1',receipt_id:'receipt-1',to:'919876543210'}}],patches=[];
 const invoice={id:'invoice-1',number:'INV-1',customer_snapshot:{name:'Test Client',email:'test@example.com'},items:[],subtotal_minor:10000,discount_minor:0,tax_minor:0,total_minor:10000,created_at:'2026-09-14T00:00:00.000Z'};
 const receipt={id:'receipt-1',number:'RCPT-1',amount_minor:10000,method:'UPI',reference:'UTR-1',created_at:'2026-09-14T00:00:00.000Z'};
 const store={
  call:async(path,options)=>path.includes('portal_claim_deliveries')?jobs:(patches.push(JSON.parse(options.body)),[]),
  rows:async path=>path.startsWith('billing_invoices?')?[invoice]:[receipt],
 };
 const requests=[];
 const fetchImpl=async(url,options)=>{
  requests.push({url:String(url),body:typeof options.body==='string'?JSON.parse(options.body):null});
  if(String(url).endsWith('/media'))return new Response(JSON.stringify({id:'media-1'}),{status:200});
  return new Response(JSON.stringify({messages:[{id:'message-'+requests.length}]}),{status:200});
 };
 await dispatchDeliveries({store,fetchImpl,env:{META_WHATSAPP_CLOUD_API_TOKEN:'token',META_WHATSAPP_PHONE_NUMBER_ID:'phone',WHATSAPP_RECEIPT_TEMPLATE_NAME:'vfinfit_payment_receipt'}});
 assert.equal(requests.length,3);
 assert.equal(requests[1].body.type,'template');
 assert.equal(requests[1].body.template.components.some(component=>component.type==='header'),false);
 assert.equal(requests[2].body.type,'document');
 assert.equal(patches.at(-1).status,'accepted');
});
test('provider diagnostics keep useful Meta codes and redact phone numbers',()=>{
 const message=providerError({error:{code:200,error_subcode:2018001,error_data:{details:'Recipient +91 98765 43210 is not allowed'}}},403);
 assert.match(message,/Meta 200\/2018001/);
 assert.doesNotMatch(message,/98765/);
});
