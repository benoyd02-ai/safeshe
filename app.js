const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const STORE_KEY='safeshe.desktop.v2';
const blank={contacts:[],alerts:[],journeys:[],incidents:[]};
function readStore(){try{return {...blank,...JSON.parse(localStorage.getItem(STORE_KEY)||'{}')}}catch{return {...blank}}}
function writeStore(){localStorage.setItem(STORE_KEY,JSON.stringify(data))}
let data = readStore();
let activeAlert = null;
let toastTimer;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parseRecipients = value => { try { return Array.isArray(value) ? value : JSON.parse(value || '[]'); } catch { return []; } };
const stamp = value => { const d=new Date(value); return Number.isNaN(d.valueOf()) ? 'Time unavailable' : d.toLocaleString([], {dateStyle:'medium',timeStyle:'short'}); };
const initials = name => String(name||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500)}
async function request(path, options={}){
  const method=options.method||'GET';const body=options.body?JSON.parse(options.body):{};const parts=path.split('/').filter(Boolean);const id=parts[2];
  if(path==='/api/state'&&method==='GET')return data;
  if(path==='/api/contacts'&&method==='POST'){
    const digits=String(body.phone||'').replace(/\D/g,'').length;
    if(!body.name||body.name.length>70||digits<7||digits>18||!body.consent)throw new Error('Enter a name, valid mobile number, and confirm contact consent.');
    const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:body.name.trim(),phone:body.phone.trim(),consent:1,created_at:new Date().toISOString()};data.contacts.push(item);writeStore();return item;
  }
  if(parts[0]==='api'&&parts[1]==='contacts'&&method==='PATCH'){
    const item=data.contacts.find(x=>x.id===id);if(!item)throw new Error('Contact not found.');
    const digits=String(body.phone||'').replace(/\D/g,'').length;if(!body.name||digits<7||digits>18||!body.consent)throw new Error('Enter valid contact details and confirm consent.');
    Object.assign(item,{name:body.name.trim(),phone:body.phone.trim(),consent:1});writeStore();return item;
  }
  if(parts[0]==='api'&&parts[1]==='contacts'&&method==='DELETE'){data.contacts=data.contacts.filter(x=>x.id!==id);writeStore();return {ok:true};}
  if(path==='/api/alerts'&&method==='POST'){
    const people=data.contacts.filter(c=>body.recipient_ids?.includes(c.id)&&c.consent);if(!people.length)throw new Error('Select at least one consenting contact.');
    const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),created_at:new Date().toISOString(),updated_at:new Date().toISOString(),status:'awaiting_user_action',recipients:people,location_shared:!!body.location_shared,message:body.message||''};data.alerts.unshift(item);writeStore();return item;
  }
  if(parts[0]==='api'&&parts[1]==='alerts'&&method==='PATCH'){
    const item=data.alerts.find(x=>x.id===id);if(!item)throw new Error('Alert not found.');item.status=body.status;item.updated_at=new Date().toISOString();writeStore();return item;
  }
  if(path==='/api/journeys'&&method==='POST'){
    const people=data.contacts.filter(c=>body.recipient_ids?.includes(c.id)&&c.consent);if(!body.destination||!people.length)throw new Error('Enter a destination and choose a consenting contact.');
    data.journeys.filter(j=>j.status==='active').forEach(j=>{j.status='ended';j.ended_at=new Date().toISOString()});const started=Date.now();const item={id:crypto.randomUUID?crypto.randomUUID():String(started),destination:body.destination,started_at:new Date(started).toISOString(),due_at:new Date(started+Math.max(5,Math.min(720,Number(body.minutes)||60))*60000).toISOString(),status:'active',recipients:people,location_shared:!!body.location_shared,ended_at:null};data.journeys.unshift(item);writeStore();return item;
  }
  if(parts[0]==='api'&&parts[1]==='journeys'&&method==='PATCH'){
    const item=data.journeys.find(x=>x.id===id);if(!item)throw new Error('Journey not found.');item.status=body.status;item.ended_at=new Date().toISOString();writeStore();return item;
  }
  if(path==='/api/incidents'&&method==='POST'){
    const notes=String(body.notes||'').trim();if(!body.occurred_at||!notes||notes.length>5000)throw new Error('Add a date and a note up to 5,000 characters.');const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),category:body.category||'Other',occurred_at:body.occurred_at,notes,created_at:new Date().toISOString()};data.incidents.unshift(item);writeStore();return item;
  }
  if(parts[0]==='api'&&parts[1]==='incidents'&&method==='DELETE'){data.incidents=data.incidents.filter(x=>x.id!==id);writeStore();return {ok:true};}
  if(path==='/api/data'&&method==='DELETE'){data={...blank};writeStore();return {ok:true};}
  throw new Error('This action is unavailable.');
}
function json(method, body){return {method,body:JSON.stringify(body)}}
function navigate(id){$$('.view').forEach(v=>v.classList.toggle('active',v.id===id));$$('.nav-item').forEach(v=>v.classList.toggle('active',v.dataset.go===id));history.replaceState(null,'',`#${id}`);window.scrollTo({top:0,behavior:'smooth'});render()}
function recipientsHTML(people){if(!people.length)return '<div class="empty">No recipients were recorded.</div>';return people.map(c=>`<span>${esc(c.name)} · ${esc(c.phone)}</span>`).join(', ')}
function statusLabel(status){return ({awaiting_user_action:'Awaiting your action',user_reported_sent:'You marked sent',failed_user_reported:'You reported a failure',cancelled:'Cancelled'})[status]||status}
function alertRows(items, limit){if(!items.length)return '<div class="empty">No alerts yet. Create one to start a trusted-contact workflow.</div>';return items.slice(0,limit||items.length).map(a=>{const people=parseRecipients(a.recipients);const status=a.status;const cls=status==='user_reported_sent'?'reported':status==='failed_user_reported'||status==='cancelled'?'failed':'';return `<article class="alert-row"><div class="alert-icon">!</div><div class="alert-main"><b>Safety alert</b><p>ID ${esc(a.id)} · ${esc(stamp(a.created_at))}<br>Recipients: ${recipientsHTML(people)}<br>${a.location_shared?'Location was included in the draft.':'No location included.'}</p></div><span class="status-pill ${cls}">${esc(statusLabel(status))}</span>${status==='awaiting_user_action'?`<button class="mini-button" data-alert="${esc(a.id)}">Update</button>`:''}</article>`}).join('')}
function contactRows(people, actions=false){if(!people.length)return '<div class="empty">Your circle is empty. Add a person who agreed to receive your messages.</div>';return people.map(c=>`<article class="contact-row"><div class="contact-avatar">${esc(initials(c.name))}</div><div class="contact-info"><b>${esc(c.name)}</b><small>${esc(c.phone)}</small></div>${actions?`<div class="row-actions"><button class="mini-button" data-edit="${esc(c.id)}">Edit</button><button class="mini-button danger-text" data-remove="${esc(c.id)}">Remove</button></div>`:''}</article>`).join('')}
function choices(host, name){if(!data.contacts.length){host.innerHTML='<div class="empty">Add a consenting contact in People first.</div>';return}host.innerHTML=data.contacts.map(c=>`<label class="choice-item"><input type="checkbox" name="${name}" value="${esc(c.id)}"><span>${esc(c.name)} · ${esc(c.phone)}</span></label>`).join('')}
function selected(name){return $$(`input[name="${name}"]:checked`).map(x=>data.contacts.find(c=>c.id===x.value)).filter(Boolean)}
function journeyCard(j){const late=new Date(j.due_at)<new Date();const people=parseRecipients(j.recipients);return `<article class="journey-state ${late?'late':''}"><h3>${late?'Check-in time passed':'Journey in progress'}</h3><p><b>${esc(j.destination)}</b></p><p>Started ${esc(stamp(j.started_at))} · check in by ${esc(stamp(j.due_at))}</p><p>Sharing with ${recipientsHTML(people)}</p><p>${j.location_shared?'Location was included in the SMS draft.':'No live location tracking is active.'}</p><div class="state-actions"><button class="button primary" data-arrived="${esc(j.id)}">I arrived safely</button><button class="button ghost" data-end="${esc(j.id)}">End journey</button></div></article>`}
function render(){
  $('#homeContacts').innerHTML=contactRows(data.contacts.slice(0,3));
  $('#allContacts').innerHTML=contactRows(data.contacts,true);
  choices($('#alertChoices'),'alertContact');choices($('#journeyChoices'),'journeyContact');
  const active=data.journeys.find(j=>j.status==='active');
  $('#homeJourney').innerHTML=active?journeyCard(active):'';
  $('#journeyActive').innerHTML=active?journeyCard(active):'';
  $('#homeAlerts').innerHTML=alertRows(data.alerts,3);
  $('#allAlerts').innerHTML=alertRows(data.alerts);
  const incidents=data.incidents;
  $('#incidentList').innerHTML=incidents.length?incidents.map(n=>`<article class="note-card"><header><span>${esc(n.category)} · ${esc(stamp(n.occurred_at))}</span><button class="mini-button danger-text" data-delete-note="${esc(n.id)}">Delete</button></header><p>${esc(n.notes)}</p></article>`).join(''):'<div class="empty">No private notes saved.</div>';
}
async function refresh(){data=await request('/api/state');render()}
function resetContactForm(){const form=$('#contactForm');form.reset();form.elements.id.value='';$('#contactFormTitle').textContent='Add a trusted contact';$('#saveContact').textContent='Add to my circle';$('#cancelEdit').classList.add('hidden')}
function editContact(id){const c=data.contacts.find(x=>x.id===id);if(!c)return;const f=$('#contactForm');f.elements.id.value=c.id;f.elements.name.value=c.name;f.elements.phone.value=c.phone;f.elements.consent.checked=true;$('#contactFormTitle').textContent='Edit trusted contact';$('#saveContact').textContent='Save changes';$('#cancelEdit').classList.remove('hidden');navigate('people');f.scrollIntoView({behavior:'smooth',block:'center'})}
function smsLink(people, text){const phones=people.map(p=>String(p.phone).replace(/[^\d+]/g,'')).filter(Boolean);if(!phones.length)throw new Error('No valid recipient number is available.');return `sms:${phones.join(',')}?body=${encodeURIComponent(text)}`}
function openSms(people,text){const link=document.createElement('a');link.href=smsLink(people,text);link.rel='noopener';document.body.appendChild(link);link.click();link.remove()}
function getLocation(){return new Promise(resolve=>{if(!navigator.geolocation)return resolve({text:'',shared:false,reason:'Location is unavailable in this browser.'});navigator.geolocation.getCurrentPosition(p=>resolve({text:`\nMy current location: https://maps.google.com/?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`,shared:true}),()=>resolve({text:'',shared:false,reason:'Location was not added because permission was unavailable or declined.'}),{enableHighAccuracy:false,timeout:9000,maximumAge:30000})})}
function openAlertStatus(alert){activeAlert=alert;$('#statusTitle').textContent=`Alert ${alert.id.slice(0,8)}`;$('#statusCopy').textContent=`Created ${stamp(alert.created_at)}. Recipients: ${parseRecipients(alert.recipients).map(p=>p.name).join(', ')}. The SMS draft is not verified as delivered.`;$('#alertStatusDialog').showModal()}

document.addEventListener('click',async e=>{
  const nav=e.target.closest('[data-go]');if(nav){navigate(nav.dataset.go);return}
  if(e.target.closest('#aboutButton')){$('#aboutDialog').showModal();return}
  const edit=e.target.closest('[data-edit]');if(edit){editContact(edit.dataset.edit);return}
  const remove=e.target.closest('[data-remove]');if(remove){const c=data.contacts.find(x=>x.id===remove.dataset.remove);if(c&&confirm(`Remove ${c.name} from your circle? Existing alert history will remain.`)){try{await request(`/api/contacts/${encodeURIComponent(c.id)}`,{method:'DELETE'});await refresh();toast('Contact removed.')}catch(err){toast(err.message)}}return}
  const alert=e.target.closest('[data-alert]');if(alert){const item=data.alerts.find(x=>x.id===alert.dataset.alert);if(item)openAlertStatus(item);return}
  const arrive=e.target.closest('[data-arrived]');if(arrive){if(!confirm('Mark this journey as arrived? SafeShe will not send a message automatically.'))return;try{await request(`/api/journeys/${encodeURIComponent(arrive.dataset.arrived)}`,json('PATCH',{status:'arrived'}));await refresh();toast('Journey marked arrived.')}catch(err){toast(err.message)}return}
  const end=e.target.closest('[data-end]');if(end){if(!confirm('End this journey?'))return;try{await request(`/api/journeys/${encodeURIComponent(end.dataset.end)}`,json('PATCH',{status:'ended'}));await refresh();toast('Journey ended.')}catch(err){toast(err.message)}return}
  const note=e.target.closest('[data-delete-note]');if(note){if(!confirm('Delete this private note from the local database?'))return;try{await request(`/api/incidents/${encodeURIComponent(note.dataset.deleteNote)}`,{method:'DELETE'});await refresh();toast('Note deleted.')}catch(err){toast(err.message)}return}
});

$('#contactForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;const values={name:form.elements.name.value.trim(),phone:form.elements.phone.value.trim(),consent:form.elements.consent.checked};try{if(form.elements.id.value)await request(`/api/contacts/${encodeURIComponent(form.elements.id.value)}`,json('PATCH',values));else await request('/api/contacts',json('POST',values));resetContactForm();await refresh();toast('Contact saved on this device.')}catch(err){toast(err.message)}});
$('#cancelEdit').addEventListener('click',resetContactForm);
$('#newAlert').addEventListener('click',()=>{if(!data.contacts.length){navigate('people');toast('Add a consenting contact first.');return}$$('input[name="alertContact"]').forEach(x=>x.checked=false);$('#alertLocation').checked=false;$('#alertDialog').showModal()});
$('#createAlert').addEventListener('click',async()=>{const people=selected('alertContact');if(!people.length){toast('Select at least one contact.');return}const withLocation=$('#alertLocation').checked;let loc={text:'',shared:false,reason:''};if(withLocation)loc=await getLocation();const message=`SOS from SafeShe. I need you to check in with me as soon as you can.${loc.text}\n\nThis message was prepared in SafeShe. It is sent only if I tap Send.`;try{const saved=await request('/api/alerts',json('POST',{recipient_ids:people.map(x=>x.id),location_shared:loc.shared,message}));$('#alertDialog').close();await refresh();try{openSms(people,message);toast(loc.reason||'Review the recipients and send in your SMS app.')}catch(err){toast(err.message)}openAlertStatus(saved)}catch(err){toast(err.message)}});
$('#journeyForm').elements.minutes.addEventListener('change',e=>$('#customMinutesWrap').classList.toggle('hidden',e.target.value!=='custom'));
$('#journeyForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;const people=selected('journeyContact');if(!people.length){toast('Choose at least one trusted contact.');return}const minutes=f.elements.minutes.value==='custom'?Number(f.elements.customMinutes.value):Number(f.elements.minutes.value);if(!Number.isFinite(minutes)||minutes<5||minutes>720){toast('Choose a check-in time from 5 to 720 minutes.');return}const withLocation=f.elements.shareLocation.checked;let loc={text:'',shared:false,reason:''};if(withLocation)loc=await getLocation();const due=new Date(Date.now()+minutes*60000);const message=`My SafeShe journey: ${f.elements.destination.value.trim()}. I expect to check in by ${due.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.${loc.text}\n\nSafeShe does not track my route. I will check in when I arrive.`;try{await request('/api/journeys',json('POST',{destination:f.elements.destination.value.trim(),minutes,recipient_ids:people.map(x=>x.id),location_shared:loc.shared}));try{openSms(people,message);toast(loc.reason||'Journey saved. Review and send the plan in your SMS app.')}catch(err){toast(`Journey saved, but SMS could not open: ${err.message}`)}f.reset();f.elements.minutes.value='60';$('#customMinutesWrap').classList.add('hidden');await refresh()}catch(err){toast(err.message)}});
$('#markSent').addEventListener('click',async()=>{if(!activeAlert)return;try{await request(`/api/alerts/${encodeURIComponent(activeAlert.id)}`,json('PATCH',{status:'user_reported_sent'}));$('#alertStatusDialog').close();await refresh();toast('Saved as “you marked sent.” Delivery is unverified.')}catch(err){toast(err.message)}});
$('#markFailed').addEventListener('click',async()=>{if(!activeAlert)return;try{await request(`/api/alerts/${encodeURIComponent(activeAlert.id)}`,json('PATCH',{status:'failed_user_reported'}));$('#alertStatusDialog').close();await refresh();toast('Failure recorded. If immediate help is needed, call your local emergency number.')}catch(err){toast(err.message)}});
$('#incidentForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;try{await request('/api/incidents',json('POST',{category:f.elements.category.value,occurred_at:f.elements.occurredAt.value,notes:f.elements.notes.value}));f.reset();await refresh();toast('Private note saved locally.')}catch(err){toast(err.message)}});
$('#clearData').addEventListener('click',async()=>{if(!confirm('Permanently delete all SafeShe contacts, journeys, alerts, and private notes saved on this computer?'))return;try{await request('/api/data',{method:'DELETE'});await refresh();toast('All SafeShe data deleted from this device.')}catch(err){toast(err.message)}});

if(location.hash&&$('#'+location.hash.slice(1)))navigate(location.hash.slice(1));
refresh().catch(err=>{document.body.innerHTML=`<main style="max-width:680px;margin:10vh auto;padding:25px;font:16px system-ui;color:#20332a"><h1>SafeShe could not open its local data store.</h1><p>${esc(err.message)}</p><p>Check that browser storage is enabled for this app.</p></main>`});
setInterval(()=>{if(data.journeys.some(j=>j.status==='active'))render()},30000);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('/sw.js').catch(()=>{});
