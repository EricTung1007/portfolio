import { CreateMLCEngine, CreateWebWorkerMLCEngine, type MLCEngineInterface, prebuiltAppConfig, hasModelInCache } from '@mlc-ai/web-llm';
import {buildMessages,OUTPUT_TOKENS,type HistoryMessage} from './chat-context.js';
import { LFM3_MODEL_ID,LFM3_RECORD,isMobilePlatform } from './browser-capability.js';
import { AnswerFilter } from './answer-filter.js';

const APP_CONFIG={...prebuiltAppConfig,model_list:[...prebuiltAppConfig.model_list.filter(m=>m.model_id!==LFM3_MODEL_ID),LFM3_RECORD]};
type WarmWorker={worker:Worker;ready:Promise<boolean>};
let warmed:WarmWorker|null=null;
function makeWorker():WarmWorker{
 const worker=new Worker(new URL('./llm.worker.ts',import.meta.url),{type:'module'});
 const ready=new Promise<boolean>(resolve=>{
   const done=(ok:boolean)=>{window.clearTimeout(timer);worker.removeEventListener('message',message);worker.removeEventListener('error',failed);resolve(ok);};
   const message=(e:MessageEvent)=>{if(e.data?.type==='portfolio-probe-result')done(e.data.webgpu===true);};
   const failed=()=>done(false);
   const timer=window.setTimeout(()=>done(false),15000);
   worker.addEventListener('message',message);worker.addEventListener('error',failed,{once:true});
   worker.postMessage({type:'portfolio-probe'});
 });
 return {worker,ready};
}
export function warmRuntime(){if(!warmed)try{warmed=makeWorker();}catch{/* same-model fallback available */}}
function takeWorker(){const prepared=warmed;warmed=null;return prepared??makeWorker();}
export async function modelCached(id:string){try{return await hasModelInCache(id,APP_CONFIG);}catch{return false;}}

export type ChatLanguage = 'en' | 'zh';
type AppState = 'not-initialized' | 'downloading' | 'loading' | 'ready' | 'generating' | 'error';

/** Detect exact repeating segments before they become a runaway stream.
 * This is a final line of defense, not a substitute for model sampling.
 */
export function isRepeatingResponse(text: string): boolean {
  const tail = text.toLowerCase().replace(/\s+/g, ' ').slice(-720).trim();
  if (tail.length < 36) return false;
  const limit = Math.min(160, Math.floor(tail.length / 2));
  for (let size = 8; size <= limit; size++) {
    const repeated = tail.slice(-size);
    if (size * 3 <= tail.length &&
        tail.slice(-size * 2, -size) === repeated &&
        tail.slice(-size * 3, -size * 2) === repeated) return true;
    if (size >= 45 &&
        tail.slice(-size * 2, -size) === repeated) return true;
  }
  return false;
}

export class ChatEngine {
  private engine: MLCEngineInterface | null = null;
  private worker:Worker|null=null;
  private state: AppState = 'not-initialized';
  private cancelled = false;
  private loadController:AbortController|null=null;
  constructor(private modelId: string) {}

  async initialize(onProgress?: (p: number, text: string) => void): Promise<void> {
    this.cancelled = false;
    const controller=new AbortController();this.loadController=controller;
    this.state = 'downloading';
    const appConfig=APP_CONFIG;
    const supported = appConfig.model_list.map(m => m.model_id);
    if (!supported.includes(this.modelId)) {
      this.state = 'error';
      throw new Error('Selected model is unavailable in this browser runtime; no larger model will be loaded.');
    }
    const config={appConfig,initProgressCallback:(info:{progress?:number;text?:string})=>{
      if(!this.cancelled)onProgress?.(Math.round((info.progress??0)*100),info.text??'');
    }};
    let prepared:WarmWorker|null=null;
    if(!isMobilePlatform())try{prepared=takeWorker();}catch{/* Worker creation blocked. */}
    try{
      if(prepared&&await prepared.ready&&!controller.signal.aborted){
        this.worker=prepared.worker;
        const loading=CreateWebWorkerMLCEngine(this.worker,this.modelId,config);
        const engine=await Promise.race([loading,new Promise<never>((_,reject)=>{controller.signal.addEventListener('abort',()=>reject(new DOMException('Model loading cancelled','AbortError')),{once:true});})]);
        if(controller.signal.aborted){await engine.unload();return;}
        this.engine=engine;
      }else{
        prepared?.worker.terminate();
        if(controller.signal.aborted)return;
        const engine=await CreateMLCEngine(this.modelId,config);
        // A main-thread runtime may not abort its in-flight download. It is never
        // adopted after cancellation; unload it when the library returns.
        if(controller.signal.aborted){await engine.unload();return;}
        this.engine=engine;
      }
      this.state='ready';
    }finally{if(this.loadController===controller)this.loadController=null;}
  }

  async generate(question: string, onToken: (t: string) => void, language: ChatLanguage = 'en', onStreamDelta?: (text:string)=>void, history:HistoryMessage[]=[]): Promise<void> {
    if (!this.engine) throw new Error('Not initialized');
    this.cancelled=false;this.state = 'generating';
    let output = '';
    const filter=new AnswerFilter();
    try {
      // Release previous KV sequence before rebuilding the bounded window.
      await this.engine.resetChat();
      const stream = await this.engine.chat.completions.create({
        model: this.modelId,
        messages: buildMessages(language,question,history),
        stream: true,
        ...(this.modelId===LFM3_MODEL_ID||this.modelId.startsWith('Qwen3.5-')?{extra_body:{enable_thinking:false}}:{}),
        temperature: 0,
        top_p: 1,
        repetition_penalty: 1.0,
        max_tokens: OUTPUT_TOKENS,
      });
      for await (const chunk of stream) {
        if (this.cancelled) {
          await this.engine.interruptGenerate();
          break;
        }
        const token = filter.push(chunk.choices?.[0]?.delta?.content ?? '');
        if (!token) continue;
        const next = output + token;
        if (isRepeatingResponse(next)) {
          await this.engine.interruptGenerate();
          throw new Error('Model produced repetitive output.');
        }
        output = next;
        onStreamDelta?.(token);
        onToken(token);
      }
      filter.finish();
      if(!output.trim()&&!this.cancelled)throw new Error('The model did not produce a final answer.');
    } finally {
      this.state = this.engine ? 'ready' : 'not-initialized';
    }
  }

  cancel(): void {
    this.cancelled = true;
    if(this.engine)void Promise.resolve(this.engine.interruptGenerate()).catch(()=>{});
    this.state = 'not-initialized';
  }
  async dispose():Promise<void>{this.loadController?.abort();this.cancel();const current=this.engine;this.engine=null;try{if(current)await current.unload();}finally{this.worker?.terminate();this.worker=null;}}
  getState(): AppState { return this.state; }
}
