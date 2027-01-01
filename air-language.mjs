import {createAdoptionEngine} from './shared/registry-preferences/adoption.mjs';
import {createPreferenceController} from './shared/registry-preferences/preferences.mjs';
import {createTranslator} from './shared/registry-preferences/locales.mjs';

export const AIR_LANGUAGE_KEY='domislink.airticket.language.v1';
export const AIR_LANGUAGES=Object.freeze(['en','fr','es']);
const names={en:'English',fr:'Français',es:'Español'};
// Bounded UI labels only; existing safety/status text and portable enquiries remain English.
const messages={
 en:{language:'Planner control language',scope:'Controls only, saved on this device. Entered route names, guidance, status messages and downloaded enquiries remain in English where applicable.',trip:'Trip type',round:'Round trip',one:'One way',from:'From (city or airport)',to:'To (city or airport)',departure:'Departure',return:'Return',passengers:'Passengers',cabin:'Cabin',adult:'{n} adult',adults:'{n} adults',economy:'Economy',business:'Business',first:'First',prepare:'Prepare flight request',preview:'Your flight enquiry draft',share:'Share / copy request',download:'Download text',save:'Save draft on this device',add:'Add to comparison',compare:'Compare flight enquiry options',downloadCompare:'Download comparison',clearCompare:'Clear comparison',saved:'Saved draft',restore:'Restore saved draft',clear:'Remove saved draft',remove:'Remove option {n}',option:'Option {n}: ',unavailable:'Language storage unavailable; applies to this visit only.'},
 fr:{language:'Langue des commandes du planificateur',scope:'Commandes uniquement, mémorisées sur cet appareil. Les noms saisis, les conseils, les messages d’état et les demandes téléchargées restent en anglais le cas échéant.',trip:'Type de trajet',round:'Aller-retour',one:'Aller simple',from:'Départ (ville ou aéroport)',to:'Destination (ville ou aéroport)',departure:'Date de départ',return:'Date de retour',passengers:'Passagers',cabin:'Classe',adult:'{n} adulte',adults:'{n} adultes',economy:'Économique',business:'Affaires',first:'Première',prepare:'Préparer la demande de vol',preview:'Votre brouillon de demande de vol',share:'Partager / copier la demande',download:'Télécharger le texte',save:'Enregistrer sur cet appareil',add:'Ajouter à la comparaison',compare:'Comparer les options de demande',downloadCompare:'Télécharger la comparaison',clearCompare:'Effacer la comparaison',saved:'Brouillon enregistré',restore:'Restaurer le brouillon',clear:'Supprimer le brouillon',remove:'Supprimer l’option {n}',option:'Option {n} : ',unavailable:'Stockage de langue indisponible ; valable pour cette visite seulement.'},
 es:{language:'Idioma de los controles del planificador',scope:'Solo controles, guardados en este dispositivo. Los nombres introducidos, las indicaciones, los mensajes de estado y las solicitudes descargadas siguen en inglés cuando corresponda.',trip:'Tipo de viaje',round:'Ida y vuelta',one:'Solo ida',from:'Origen (ciudad o aeropuerto)',to:'Destino (ciudad o aeropuerto)',departure:'Fecha de salida',return:'Fecha de regreso',passengers:'Pasajeros',cabin:'Clase',adult:'{n} adulto',adults:'{n} adultos',economy:'Económica',business:'Ejecutiva',first:'Primera',prepare:'Preparar solicitud de vuelo',preview:'Tu borrador de solicitud de vuelo',share:'Compartir / copiar solicitud',download:'Descargar texto',save:'Guardar en este dispositivo',add:'Añadir a la comparación',compare:'Comparar opciones de solicitud',downloadCompare:'Descargar comparación',clearCompare:'Borrar comparación',saved:'Borrador guardado',restore:'Restaurar borrador',clear:'Eliminar borrador',remove:'Eliminar opción {n}',option:'Opción {n}: ',unavailable:'Almacenamiento de idioma no disponible; solo para esta visita.'}
};
export const airTranslator=locale=>createTranslator({messages:messages[locale]||messages.en,fallbackMessages:messages.en});
export function createAirLanguage(storage){
 const engine=createAdoptionEngine({supportedLocales:AIR_LANGUAGES,defaultLocale:'en',plannedLocales:[]});
 let volatile={},persistent=!!storage;
 const read=()=>{if(!persistent)return volatile;try{const value=JSON.parse(storage.getItem(AIR_LANGUAGE_KEY)||'null');return AIR_LANGUAGES.includes(value?.locale)?{locale:value.locale}:volatile}catch{persistent=false;return volatile}};
 const write=next=>{volatile={locale:next.locale};try{if(!storage)throw Error();storage.setItem(AIR_LANGUAGE_KEY,JSON.stringify(volatile));persistent=true}catch{persistent=false}};
 return {controller:createPreferenceController({adoptionEngine:engine,readPreferences:read,writePreferences:write,context:{acceptLanguage:'en'}}),isPersistent:()=>persistent};
}
const labels={'fieldset.search-tabs legend':'trip','[data-type="roundtrip"]':'round','[data-type="oneway"]':'one','label[for="from-city"]':'from','label[for="to-city"]':'to','label[for="depart-date"]':'departure','label[for="return-date"]':'return','label[for="passengers"]':'passengers','label[for="cabin-class"]':'cabin','#cabin-class option[value="M"]':'economy','#cabin-class option[value="C"]':'business','#cabin-class option[value="F"]':'first','#searchBtn':'prepare','#preview-title':'preview','#share-request':'share','#download-request':'download','#save-request':'save','#add-comparison':'add','#comparison-title':'compare','#download-comparison':'downloadCompare','#clear-comparison':'clearCompare','#saved h2':'saved','#restore-request':'restore','#clear-request':'clear'};
export async function mountAirLanguage(doc=document){
 const form=doc.getElementById('flight-request-form');if(!form||doc.getElementById('air-language'))return;
 const view=doc.defaultView;let storage;try{storage=view.localStorage}catch{}
 const preference=createAirLanguage(storage),box=doc.createElement('div'),label=doc.createElement('label'),select=doc.createElement('select'),note=doc.createElement('p'),status=doc.createElement('p');
 box.className='request-panel';select.id='air-language';select.style.maxWidth='100%';label.htmlFor=select.id;note.className=status.className='request-note';status.setAttribute('role','status');
 for(const code of AIR_LANGUAGES){const o=doc.createElement('option');o.value=code;o.textContent=names[code];select.append(o)}
 box.append(label,select,note,status);form.before(box);select.disabled=true;
 let locale='en';
 function dynamic(){const t=airTranslator(locale);doc.querySelectorAll('#comparison-options article').forEach((article,i)=>{
  const remove=article.querySelector('.comparison-remove'),title=article.querySelector('h3');
  if(remove){remove.textContent=t('remove',{n:i+1});remove.lang=locale}
  if(title){const route=title.dataset.route||title.textContent.replace(/^(?:Option|Opción) \d+\s*:\s*/u,'');title.dataset.route=route;title.textContent=t('option',{n:i+1})+route;title.lang=locale}
 })}
 function apply(selection){locale=selection.locale;select.value=locale;const t=airTranslator(locale);label.textContent=t('language');note.textContent=t('scope');label.lang=note.lang=status.lang=locale;status.textContent=preference.isPersistent()?'':t('unavailable');
  for(const [selector,key] of Object.entries(labels)){const node=doc.querySelector(selector);if(node){node.textContent=t(key);node.lang=locale}}
  const fieldset=doc.querySelector('fieldset.search-tabs');if(fieldset)fieldset.setAttribute('aria-label',t('trip'));
  doc.querySelectorAll('#passengers option').forEach(o=>{o.textContent=t(o.value==='1'?'adult':'adults',{n:o.value});o.lang=locale});
  dynamic();
 }
 await preference.controller.get().then(apply).catch(()=>apply({locale:'en'}));select.disabled=false;
 select.addEventListener('change',async()=>{select.disabled=true;try{apply(await preference.controller.set({locale:select.value}))}catch{select.value=locale}finally{select.disabled=false}});
 const list=doc.getElementById('comparison-options');if(list)new view.MutationObserver(dynamic).observe(list,{childList:true});
}
