import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyNativeCheck,verifyPublicAssets} from '../scripts/verify-native-pages-release.mjs';
const sha='1fee36b7736405bb99b50deec4c801d0c900f745';
const deployment='1d8d7dc4-c023-4155-8cec-e28147720f30';
const check={name:'Cloudflare Pages',app:{id:85455,slug:'cloudflare-workers-and-pages'},head_sha:sha,status:'completed',conclusion:'success',details_url:'https://dash.cloudflare.com/?to=/03713ca2567633c4ab85e5ab8ef47cde/pages/view/domislink-flights/'+deployment,output:{summary:'<code>1fee36b</code> Deploy successful! https://1d8d7dc4.domislink-flights.pages.dev'}};
test('only exact trusted Cloudflare project production success is accepted',()=>{
 assert.deepEqual(verifyNativeCheck([check],sha),{deployment,preview:'https://1d8d7dc4.domislink-flights.pages.dev'});
 for(const patch of [{app:{id:1,slug:'cloudflare-workers-and-pages'}},{head_sha:'a'.repeat(40)},{conclusion:'failure'},{status:'in_progress'},{name:'Workers Builds: domislink-flights'},{details_url:'https://dash.cloudflare.com/?to=/03713ca2567633c4ab85e5ab8ef47cde/pages/view/other/'+deployment},{output:{summary:check.output.summary+' Branch Preview URL'}},{output:{summary:'Deploy successful!'}},{details_url:'https://example.com/?to=/03713ca2567633c4ab85e5ab8ef47cde/pages/view/domislink-flights/'+deployment}])assert.equal(verifyNativeCheck([{...check,...patch}],sha),null);
});
test('asset evidence fails if content or response does not match exact source',async()=>{
 const fakeRead=async path=>Buffer.from('file:'+path);
 const good=async url=>new Response('file:'+(new URL(url).pathname.slice(1)||'index.html'));
 assert.equal(await verifyPublicAssets(good,fakeRead),8);
 await assert.rejects(verifyPublicAssets(async()=>new Response('wrong'),fakeRead),/does not match/);
 await assert.rejects(verifyPublicAssets(async()=>new Response('blocked',{status:503}),fakeRead),/unavailable/);
});
