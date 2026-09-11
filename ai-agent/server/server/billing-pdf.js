const PDFDocument=require('pdfkit');
const amount=value=>'INR '+(Number(value)/100).toFixed(2);
function billingPdf(invoice,receipt){
 return new Promise((resolve,reject)=>{
  const doc=new PDFDocument({size:'A4',margin:48,info:{Title:(receipt?'Receipt ':'Invoice ')+(receipt?.number||invoice.number),Author:'VFinFit'}});
  const chunks=[];doc.on('data',chunk=>chunks.push(chunk));doc.on('error',reject);doc.on('end',()=>resolve(Buffer.concat(chunks)));
  doc.fontSize(25).fillColor('#172554').text('VFinFit');
  doc.moveDown(.5).fontSize(16).text((receipt?'Payment receipt ':'Invoice ')+(receipt?.number||invoice.number));
  doc.moveDown().fontSize(10).fillColor('#334155').text('Issued: '+new Date(receipt?.created_at||invoice.created_at).toISOString().slice(0,10));
  doc.text('Client: '+(invoice.customer_snapshot.name||''));doc.text(invoice.customer_snapshot.email||'');
  if(invoice.customer_snapshot.address)doc.text(invoice.customer_snapshot.address);
  doc.moveDown();
  if(receipt){
   doc.text('For invoice: '+invoice.number).moveDown();
   doc.fontSize(15).text('Confirmed payment: '+amount(receipt.amount_minor));
   doc.fontSize(10).moveDown().text('Method: '+receipt.method).text('Reference: '+receipt.reference);
  }else{
   for(const [index,item] of invoice.items.entries()){
    if(doc.y>690)doc.addPage();
    doc.fontSize(11).fillColor('#172554').text((index+1)+'. '+item.description);
    doc.fontSize(10).fillColor('#334155').text(item.quantity+' x '+amount(item.unit_minor)+' = '+amount(item.quantity*item.unit_minor)).moveDown(.7);
   }
   if(doc.y>630)doc.addPage();
   doc.moveDown().text('Subtotal: '+amount(invoice.subtotal_minor)).text('Discount: '+amount(invoice.discount_minor)).text('Tax: '+amount(invoice.tax_minor));
   doc.moveDown(.5).fontSize(16).fillColor('#172554').text('Invoice total: '+amount(invoice.total_minor));
   doc.moveDown().fontSize(9).fillColor('#64748b').text('This issued invoice records the original amount. Sign in to your portal for current payment status.');
  }
  doc.end();
 });
}
module.exports={billingPdf};
