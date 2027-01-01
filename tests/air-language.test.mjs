import test from 'node:test';
import assert from 'node:assert/strict';
import {createAirLanguage,airTranslator,AIR_LANGUAGE_KEY} from '../air-language.mjs';
test('reviewed control locale uses isolated optional preference key',async()=>{
 const prior=new Map([['domislink-flight-request-v1','old'],['domislink-flight-comparison-v1','options']]);
 const storage={getItem:k=>prior.get(k),setItem:(k,v)=>prior.set(k,v)};
 const x=createAirLanguage(storage);
 assert.equal((await x.controller.get()).locale,'en');
 assert.equal((await x.controller.set({locale:'fr'})).locale,'fr');
 assert.equal(JSON.parse(prior.get(AIR_LANGUAGE_KEY)).locale,'fr');
 assert.equal(prior.get('domislink-flight-request-v1'),'old');assert.equal(prior.get('domislink-flight-comparison-v1'),'options');
 assert.equal((await createAirLanguage(storage).controller.get()).locale,'fr');
 assert.equal(airTranslator('es')('remove',{n:2}),'Eliminar opción 2');
});
test('blocked or malformed storage falls back without preventing device-session choice',async()=>{
 const x=createAirLanguage({getItem:()=>'{invalid',setItem:()=>{throw Error()}});
 assert.equal((await x.controller.get()).locale,'en');
 assert.equal((await x.controller.set({locale:'es'})).locale,'es');
 assert.equal(x.isPersistent(),false);
 assert.equal((await x.controller.get()).locale,'es');
});

test('vPASS reminder is localized in all supported languages without identity collection',()=>{
 for(const locale of ['en','fr','es']){const t=airTranslator(locale);for(const key of ['title','notice','link']){assert.notEqual(t('vpass.'+key),'vpass.'+key);assert.ok(t('vpass.'+key).includes(key==='notice'?'2027':'vPASS'));}}
});

test('fresh browser language uses reviewed fallback without persisting until explicit choice',async()=>{
 const map=new Map();
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal((await createAirLanguage(storage,'fr-CA,en').controller.get()).locale,'fr');
 assert.equal(map.has(AIR_LANGUAGE_KEY),false);
 assert.equal((await createAirLanguage(storage,'de-DE,es-MX').controller.get()).locale,'es');
 assert.equal((await createAirLanguage(storage,'ar,ja').controller.get()).locale,'en');
 await createAirLanguage(storage,'fr-CA').controller.set({locale:'es'});
 assert.equal((await createAirLanguage(storage,'fr-CA').controller.get()).locale,'es');
 assert.equal((await createAirLanguage(undefined,'fr-CA').controller.get()).locale,'fr');
});
