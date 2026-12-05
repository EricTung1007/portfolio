import {WebWorkerMLCEngineHandler} from '@mlc-ai/web-llm';
const handler=new WebWorkerMLCEngineHandler();
self.postMessage({type:'portfolio-worker-loaded'});
self.onmessage=async event=>{
 if(event.data?.type==='portfolio-probe'){
  let webgpu=false;
  try{const gpu=(self.navigator as Navigator & {gpu?:{requestAdapter:()=>Promise<unknown>}}).gpu;webgpu=!!(await gpu?.requestAdapter());}catch{}
  self.postMessage({type:'portfolio-probe-result',webgpu});
  return;
 }
 handler.onmessage(event);
};
