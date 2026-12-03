import { useState, useRef, useEffect } from 'react';
import type { ChatLanguage } from './chat-engine.js';
import type {HistoryMessage} from './chat-context.js';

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

  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const e=engineRef.current;engineRef.current=null;void e?.dispose().catch(()=>{});};},[]);
  const initialize = async (modelId: string) => {
    setStatus('downloading');
    setProgress(0);
    setProgressText('');
    setErrMsg(null);

    try {
      await engineRef.current?.dispose();
      const engine = new (await import('./chat-engine.js')).ChatEngine(modelId);
      if(!mounted.current)return;
      engineRef.current=engine;
      await engine.initialize((p, text) => {
        if(mounted.current){setProgress(p);setProgressText(text);}
      });
      if(!mounted.current){await engine.dispose();return;}
      setStatus('ready');
      setProgress(100);
    } catch (e: unknown) {
      const failed=engineRef.current;engineRef.current=null;void failed?.dispose().catch(()=>{});
      if(mounted.current){setStatus('error');setErrMsg(e instanceof Error ? e.message : String(e));}
    }
  };

  const generate = async (question: string, onToken: (t: string) => void, language: ChatLanguage = 'en', onStreamDelta?: (text:string)=>void,history:HistoryMessage[]=[]): Promise<void> => {
    const engine = engineRef.current;
    if (!engine) throw new Error('Not initialized');

    setStatus('generating');
    try {
      await engine.generate(question,t=>{if(mounted.current)onToken(t);},language,t=>{if(mounted.current)onStreamDelta?.(t);},history);
      if(mounted.current)setStatus('ready');
    } catch (e: unknown) {
      if(mounted.current){setStatus('error');setErrMsg(e instanceof Error ? e.message : String(e));}
      throw e;
    }
  };

  const unload=async()=>{const e=engineRef.current;engineRef.current=null;try{await e?.dispose();}catch{}finally{if(mounted.current){setStatus('not-initialized');setProgress(0);setProgressText('');setErrMsg(null);}}};
  return { status, error: errMsg, progress, progressText, initialize, generate, unload };
}
