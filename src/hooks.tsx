import { useState, useRef, useEffect } from 'react';
import type { ChatLanguage } from './chat-engine.js';
import type {HistoryMessage} from './chat-context.js';
import {isMobilePlatform} from './browser-capability.js';
import {warmWorker} from './llm-worker-client.js';

export function useReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useWebLLM() {
  const [status, setStatus] = useState<'not-initialized' | 'downloading' | 'ready' | 'error' | 'generating'>('not-initialized');
  const [progress, setProgress] = useState<number>(0);
  const [progressText, setProgressText] = useState<string>('');
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const engineRef = useRef<import('./chat-engine.js').ChatEngine | null>(null);

  const mounted=useRef(true),operation=useRef(0);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;operation.current++;const e=engineRef.current;engineRef.current=null;void e?.dispose().catch(()=>{});};},[]);
  const initialize = async (modelId: string) => {
    const id=++operation.current;
    setStatus('downloading');
    setProgress(0);
    setProgressText('');
    setErrMsg(null);

    try {
      if(!isMobilePlatform())warmWorker();
      await engineRef.current?.dispose();
      const engine = new (await import('./chat-engine.js')).ChatEngine(modelId);
      if(!mounted.current||operation.current!==id){await engine.dispose();return;}
      engineRef.current=engine;
      await engine.initialize((p, text) => {
        if(mounted.current&&operation.current===id){setProgress(p);setProgressText(text);}
      });
      if(!mounted.current||operation.current!==id){await engine.dispose();return;}
      setStatus('ready');
      setProgress(100);
    } catch (e: unknown) {
      if(operation.current!==id)return;const failed=engineRef.current;engineRef.current=null;void failed?.dispose().catch(()=>{});
      if(mounted.current){setStatus('error');setErrMsg(e instanceof Error ? e.message : String(e));}
    }
  };

  const generate = async (question: string, onToken: (t: string) => void, language: ChatLanguage = 'en', onStreamDelta?: (text:string)=>void,history:HistoryMessage[]=[]): Promise<void> => {
    const engine = engineRef.current,id=++operation.current;
    const current=()=>mounted.current&&operation.current===id&&engineRef.current===engine;
    if (!engine) throw new Error('Not initialized');

    setStatus('generating');
    try {
      await engine.generate(question,t=>{if(current())onToken(t);},language,t=>{if(current())onStreamDelta?.(t);},history);
      if(current())setStatus('ready');
    } catch (e: unknown) {
      if(current()){setStatus('error');setErrMsg(e instanceof Error ? e.message : String(e));throw e;}
    }
  };

  const unload=async()=>{const id=++operation.current,e=engineRef.current;engineRef.current=null;try{await e?.dispose();}catch{}finally{if(mounted.current&&operation.current===id){setStatus('not-initialized');setProgress(0);setProgressText('');setErrMsg(null);}}};
  const stop=()=>engineRef.current?.cancel();
  return { status, error: errMsg, progress, progressText, initialize, generate, unload, stop };
}
