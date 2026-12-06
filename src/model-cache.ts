import {LFM3_RECORD} from './browser-capability.js';

/** Small copy of WebLLM's hasModelInCache for the default Cache API backend.
 * Importing anything from @mlc-ai/web-llm downloads the full ~6 MB runtime,
 * so the AI page checks the cache here and loads WebLLM only on explicit model load.
 * Keep in step with web-llm: scope "webllm/model", key "tensor-cache.json" and its records.
 */
const MODEL_SCOPE='webllm/model';
function modelBaseUrl(model:string){
 let url=model.endsWith('/')?model:model+'/';
 if(!/.+\/resolve\/.+\//.test(url))url+='resolve/main/';
 return new URL(url).href;
}
export async function lfm3Cached():Promise<boolean>{
 try{
  if(typeof caches==='undefined'||!(await caches.has(MODEL_SCOPE)))return false;
  const cache=await caches.open(MODEL_SCOPE);
  const base=modelBaseUrl(LFM3_RECORD.model);
  const index=await cache.match(new URL('tensor-cache.json',base).href);
  if(!index)return false;
  const records=(await index.json() as {records?:{dataPath:string}[]}).records;
  if(!Array.isArray(records)||!records.length)return false;
  const keys=new Set((await cache.keys()).map(r=>r.url));
  return records.every(r=>keys.has(new URL(r.dataPath,base).href));
 }catch{return false;}
}
