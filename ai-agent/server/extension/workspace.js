const element=id=>document.getElementById(id);
let connection=null;
const status=text=>{element('status').textContent=text;};
async function api(path,body){
 if(!connection)throw new Error('Connect your workspace first.');
 const response=await fetch(connection.origin+'/api/extension'+path,{method:body?'POST':'GET',credentials:'omit',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const data=await response.json();if(!response.ok)throw new Error(data.error||'Request failed.');return data;
}
element('connect').addEventListener('submit',async event=>{
 event.preventDefault();connection={origin:element('origin').value,token:element('token').value.trim()};
 try{
  const data=await api('/data');element('requests').replaceChildren();
  for(const request of data.requests){const option=document.createElement('option');option.value=request.id;option.textContent=`${request.customer?.name||'Client'} — ${request.service?.name||'Application'} — ${request.status}`;element('requests').append(option);}
  element('connected').hidden=false;element('token').value='';status('Connected. Select an application to inspect its documents.');
 }catch(error){connection=null;status(error.message);}
});
element('open-workspace').addEventListener('click',()=>chrome.tabs.create({url:element('origin').value+'/?login=staff'}));
element('disconnect').addEventListener('click',()=>{connection=null;element('connected').hidden=true;element('documents').replaceChildren();status('Disconnected.');});
element('load').addEventListener('click',async()=>{
 try{
  const id=element('requests').value;if(!id)throw new Error('No assigned application.');
  const data=await api(`/requests/${id}/documents`);element('documents').replaceChildren();
  for(const document of data.documents){const heading=document.createElement('h3');heading.textContent=`${document.type?.name||'Document'} — ${document.status}`;element('documents').append(heading);for(const value of document.values||[]){const row=document.createElement(value.textValue?'p':'button');row.textContent=value.textValue||value.fileName||'Download submitted file';if(!value.textValue)row.addEventListener('click',async()=>{try{const file=await api(`/requests/${id}/files/${value.id}`);chrome.tabs.create({url:file.url});}catch(error){status(error.message);}});element('documents').append(row);}}
  for(const document of data.deliverables){const row=document.createElement('button');row.textContent=document.label||document.fileName;row.addEventListener('click',async()=>{try{const file=await api(`/requests/${id}/files/${document.id}`);chrome.tabs.create({url:file.url});}catch(error){status(error.message);}});element('documents').append(row);}
  status('Documents loaded.');
 }catch(error){status(error.message);}
});
element('deliver').addEventListener('submit',async event=>{
 event.preventDefault();const button=event.currentTarget.querySelector('button');button.disabled=true;
 try{const file=element('file').files[0];if(!file||file.size>3*1024*1024)throw new Error('Select a file up to 3 MB.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});await api(`/requests/${element('requests').value}/deliverables`,{data,fileName:file.name,mimeType:file.type,label:element('label').value});event.target.reset();status('Final document delivered to the client vault.');}catch(error){status(error.message);}finally{button.disabled=false;}
});
