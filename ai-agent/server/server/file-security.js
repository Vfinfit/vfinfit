function validateSignature(buffer,mimeType){
  if(!Buffer.isBuffer(buffer)||!buffer.length)return false;
  if(mimeType==='application/pdf')return buffer.subarray(0,5).toString()==='%PDF-';
  if(mimeType==='image/png')return buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return mimeType==='image/jpeg'&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
}
async function scanFile(buffer,mimeType,fileName,{env=process.env,fetchImpl=fetch}={}){
  if(!validateSignature(buffer,mimeType))throw new Error('The file content does not match its declared type.');
  if(!env.MALWARE_SCAN_URL){
    if(env.REQUIRE_MALWARE_SCAN==='true')throw new Error('The file scanning provider is unavailable.');
    return 'signature_validated';
  }
  const form=new FormData();
  form.append('file',new Blob([buffer],{type:mimeType}),String(fileName||'upload').slice(0,120));
  const headers={};if(env.MALWARE_SCAN_TOKEN)headers.Authorization='Bearer '+env.MALWARE_SCAN_TOKEN;
  const response=await fetchImpl(env.MALWARE_SCAN_URL,{method:'POST',headers,body:form,signal:AbortSignal.timeout(20000)});
  const result=await response.json().catch(()=>null);
  if(!response.ok||result?.clean!==true)throw new Error(result?.message||'The uploaded file did not pass the security scan.');
  return 'malware_scan_clean';
}
module.exports={validateSignature,scanFile};
