const test=require('node:test'),assert=require('node:assert/strict');
const {invoiceTotals,minor}=require('../ai-agent/server/server/billing');
test('billing uses integer minor units and saved discount/tax',()=>{
 const invoice=invoiceTotals({items:[{description:'Filing',quantity:3,unitPrice:'100.10'}],discount:'0.30',taxPercent:'18'});
 assert.equal(invoice.subtotal_minor,30030);assert.equal(invoice.tax_minor,5400);assert.equal(invoice.total_minor,35400);
});
test('billing rejects negative values, excess precision and invalid quantities',()=>{
 for(const amount of ['-1','1.001','NaN','Infinity','1e3'])assert.throws(()=>minor(amount));
 assert.throws(()=>invoiceTotals({items:[{description:'Filing',quantity:0.5,unitPrice:'100'}]}));
});
test('billing rejects discounts exceeding subtotal',()=>{
 assert.throws(()=>invoiceTotals({items:[{description:'Filing',quantity:1,unitPrice:'100'}],discount:'101'}));
});
test('billing permits genuine zero tax without recalculating a default rate',()=>{
 assert.equal(invoiceTotals({items:[{description:'Filing',quantity:1,unitPrice:'100'}],taxPercent:'0'}).tax_minor,0);
});
test('billing-pdf renders valid invoice and payment receipt PDF buffers',async ()=>{
 const {billingPdf}=require('../ai-agent/server/server/billing-pdf');
 const invoice={number:'INV-2026-001',created_at:new Date().toISOString(),customer_snapshot:{name:'Test Client',email:'test@finfit.in'},items:[{description:'Tax Filing',quantity:1,unit_minor:10000}],subtotal_minor:10000,discount_minor:0,tax_minor:1800,total_minor:11800};
 const invoiceBuffer=await billingPdf(invoice);
 assert.ok(Buffer.isBuffer(invoiceBuffer)&&invoiceBuffer.length>500);
 assert.equal(invoiceBuffer.subarray(0,5).toString(),'%PDF-');
 const receipt={number:'REC-2026-001',created_at:new Date().toISOString(),amount_minor:11800,method:'UPI',reference:'UPI-TXN-123456'};
 const receiptBuffer=await billingPdf(invoice,receipt);
 assert.ok(Buffer.isBuffer(receiptBuffer)&&receiptBuffer.length>500);
 assert.equal(receiptBuffer.subarray(0,5).toString(),'%PDF-');
});
