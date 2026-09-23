import React, { useState } from 'react';
async function encodeFile(file) {
  if(!file?.size)return {};
  if(file.size>3*1024*1024)throw new Error('Files must be 3 MB or smaller.');
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('Unable to read file.'));reader.readAsDataURL(file);});
  return {data,mimeType:file.type,fileName:file.name};
}
export default function DocumentActions({detail,role,api,refresh}) {
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const input='border rounded-lg p-2 bg-white';
  async function run(event,fn) {
    event.preventDefault();setBusy(true);setError('');setMessage('');
    const form=event.currentTarget;
    try {await fn(new FormData(form));form.reset();await refresh();setMessage('Saved successfully.');}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  const prefix=`portal/requests/${detail.request.id}`;
  return <section className="bg-white rounded-xl border p-5 space-y-5">
    <h2 className="text-xl font-semibold">Document actions</h2>
    {!!detail.history?.length&&<details className="border rounded-lg p-3"><summary>Previous document submissions ({detail.history.length})</summary>{detail.history.map(version=><article className="border-t mt-3 pt-3" key={version.id}><p>{new Date(version.created_at).toLocaleString()} · {version.document_snapshot.status}</p>{version.field_values.map(value=><p key={value.id}>{value.textValue||<button type="button" className="text-blue-700 underline" onClick={async()=>{try{const file=await api(`${prefix}/files/${value.id}`);window.open(file.url,'_blank','noopener,noreferrer');}catch(e){setError(e.message);}}}>{value.fileName||'Download previous file'}</button>}</p>)}</article>)}</details>}
    {error&&<p role="alert" className="text-red-700">{error}</p>}{message&&<p role="status" className="text-green-800">{message}</p>}
    {role!=='AGENT'&&<form className="flex flex-wrap gap-3" onSubmit={e=>run(e,values=>{const status=values.get('status'),reason=values.get('reason');if(status==='REJECTED'&&!reason?.trim())throw new Error('Provide a reason for rejection.');return api(`${prefix}/documents/${values.get('documentId')}`,'PATCH',{status,reason});})}>
      <select className={input} name="documentId" required><option value="">Document to review</option>{detail.documents.map(d=><option key={d.id} value={d.id}>{d.type?.name}</option>)}</select><select className={input} name="status"><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></select><input className={input} name="reason" maxLength={2000} placeholder="Review reason (required if rejected)"/><button className={input} disabled={busy}>Save review</button>
    </form>}
    {role!=='AGENT'&&detail.request.status==='PROCESSING'&&<form className="flex flex-wrap gap-3" onSubmit={e=>run(e,async values=>api(prefix+'/deliverables','POST',{...await encodeFile(values.get('file')),label:values.get('label')}))}><label>Final document <input className={input} type="file" name="file" required accept="application/pdf,image/jpeg,image/png"/></label><input className={input} name="label" placeholder="Document label" required maxLength={200}/><button className={input} disabled={busy}>Upload to delivery vault</button></form>}
    {!['COMPLETED','REJECTED','CANCELLED'].includes(detail.request.status)&&detail.requirements.map(requirement=><form key={requirement.documentTypeId} className="border rounded-xl p-4 space-y-3" onSubmit={e=>run(e,async values=>{
      const fields=await Promise.all((requirement.type?.fields||[]).map(async field=>['FILE','PHOTO'].includes(field.fieldType)?{fieldId:field.id,...await encodeFile(values.get(field.id))}:{fieldId:field.id,textValue:values.get(field.id)||''}));
      return api(prefix+'/documents','POST',{documentTypeId:requirement.documentTypeId,values:fields});
    })}><h3 className="font-semibold">Submit {requirement.type?.name}</h3>{requirement.type?.fields?.map(field=><label key={field.id} className="block">{field.label}<input className={input+' block w-full'} name={field.id} required={field.required} type={['FILE','PHOTO'].includes(field.fieldType)?'file':'text'} accept={['FILE','PHOTO'].includes(field.fieldType)?'application/pdf,image/jpeg,image/png':undefined}/></label>)}<button className={input} disabled={busy}>Submit document</button></form>)}
  </section>;
}
