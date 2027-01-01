import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {validateFlightRequest,formatFlightRequest,decodeSavedDraft,localDate} from '../flight-request.mjs';
const today='2027-01-01';
const req={from:' Lagos ',to:' London (LHR) ',trip:'roundtrip',departure:'2027-02-01',returnDate:'2027-02-08',passengers:'3',cabin:'C'};
test('validates real dates, normalized route, passenger count and cabin',()=>{
 const result=validateFlightRequest(req,{today});
 assert.deepEqual(result,{version:1,from:'Lagos',to:'London (LHR)',trip:'roundtrip',departure:'2027-02-01',returnDate:'2027-02-08',passengers:3,cabin:'C'});
 assert.equal(localDate(new Date(2027,0,1,23,55)),'2027-01-01');
 assert.equal(validateFlightRequest({...req,to:'São Paulo (GRU)'},{today}).to,'São Paulo (GRU)');
});
test('invalid/same route, past/impossible dates, reverse return and malformed passengers fail closed',()=>{
 for(const item of [{from:''},{to:' Lagos '},{to:'<img src=x onerror=x>'},{departure:'2026-12-31'},{departure:'2027-02-30'},{returnDate:'2027-01-31'},{returnDate:''},{trip:'invalid'},{passengers:'0'},{passengers:'10'},{passengers:true},{passengers:'1.5'},{cabin:'fake'}])assert.throws(()=>validateFlightRequest({...req,...item},{today}));
});
test('one-way ignores any stale return and draft contains no price or confirmation',()=>{
 const plan=validateFlightRequest({...req,trip:'oneway',returnDate:'2026-01-01'},{today});
 assert.equal(plan.returnDate,null);
 const text=formatFlightRequest(plan);assert.match(text,/FLIGHT ENQUIRY ONLY/);assert.match(text,/Passengers: 3 adults/);assert.match(text,/not a reservation, ticket, price quote, or payment confirmation/);assert.doesNotMatch(text,/Return:/);
});
test('saved draft roundtrips with past dates for editing, rejects unrecognized fields',()=>{
 const draft=validateFlightRequest(req,{today});
 assert.deepEqual(decodeSavedDraft(JSON.stringify(draft)),draft);
 assert.equal(decodeSavedDraft(JSON.stringify({...draft,departure:'2026-03-01',returnDate:'2026-03-02'})).departure,'2026-03-01');
 for(const invalid of ['not-json','null',JSON.stringify({...draft,email:'private'}),JSON.stringify({...draft,version:2})])assert.throws(()=>decodeSavedDraft(invalid));
});
test('public landing, alternate entry, and manifest contain no unverified provider activation',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const html=read('index.html'),legacy=read('index[1].html'),client=read('flight-request.mjs');
 for(const data of [html,legacy,client])assert.doesNotMatch(data,/PaystackPop|PAYSTACK_PUBLIC_KEY|api\.anthropic\.com|BOOKING CONFIRMED|LIVE_PRICES|simulatePriceUpdates|https:\/\/js\.paystack/);
 assert.match(html,/No price or booking is confirmed and no payment is collected here/);
 assert.match(html,/href="https:\/\/domislink\.com\/"/);
 assert.match(legacy,/url=\//);
 const manifest=JSON.parse(read('manifest.json'));assert.equal(manifest.display,'standalone');assert.match(manifest.description,/no live fare or booking/);
 const sw=read('sw.js');new Script(sw);assert.match(sw,/STATIC_ASSETS/);assert.doesNotMatch(sw,/cache\.put\(request|cache\.put\(event\.request/);
 assert.match(read('404.html'),/No live booking API/);
});

test('comparison has exact schema and deduplicates, caps and preserves the existing draft',async()=>{
 const {decodeComparison,addComparison,formatComparison}=await import('../flight-request.mjs');
 const first=validateFlightRequest(req,{today}),second=validateFlightRequest({...req,to:'Accra'},{today}),third=validateFlightRequest({...req,to:'Nairobi'},{today});
 assert.deepEqual(decodeComparison(null),[]);
 let options=addComparison([],first);assert.throws(()=>addComparison(options,first),/already/);
 options=addComparison(addComparison(options,second),third);assert.equal(options.length,3);
 assert.throws(()=>addComparison(options,validateFlightRequest({...req,to:'Paris'},{today})),/maximum/);
 const raw=JSON.stringify({version:1,requests:options});assert.deepEqual(decodeComparison(raw),options);
 for(const invalid of ['bad',JSON.stringify({version:1,requests:[first,first]}),JSON.stringify({version:1,requests:[{...first,passport:'private'}]}),JSON.stringify({version:1,requests:options,account:'x'})])assert.throws(()=>decodeComparison(invalid));
 assert.match(formatComparison(options),/OPTION 3/);assert.match(formatComparison(options),/not fares or bookings/);
});
