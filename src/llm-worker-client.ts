/** Starts the WebLLM worker without importing @mlc-ai/web-llm on the main thread.
 * The load action calls warmWorker() first, so the worker chunk and the
 * chat-engine chunk download in parallel. Nothing here runs before that action.
 */
export type WarmWorker={worker:Worker;ready:Promise<boolean>};
const LOAD_TIMEOUT=120000,PROBE_TIMEOUT=15000;
let warmed:WarmWorker|null=null;
function makeWorker():WarmWorker{
 const worker=new Worker(new URL('./llm.worker.ts',import.meta.url),{type:'module'});
 const ready=new Promise<boolean>(resolve=>{
   let timer=window.setTimeout(()=>done(false),LOAD_TIMEOUT);
   function done(ok:boolean){window.clearTimeout(timer);worker.removeEventListener('message',message);worker.removeEventListener('error',failed);resolve(ok);}
   function message(e:MessageEvent){
     // The worker chunk is large; the short probe limit starts only after it has loaded.
     if(e.data?.type==='portfolio-worker-loaded'){window.clearTimeout(timer);timer=window.setTimeout(()=>done(false),PROBE_TIMEOUT);}
     else if(e.data?.type==='portfolio-probe-result')done(e.data.webgpu===true);
   }
   function failed(){done(false);}
   worker.addEventListener('message',message);worker.addEventListener('error',failed,{once:true});
   worker.postMessage({type:'portfolio-probe'});
 });
 return {worker,ready};
}
export function warmWorker(){if(!warmed)try{warmed=makeWorker();}catch{/* main-thread fallback available */}}
export function takeWorker():WarmWorker{const prepared=warmed;warmed=null;return prepared??makeWorker();}
