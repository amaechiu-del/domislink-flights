export const DRAFT_KEY='domislink-flight-request-v1';
export const COMPARISON_KEY='domislink-flight-comparison-v1';
const CABINS={M:'Economy',C:'Business',F:'First'};
export function localDate(d=new Date()){
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function calendarDate(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00.000Z');
 return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===v;
}
function city(v){
 if(typeof v!=='string')return null;
 const s=v.normalize('NFKC').trim().replace(/\s+/g,' ');
 return s.length>=2&&s.length<=100&&/^[\p{L}\p{N}\p{M} .,'’()/-]+$/u.test(s)&&/[\p{L}\p{N}]/u.test(s)?s:null;
}
export function validateFlightRequest(input,{today=localDate(),allowPast=false}={}){
 if(!input||typeof input!=='object')throw Error('Enter a valid flight request.');
 const from=city(input.from),to=city(input.to);
 if(!from)throw Error('Enter a valid origin city or airport.');
 if(!to)throw Error('Enter a valid destination city or airport.');
 if(from.toLocaleLowerCase()===to.toLocaleLowerCase())throw Error('Origin and destination must be different.');
 if(!['roundtrip','oneway'].includes(input.trip))throw Error('Choose a trip type.');
 if(!calendarDate(input.departure))throw Error('Choose a valid departure date.');
 if(!allowPast&&input.departure<today)throw Error('Departure cannot be in the past.');
 const returnDate=input.trip==='roundtrip'?input.returnDate:null;
 if(input.trip==='roundtrip'&&(!calendarDate(returnDate)||returnDate<input.departure))throw Error('Return must be on or after departure.');
 const passengers=typeof input.passengers==='number'?input.passengers:typeof input.passengers==='string'&&/^[1-9]$/.test(input.passengers)?Number(input.passengers):NaN;
 if(!Number.isInteger(passengers)||passengers<1||passengers>9)throw Error('Choose between 1 and 9 adult passengers.');
 if(typeof input.cabin!=='string'||!Object.hasOwn(CABINS,input.cabin))throw Error('Choose a valid cabin.');
 return {version:1,from,to,trip:input.trip,departure:input.departure,returnDate,passengers,cabin:input.cabin};
}
export function decodeSavedDraft(raw){
 if(typeof raw!=='string'||raw.length>4096)throw Error('The saved draft is unreadable; it was not changed.');
 const data=JSON.parse(raw);
 if(data?.version!==1||Object.keys(data).sort().join(',')!=='cabin,departure,from,passengers,returnDate,to,trip,version')throw Error('Unrecognized saved draft.');
 return validateFlightRequest(data,{allowPast:true});
}
export function formatFlightRequest(data){
 return [
  'DomisLink AirTicket — FLIGHT ENQUIRY ONLY',
  'Route: '+data.from+' → '+data.to,
  'Trip: '+(data.trip==='roundtrip'?'Round trip':'One way'),
  'Departure: '+data.departure,
  ...(data.returnDate?['Return: '+data.returnDate]:[]),
  'Passengers: '+data.passengers+' adult'+(data.passengers===1?'':'s'),
  'Cabin: '+CABINS[data.cabin],
  '',
  'Please confirm actual airports, flight schedule, available seats, total fare, baggage and terms.',
  'This is not a reservation, ticket, price quote, or payment confirmation.'
 ].join('\n');
}
export function decodeComparison(raw){
 if(raw===null)return [];
 if(typeof raw!=='string'||raw.length>16000)throw Error('Comparison data is unreadable. It was not changed.');
 let data;try{data=JSON.parse(raw)}catch{throw Error('Comparison data is unreadable. It was not changed.')}
 if(data?.version!==1||Object.keys(data).sort().join(',')!=='requests,version'||!Array.isArray(data.requests)||data.requests.length>3)throw Error('Unrecognized comparison data.');
 const requests=data.requests.map(request=>decodeSavedDraft(JSON.stringify(request)));
 if(new Set(requests.map(request=>JSON.stringify(request))).size!==requests.length)throw Error('Duplicate saved options.');
 return requests;
}
export function addComparison(requests,draft){
 const checked=decodeComparison(JSON.stringify({version:1,requests}));
 const candidate=decodeSavedDraft(JSON.stringify(draft));
 if(checked.some(request=>JSON.stringify(request)===JSON.stringify(candidate)))throw Error('This enquiry is already in the comparison.');
 if(checked.length>=3)throw Error('Compare a maximum of three enquiries. Remove one first.');
 return [...checked,candidate];
}
export function formatComparison(requests){
 return ['DomisLink AirTicket — Compare enquiry options (not fares or bookings)','',...requests.flatMap((request,index)=>['OPTION '+(index+1),formatFlightRequest(request),''])].join('\n');
}
export function mountFlightRequest(doc=document){
 const get=id=>doc.getElementById(id),form=get('flight-request-form'),tabs=[...doc.querySelectorAll('[data-type]')];
 let trip='roundtrip',draft=null;
 const previewSay=message=>get('preview-status').textContent=message;
 const say=(message,error=false)=>{get('flight-status').textContent=message;get('flight-status').classList.toggle('error',error)};
 const local=()=>localDate();
 const updateMin=()=>{get('depart-date').min=local();get('return-date').min=get('depart-date').value||local()};
 const savedState=()=>{
  try{const raw=localStorage.getItem(DRAFT_KEY);get('restore-request').disabled=!raw;get('clear-request').disabled=!raw;
   if(!raw){get('saved-state').textContent='No saved draft on this device.';return}
   try{const r=decodeSavedDraft(raw);get('saved-state').textContent='Saved on this device: '+r.from+' → '+r.to+' · '+r.departure;}
   catch{get('saved-state').textContent='A saved draft could not be read. It was not changed.'}
  }catch{get('saved-state').textContent='Browser storage unavailable.';get('restore-request').disabled=get('clear-request').disabled=true;}
 };
 const comparisonReady=['comparison-options','comparison-count','comparison-title','comparison-status','add-comparison','download-comparison','clear-comparison'].every(id=>get(id));
 const comparisonSay=message=>get('comparison-status').textContent=message;
 const comparisonRead=()=>decodeComparison(localStorage.getItem(COMPARISON_KEY));
 const comparisonWrite=requests=>localStorage.setItem(COMPARISON_KEY,JSON.stringify({version:1,requests}));
 const comparisonRender=()=>{
  if(!comparisonReady)return;
  get('add-comparison').disabled=false;
  const list=get('comparison-options');list.replaceChildren();
  get('download-comparison').disabled=true;get('clear-comparison').disabled=true;
  try{
   const requests=comparisonRead();get('comparison-count').textContent=requests.length+' of 3 enquiry options saved on this device.';
   get('download-comparison').disabled=!requests.length;get('clear-comparison').disabled=!requests.length;
   requests.forEach((request,index)=>{
    const item=doc.createElement('article');item.className='comparison-card';
    const title=doc.createElement('h3');title.textContent='Option '+(index+1)+': '+request.from+' → '+request.to;
    const details=doc.createElement('pre');details.textContent=formatFlightRequest(request);
    const remove=doc.createElement('button');remove.type='button';remove.className='comparison-remove';remove.textContent='Remove option '+(index+1);
    remove.onclick=()=>{
     try{const latest=comparisonRead(),key=JSON.stringify(request),next=latest.filter(candidate=>JSON.stringify(candidate)!==key);
      if(next.length===latest.length){comparisonRender();comparisonSay('Option already removed.');return}
      comparisonWrite(next);comparisonRender();comparisonSay('Option removed from this browser.');
      get('comparison-title').focus();
     }catch{comparisonSay('Unable to remove option. Saved data was not overwritten.');}
    };
    item.append(title,details,remove);list.append(item);
   });
  }catch{get('comparison-count').textContent='Comparison storage is unavailable or unreadable. Saved data was not changed.';get('clear-comparison').disabled=false;}
 };
 if(comparisonReady){
 get('add-comparison').onclick=()=>{
  if(!draft)return;
  try{const next=addComparison(comparisonRead(),draft);comparisonWrite(next);comparisonRender();comparisonSay('Enquiry added. No booking or fare confirmed.');get('comparison-title').focus();}
  catch(error){comparisonSay(error.message||'Comparison could not be saved.');get('comparison-title').focus();}
 };
 get('clear-comparison').onclick=()=>{
  if(!window.confirm('Remove only the saved comparison options from this browser?'))return;
  try{localStorage.removeItem(COMPARISON_KEY);comparisonRender();comparisonSay('Comparison cleared.');}
  catch{comparisonSay('Storage unavailable. No change made.');}
 };
 get('download-comparison').onclick=()=>{
  try{const requests=comparisonRead();if(!requests.length)return;const url=URL.createObjectURL(new Blob([formatComparison(requests)],{type:'text/plain;charset=utf-8'}));const a=doc.createElement('a');
   a.href=url;a.download='DomisLink-AirTicket-comparison.txt';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);comparisonSay('Comparison downloaded. No ticket issued.');
  }catch{comparisonSay('Unable to read comparison. No download generated.');}
 };
 }
 const invalidate=()=>{draft=null;get('request-preview').hidden=true;get('request-text').textContent='';previewSay('');say('')};
 function setTrip(next){
  trip=next;tabs.forEach(b=>{const active=b.dataset.type===trip;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  doc.querySelector('.return-field').hidden=trip==='oneway';get('return-date').disabled=trip==='oneway';get('return-date').required=trip==='roundtrip';invalidate();updateMin();
 }
 const collect=()=>({from:get('from-city').value,to:get('to-city').value,trip,departure:get('depart-date').value,returnDate:get('return-date').value,passengers:get('passengers').value,cabin:get('cabin-class').value});
 tabs.forEach(b=>b.addEventListener('click',()=>setTrip(b.dataset.type)));
 form.addEventListener('input',()=>{invalidate();updateMin()});
 form.addEventListener('change',()=>{invalidate();updateMin()});
 form.addEventListener('submit',event=>{
  event.preventDefault();invalidate();
  try{draft=validateFlightRequest(collect());get('request-text').textContent=formatFlightRequest(draft);get('request-preview').hidden=false;say('Request prepared. No booking or fare was confirmed.');get('preview-title').focus({preventScroll:true});get('preview-title').scrollIntoView({block:'start'});}
  catch(error){say(error.message,true)}
 });
 get('save-request').onclick=()=>{
  if(!draft)return;
  try{const previous=localStorage.getItem(DRAFT_KEY);if(previous){let old;try{old=decodeSavedDraft(previous)}catch{throw Error('Existing saved data is unreadable. Remove it explicitly before saving.')}if(JSON.stringify(old)!==JSON.stringify(draft)&&!window.confirm('Replace the previous locally saved flight request?')){previewSay('Existing saved draft kept.');return;}}
   localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));savedState();previewSay('Draft saved only on this device.');}
  catch(error){previewSay(error.message||'Storage unavailable.')}
 };
 get('restore-request').onclick=()=>{
  try{const data=decodeSavedDraft(localStorage.getItem(DRAFT_KEY));setTrip(data.trip);get('from-city').value=data.from;get('to-city').value=data.to;get('depart-date').value=data.departure;get('return-date').value=data.returnDate??'';get('passengers').value=String(data.passengers);get('cabin-class').value=data.cabin;updateMin();
   say(data.departure<local()?'Saved draft restored; departure is in the past. Update the dates before preparing.':'Saved draft restored. Review the details before preparing.');get('from-city').focus();}
  catch{say('Saved draft could not be restored. It has not been changed.',true)}
 };
 get('clear-request').onclick=()=>{
  if(!window.confirm('Remove only the saved flight request from this browser?'))return;
  try{localStorage.removeItem(DRAFT_KEY);savedState();say('Saved draft removed from this device.');}catch{say('Storage unavailable. No change made.',true)}
 };
 get('share-request').onclick=async()=>{
  if(!draft)return;const text=formatFlightRequest(draft);
  try{if(typeof navigator.share==='function'){await navigator.share({title:'AirTicket enquiry',text});previewSay('Request shared by your device. No booking confirmed.')}
   else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);previewSay('Request copied. Send it to your chosen provider.')}
   else previewSay('Copy the visible request manually or download the text.');}
  catch{previewSay('Sharing cancelled or unavailable. You can download the request.')}
 };
 get('download-request').onclick=()=>{
  if(!draft)return;
  const url=URL.createObjectURL(new Blob([formatFlightRequest(draft)],{type:'text/plain;charset=utf-8'}));const a=doc.createElement('a');
  a.href=url;a.download='DomisLink-AirTicket-request.txt';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  previewSay('Downloaded request only. No ticket issued.');
 };
 updateMin();savedState();comparisonRender();
 if('serviceWorker' in navigator&&window.isSecureContext){
  navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{get('offline-state').textContent='Offline planner prepared. You can reopen and edit a local draft without airline connectivity.';}).catch(()=>{get('offline-state').textContent='Offline preparation unavailable on this browser.';});
 }else get('offline-state').textContent='Offline reopening unavailable in this browser.';
}
if(typeof document!=='undefined'){mountFlightRequest();import('./air-language.mjs').then(m=>m.mountAirLanguage(document)).catch(()=>{});}
