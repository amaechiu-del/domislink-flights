import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const PROJECT='domislink-flights';
const ACCOUNT='03713ca2567633c4ab85e5ab8ef47cde';
const REPO='amaechiu-del/domislink-flights';
const PAGES_ORIGIN='https://domislink-flights.pages.dev';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const hash=data=>createHash('sha256').update(data).digest('hex');
export function verifyNativeCheck(checks,sha){
 if(!/^[a-f0-9]{40}$/.test(sha)||!Array.isArray(checks))return null;
 for(const c of checks){
  if(c.name!=='Cloudflare Pages'||c.app?.id!==85455||c.app.slug!=='cloudflare-workers-and-pages'||c.head_sha!==sha||c.status!=='completed'||c.conclusion!=='success')continue;
  let url;try{url=new URL(c.details_url)}catch{continue}
  const target=url.searchParams.get('to')||'',prefix='/'+ACCOUNT+'/pages/view/'+PROJECT+'/';
  if(url.origin!=='https://dash.cloudflare.com'||url.pathname!=='/'||!target.startsWith(prefix))continue;
  const deployment=target.slice(prefix.length);
  if(!UUID.test(deployment)||typeof c.output?.summary!=='string'||!c.output.summary.includes('Deploy successful!')||c.output.summary.includes('Branch Preview URL'))continue;
  if(!c.output.summary.includes('<code>'+sha.slice(0,7)+'</code>'))continue;
  const preview='https://'+deployment.slice(0,8)+'.'+PROJECT+'.pages.dev';
  if(!c.output.summary.includes(preview))continue;
  return {deployment,preview};
 }
 return null;
}
export async function verifyPublicAssets(fetcher=fetch,read=readFile){
 const paths=['index.html','flight-request.mjs','sw.js','manifest.json','air-language.mjs','shared/registry-preferences/adoption.mjs','shared/registry-preferences/locales.mjs','shared/registry-preferences/preferences.mjs'];
 for(const path of paths){
  const expected=hash(await read(path));
  const response=await fetcher(PAGES_ORIGIN+'/'+(path==='index.html'?'':path),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Native Pages asset unavailable: '+path);
  const actual=hash(Buffer.from(await response.arrayBuffer()));
  if(expected!==actual)throw Error('Native Pages asset does not match exact source: '+path);
 }
 return paths.length;
}
async function main(){
 const sha=process.env.GITHUB_SHA,token=process.env.GH_TOKEN,repo=process.env.GITHUB_REPOSITORY;
 if(repo!==REPO||!/^[a-f0-9]{40}$/.test(sha||'')||!token||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Exact repository/main SHA and read-only GitHub token required.');
 const endpoint='https://api.github.com/repos/'+REPO+'/commits/'+sha+'/check-runs?per_page=100';
 const deadline=Date.now()+240000;
 let reason='Native production Pages check not yet verified';
 while(Date.now()<deadline){
  try{
   const res=await fetch(endpoint,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error('GitHub check query HTTP '+res.status);
   const verified=verifyNativeCheck((await res.json()).check_runs,sha);
   if(verified){
    const assets=await verifyPublicAssets();
    console.log('Verified exact native Cloudflare Pages production release: '+verified.deployment+'; '+assets+' source-matched public assets.');
    return;
   }
  }catch(e){reason=e.message}
  await new Promise(resolve=>setTimeout(resolve,10000));
 }
 throw Error(reason+' (bounded verification expired; no deploy attempted)');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
