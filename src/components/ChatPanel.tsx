import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type CSSProperties, type MutableRefObject, type Dispatch, type SetStateAction } from 'react';
import {nextTerminalSequence,type TerminalMessage} from '../terminal-history.js';
import type {TerminalAIBridge} from '../hidden-terminal.js';
import { useWebLLM } from '../hooks.js';
import type { ChatLanguage } from '../chat-engine.js';
import { resolveProfileQuestion } from '../desk-answers.js';
import {shellCommand,applyShellEffect} from '../easter-eggs.js';
import {bytes,QUESTION_BYTES,MAX_HISTORY_MESSAGES,referenceFor} from '../chat-context.js';
import { LFM3_MODEL_ID, getPlatformFlavor, recommendedTier, isMobilePlatform } from '../browser-capability.js';
function sourceLink(source:{href:string;label:string},language:ChatLanguage){return source.href==='CV.pdf'?{label:language==='zh'?'中文履歷':'CV.pdf',href:import.meta.env.BASE_URL+(language==='zh'?'CV_zh_TW.pdf':'CV.pdf')}:source;}
import { inspectBrowserCapability, chooseBrowserModel, type BrowserCapability, type BrowserModelTier } from '../browser-capability.js';

const COPY = {
  en: {
    desk: 'LOCAL AI', title: 'Interview Eric',
    intro: "Interview mode: you ask, and a local model answers as Eric from his verified profile records. It is a simulation, not Eric's own words and not a live conversation. Questions covered by the records work offline; load a local model for open-ended ones.",
    init: 'START LOCAL AI', loading: 'Loading model', ready: 'MODEL READY', idle: 'NOT LOADED',
    resume: 'VIEW RESUME', model: 'LFM3 1.7B · Browser WebGPU',
    note: 'Answers are grounded in the maintained, verified profile records.',
    placeholder: 'Ask your interview question...', send: 'SEND', retry: 'TRY AGAIN',
    topics: ['Intro', 'Technical', 'Research', 'Closing'],
    branches: [['Tell me about yourself.', 'What is your education?', 'Walk me through your experience.'],['What AI projects have you built?', 'What are your strongest skills?', 'Why did you move from nursing into software?'],['Have you published research?', 'What is Minerva’s Den?', 'What is RAG?'],['Why should we hire you?', 'How can I reach you?', 'Where can I find your CV?']],
    unknown: 'No published evidence is available for that detail.',
    copy: 'COPY ANSWER', copied: 'COPIED TO CLIPBOARD',
  },
  zh: {
    desk: '本地 AI', title: '面試 Eric',
    intro: '面試模式：你提問，本地模型依 Eric 已確認的履歷資料，以 Eric 的口吻代為回答。這是模擬，不是 Eric 本人的原話，也不是即時對話。履歷已涵蓋的問題無需模型；開放式問題請載入本地模型。',
    init: '啟動本地 AI', loading: '正在啟動本地模型', ready: '模型就緒', idle: '尚未啟動',
    resume: '查看履歷', model: 'LFM3 1.7B · 瀏覽器 WebGPU',
    note: '回答依據經確認的個人資料紀錄。',
    placeholder: '輸入你的面試問題…', send: '送出', retry: '重試',
    topics: ['自我介紹', '技術', '研究', '結尾'],
    branches: [['請簡單介紹你自己。', '你的學歷是什麼？', '請說明你的工作經歷。'],['你做過哪些 AI 專案？', '你最強的技術能力是什麼？', '你為什麼從護理轉向軟體？'],['你發表過哪些論文？', '什麼是 Minerva’s Den？', '什麼是 RAG？'],['我們為什麼該錄用你？', '如何聯絡你？', '你的履歷在哪裡？']],
    unknown: '公開資料中沒有這項資訊。',
    copy: '複製回答', copied: '已複製至剪貼簿',
  },
} as const;

export function ChatPanel({ onGenerationStart, onGenerationEnd, onAnswer, language, onStateChange, onStreamDelta, onLoadProgress, input, setInput, terminalBridge, onTranscriptHost, messages, setMessages }: {
  messages:TerminalMessage[];setMessages:Dispatch<SetStateAction<TerminalMessage[]>>;
  input:string;setInput:(value:string)=>void;terminalBridge:MutableRefObject<TerminalAIBridge|null>;onTranscriptHost:(node:HTMLDivElement|null)=>void;
  onGenerationStart: () => void; onGenerationEnd: () => void; onAnswer?: (answer:string) => void; language: ChatLanguage; onStateChange?: (state:'idle'|'loading'|'thinking'|'ready'|'error')=>void; onStreamDelta?: (text:string)=>void; onLoadProgress?:(progress:number)=>void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError,setCopyError]=useState(false);const copyTimer=useRef<number>(0);
  const sending=useRef(false),stopped=useRef(false),lastQuestion=useRef('');type Metrics={start:number;first:number|null;end:number|null;chars:number};const [metrics,setMetrics]=useState<Metrics|null>(null);const stats=useRef<Metrics|null>(null);
  const recall=useRef({index:-1,draft:''});
  const recallInput=(direction:-1|1,draft:string):string|null=>{const history=messages.filter(m=>m.role==='user').map(m=>m.content);if(!history.length)return null;const r=recall.current;if(r.index===-1){if(direction===1)return null;r.draft=draft;r.index=history.length;}const next=Math.max(0,Math.min(history.length,r.index+direction));r.index=next;const value=next===history.length?r.draft:history[next];if(next===history.length)r.index=-1;return value;};
  const [inputError,setInputError]=useState('');
  const [cached,setCached]=useState<boolean|null>(null);

  const mobile=isMobilePlatform();
  const [tier, setTier] = useState<BrowserModelTier>(()=>recommendedTier(getPlatformFlavor()));
  const [previousInterrupted,setPreviousInterrupted]=useState(()=>{try{return sessionStorage.getItem('portfolio-model-loading')==='1';}catch{return false;}});
  const [capability, setCapability] = useState<BrowserCapability | null>(null);
  const { status, progress, progressText, error, initialize, generate, unload, stop } = useWebLLM();
  const scrollRef = useRef<HTMLDivElement>(null);
  const followLatest=useRef(true);
  const [showLatest,setShowLatest]=useState(false);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [topic,setTopicState]=useState(0),[swapped,setSwapped]=useState(false);
  const setTopic=(next:number)=>{setSwapped(true);setTopicState(next);};
  const topicRefs=useRef<(HTMLButtonElement|null)[]>([]),topicsRef=useRef<HTMLDivElement>(null);
  const moveTopic=(e:KeyboardEvent,i:number)=>{const n=t.topics.length,next=e.key==='ArrowRight'||e.key==='ArrowDown'?(i+1)%n:e.key==='ArrowLeft'||e.key==='ArrowUp'?(i+n-1)%n:e.key==='Home'?0:e.key==='End'?n-1:-1;if(next<0)return;e.preventDefault();setTopic(next);topicRefs.current[next]?.focus();};
  const settingsRef=useRef<HTMLDivElement>(null),slotRef=useRef<HTMLDivElement>(null),guideRef=useRef<HTMLElement>(null);
  const toggleSettings=()=>setSettingsOpen(open=>!open);
  const jumpLatest=()=>{const el=scrollRef.current;if(el)el.scrollTop=el.scrollHeight;followLatest.current=true;setShowLatest(false);};
  useEffect(() => { onStateChange?.(status === 'generating' ? 'thinking' : status === 'downloading' ? 'loading' : status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'idle'); }, [status,onStateChange]);
  useEffect(()=>{onLoadProgress?.(status==='downloading'?Math.max(0,Math.min(1,progress/100)):0);},[status,progress,onLoadProgress]);
  const busy = status === 'generating';
  const loading=status==='downloading';
  const canLoad=capability?!!chooseBrowserModel(tier,capability):false;
  const active = status === 'ready' || busy;
  const t = COPY[language];
  const latestAnswer = [...messages].reverse().find((m) => m.role === 'assistant' && m.content && !m.failed)?.content ?? '';
  useEffect(()=>()=>window.clearTimeout(copyTimer.current),[]);
  const clearCopy=()=>{window.clearTimeout(copyTimer.current);setCopied(false);setCopyError(false);};
  const copyAnswer=async()=>{clearCopy();try{await navigator.clipboard.writeText(latestAnswer);setCopied(true);}catch{setCopyError(true);}copyTimer.current=window.setTimeout(clearCopy,2200);};
  useEffect(() => {
    let mounted=true;
    void inspectBrowserCapability().then(async cap=>{
      if(!mounted)return;setCapability(cap);
      if(cap.gpuAvailable){
        try{const runtime=await import('../chat-engine.js');if(!mounted)return;if(!mobile)runtime.warmRuntime();const found=await runtime.modelCached(LFM3_MODEL_ID);if(mounted)setCached(found);}
        catch{if(mounted)setCached(false);}
      }
    });
    return()=>{mounted=false;};
  }, []);
  useEffect(() => {
    if(followLatest.current&&messages.length)jumpLatest();
  }, [messages,status]);
  useEffect(()=>{if(active)setSettingsOpen(false);if(status==='error')setSettingsOpen(true);if(active||status==='error'){try{sessionStorage.removeItem('portfolio-model-loading');}catch{}if(active)setPreviousInterrupted(false);}},[active,status]);

  const handleInit = () => {
    if (!capability) return;
    const modelId = chooseBrowserModel(tier, capability);
    if (!modelId) return;
    try{sessionStorage.setItem('portfolio-model-loading','1');}catch{}
    if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>{});
    setSettingsOpen(true);void initialize(modelId);
  };
  const handleSend = async (question = input) => {
    const q = question.trim();
    if (!q || busy || loading || sending.current) return;
    if(bytes(q)>QUESTION_BYTES){setInputError(language==='zh'?'問題過長，請分段提問。':'Question too long for the local context. Split it into shorter questions.');return;}
    lastQuestion.current=q;setInputError('');recall.current={index:-1,draft:''};followLatest.current=true;setShowLatest(false);
    const userSequence=nextTerminalSequence(),answerSequence=nextTerminalSequence();
    const shell=shellCommand(q,language,true);
    if(shell){
      setInput('');clearCopy();setSettingsOpen(false);
      if(shell.action==='clear'){setMessages([]);return;}
      if(shell.action==='exit'||applyShellEffect(shell.action))return;
      setMessages(items=>[...items,{sequence:userSequence,role:'user' as const,content:q,shell:true},{sequence:answerSequence,role:'assistant' as const,content:shell.text,shell:true,related:shell.href?{href:shell.href,label:shell.label??'0x2A'}:null}].slice(-MAX_HISTORY_MESSAGES));
      return;
    }
    const history=messages.filter(m=>!m.shell);
    const verified=resolveProfileQuestion(q,language);
    if (verified || !active) {
      setInput('');clearCopy();setSettingsOpen(false);
      const response=verified?.content??(language==='zh'?'這個問題需要本地模型。請使用上方的「載入模型」，或直接查閱履歷與作品。':'This question needs a local model. Use “load model” above, or browse the CV and projects.');
      onAnswer?.(response);
      setMessages(items=>[...items,{sequence:userSequence,role:'user' as const,content:q},{sequence:answerSequence,role:'assistant' as const,content:response,failed:!verified,related:verified?sourceLink(verified,language):null}].slice(-MAX_HISTORY_MESSAGES));
      return;
    }
    sending.current=true;stopped.current=false;setInput('');stats.current={start:performance.now(),first:null,end:null,chars:0};setMetrics({...stats.current});
    clearCopy();setSettingsOpen(false);
    setMessages(items => [...items, { sequence:userSequence,role: 'user' as const, content: q }, { sequence:answerSequence,role: 'assistant' as const, content: '', generated:true, related:sourceLink(referenceFor(q,history,language),language) }].slice(-MAX_HISTORY_MESSAGES));
    onGenerationStart();
    try {
      let complete = '';
      await generate(q, token => {
        complete += token;const stat=stats.current;if(stat){stat.first??=performance.now();stat.chars+=Array.from(token).length;if(stat.chars%16<token.length)setMetrics({...stat});}
        setMessages(items => {
          const updated = [...items], index = updated.length - 1;
          if (updated[index]?.role === 'assistant')
            updated[index] = { ...updated[index], content: updated[index].content + token };
          return updated;
        });
      }, language, onStreamDelta,history);
      if(stopped.current){setMessages(items=>items.map((item,i)=>i===items.length-1?{...item,content:(item.content||'')+'\n['+(language==='zh'?'已停止生成':'Generation stopped')+']',failed:true,related:null}:item));}else if (complete) onAnswer?.(complete);else setMessages(items=>items.map((item,i)=>i===items.length-1?{...item,content:language==='zh'?'模型未輸出文字，請重新提問。':'The model returned no visible text. Try another question.' ,failed:true,related:null}:item));
    } catch {
      // Do not leave an empty or partial, misleading response after a runtime error.
      const fallback = stopped.current?(language==='zh'?'已停止生成。':'Generation stopped.'):(language==='zh'?'模型生成失敗。請重新載入模型或查閱履歷。':'Model generation failed. Reload the model or consult the CV.');
      setMessages(items => {
        const updated = [...items], index = updated.length - 1;
        if (updated[index]?.role === 'assistant')
          updated[index] = { ...updated[index], content: fallback, failed:true, related:null };
        return updated;
      });
      onAnswer?.(fallback);
    } finally {const stat=stats.current;if(stat){stat.end=performance.now();setMetrics({...stat});}sending.current=false;onGenerationEnd(); }
  };

  useLayoutEffect(()=>{
    const row=topicsRef.current;if(!row)return;
    const place=()=>{const tab=topicRefs.current[topic];if(tab){row.style.setProperty('--mark-x',tab.offsetLeft+'px');row.style.setProperty('--mark-w',tab.offsetWidth+'px');row.dataset.placed='1';}};
    place();const watch=new ResizeObserver(place);watch.observe(row);void document.fonts?.ready.then(place);
    return()=>watch.disconnect();
  },[topic,language]);
  useLayoutEffect(()=>{
    terminalBridge.current={send:handleSend,recall:recallInput,resetRecall:()=>{recall.current.index=-1;}};
    return()=>{terminalBridge.current=null;};
  });
  return (
    <section className="rpg-panel terminal-surface ai-terminal" aria-label={t.desk}>
      <div className="chat-scroll" ref={scrollRef} onScroll={e=>{const el=e.currentTarget;const near=el.scrollHeight-el.scrollTop-el.clientHeight<90;followLatest.current=near;setShowLatest(messages.length>0&&!near);}} aria-label={language==='zh'?'對話與模型設定':'Conversation and model settings'} tabIndex={0}>
      <section className="ai-guide oracle" ref={guideRef} aria-labelledby="ai-guide-title" data-topic={topic}>
        <p className="oracle-prompt" aria-hidden="true">~ $ interview eric --round {['intro','technical','research','closing'][topic]}</p>
        <h1 id="ai-guide-title">{language==='zh'?'面試 Eric':'Interview Eric'}</h1>
        <p className="oracle-lede">{language==='zh'?'你提問，本地模型依 Eric 的已確認資料代為回答。這是模擬，不是 Eric 本人。':'You ask. A local model answers as Eric, from his verified records. A simulation, not Eric.'}</p>
        <div className="oracle-topics" ref={topicsRef} role="tablist" aria-label={language==='zh'?'面試回合':'Interview rounds'}>
          {t.topics.map((name,i)=><button type="button" role="tab" key={name} id={`oracle-tab-${i}`} aria-selected={topic===i} aria-controls="oracle-questions" tabIndex={topic===i?0:-1} data-agent={['profile','eng','research','care'][i]} ref={node=>{topicRefs.current[i]=node;}} onClick={()=>setTopic(i)} onKeyDown={e=>moveTopic(e,i)}>{name}</button>)}
          <span className="oracle-mark" aria-hidden="true"/>
        </div>
        <div className={swapped?'oracle-questions swap':'oracle-questions'} id="oracle-questions" role="tabpanel" aria-labelledby={`oracle-tab-${topic}`} key={topic}>
          {t.branches[topic].map((q,i)=><button type="button" key={q} style={{'--i':i} as CSSProperties} disabled={busy||loading} onClick={()=>void handleSend(q)}><span className="prompt-glyph" aria-hidden="true">›</span><span>{q}</span></button>)}
        </div>
      </section>
      <div ref={slotRef} className="ball-slot" aria-hidden="true"/>
      {metrics&&metrics.first!==null&&<p className="model-metrics">{language==='zh'?'首字':'first text'} {((metrics.first-metrics.start)/1000).toFixed(2)}s · {metrics.chars} {language==='zh'?'字元':'chars'}{metrics.end!==null&&metrics.end>metrics.first?' · '+(metrics.chars/((metrics.end-metrics.first)/1000)).toFixed(1)+' chars/s':''}</p>}
      <div ref={onTranscriptHost} className="local-transcript-host"/>
      {lastQuestion.current&&!busy&&!loading&&messages[messages.length-1]?.failed&&<button type="button" onClick={()=>{setInput(lastQuestion.current);}}>{language==='zh'?'編輯前次問題':'edit last question'}</button>}
      {latestAnswer && !busy && <div className="rpg-stamp-row"><button type="button" className={`rpg-stamp ${copied ? 'impressed' : ''}`} onClick={()=>void copyAnswer()} aria-label={t.copy}>{copied?(language==='zh'?'[+] 已複製':'[+] COPIED'):copyError?(language==='zh'?'[!] 複製失敗':'[!] COPY FAILED'):t.copy}</button><span className="sr-only" role="status">{copied?t.copied:copyError?(language==='zh'?'複製失敗，請手動選取文字。':'Clipboard unavailable. Select the text manually.'):''}</span></div>}
      </div>
      <div className="chat-toolbar oracle-status">
        <span className="chat-toolbar-label" role="status" data-state={loading?'loading':busy?'busy':status==='error'?'error':active?'ready':'idle'}><span className="oracle-dot" aria-hidden="true"/>{loading?(language==='zh'?'載入中':'loading'):busy?(language==='zh'?'生成中':'generating'):status==='error'?(language==='zh'?'模型錯誤':'model error'):active?(language==='zh'?'本地模型就緒':'local model ready'):(language==='zh'?'公開資料查詢':'profile records')}</span>
        <span className="oracle-actions">
        {busy&&<button type="button" onClick={()=>{stopped.current=true;stop();}}>{language==='zh'?'停止生成':'stop'}</button>}{loading&&<button type="button" onClick={()=>{try{sessionStorage.removeItem('portfolio-model-loading');}catch{}void unload();}}>{language==='zh'?'取消載入':'cancel'}</button>}
        {messages.length>0&&<button type="button" disabled={busy||loading} onClick={()=>{setMessages([]);recall.current={index:-1,draft:''};clearCopy();followLatest.current=true;setShowLatest(false);}}>{language==='zh'?'清除對話':'clear'}</button>}
        <button type="button" aria-expanded={settingsOpen} aria-controls="chat-settings" onClick={toggleSettings}>{active?(language==='zh'?'模型設定':'model'):(language==='zh'?'載入模型':'load model')}</button>
        </span>
      </div>
      <div id="chat-settings" ref={settingsRef} data-open={settingsOpen}><div className="oracle-settings-body">
      <p className="local-ai-intro">{t.intro}</p>
      {!active && (
        <div className="rpg-init">
          {status === 'downloading' ? (
            <><p>{language==='zh'?t.loading:(progressText || t.loading)} {progress ? `${progress}%` : ''}</p>{language==='zh'&&progressText&&<details><summary>技術資訊（原文）</summary><small lang="en">{progressText}</small></details>}
              <div className="rpg-progress" role="progressbar" aria-label={t.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0,Math.min(100,progress))}><span style={{ width: `${Math.max(0,Math.min(100,progress))}%` }} /></div></>
          ) : (
            <>
              {mobile&&<small>{language==='zh'?'行動裝置優先使用 Qwen 0.5B。較大的模型可能使瀏覽器因記憶體不足而重新載入。':'Mobile devices default to Qwen 0.5B. Larger models may cause the browser to reload under memory pressure.'}</small>}
              {previousInterrupted&&<small role="status">{language==='zh'?'上次載入可能遭中斷，建議選擇輕量模型。':'Previous loading may have been interrupted. Try a lightweight model.'}</small>}
              <div className="rpg-model-selection">
                <label htmlFor="desk-model-tier">{language === 'zh' ? '模型' : 'Model'}</label>
                <select id="desk-model-tier" value={tier} onChange={e => setTier(e.target.value as BrowserModelTier)}>
                  <option value="small">LFM3 1.7B Q6 · {language==='zh'?'實驗性 · 約 1.46 GB 下載':'experimental · ~1.46 GB download'}</option>
                  <option value="mobile">Qwen2.5 0.5B Q4 · {language==='zh'?'行動裝置建議 / 支援中文':'mobile / multilingual'}</option>
                  <option value="lite">SmolLM2 360M · {language==='zh'?'低記憶體備援／英文優先':'low-memory / English-first'}</option>
                  <option value="enhanced">Qwen3.5 2B · {language==='zh'?'手動備援':'manual fallback'}</option>
                </select>
              </div>
              <button type="button" className="rpg-primary" onClick={handleInit}
                disabled={!canLoad}>
                [ {status === 'error' ? t.retry : tier==='small'&&cached?(language==='zh'?'從本地快取啟動':'Load cached model'):t.init} ]
              </button>
            </>
          )}
          {status === 'error' && <><p role="alert">{language==='zh'?'模型載入失敗，請重試或改選輕量模型。':error}</p>{language==='zh'&&error&&<details><summary>錯誤詳情（原文）</summary><small lang="en">{error}</small></details>}{tier!=='lite'&&<button type="button" className="rpg-primary" onClick={()=>setTier('lite')}>{language==='zh'?'改選低記憶體模型':'Select low-memory model'}</button>}</>}
          {tier==='small'&&cached&&<small className="cache-confirm">{language==='zh'?'[+] 模型權重已存在於裝置快取。':'[+] Model weights found in browser cache.'}</small>}
          {tier==='small'&&<small>{language==='zh'?'LFM3 社群 MLC 轉換版，需要 WebGPU shader-f16。':'Community MLC conversion of LFM3; requires WebGPU shader-f16.'} <a href="https://huggingface.co/CharlZKP/LFM3-1.7B-MLC" target="_blank" rel="noopener noreferrer">{language==='zh'?'模型來源':'Model source'}</a></small>}
          {capability?.gpuAvailable&&!canLoad&&<small role="status">{language==='zh'?'此裝置缺少 shader-f16，請手動選擇相容性備援。':'This adapter lacks shader-f16. Choose a compatibility fallback manually.'}</small>}
          <small>{language === 'zh'
            ? (!capability ? '正在檢查 WebGPU…' : !capability.gpuAvailable ? '無可用 WebGPU。iPhone 請使用 iOS 26 或更新版本的 Safari；目前仍可查詢公開履歷。' : '在本機執行 · 需下載模型')
            : (!capability ? 'Checking WebGPU…' : !capability.gpuAvailable ? 'WebGPU unavailable. On iPhone, try Safari on iOS 26 or newer. Profile lookup remains available.' : 'Runs on your device · download required')}</small>
        </div>
      )}
      {active&&<div className="model-session"><span>{language==='zh'?'本地模型 · 4K 滑動上下文':'Local model · 4K rolling context'}</span><button type="button" onClick={()=>{setSettingsOpen(true);void unload();}} disabled={busy}>{language==='zh'?'釋放模型':'unload'}</button></div>}
      {active&&<small className="model-generated-note">{language==='zh'?'公開資料直接查詢；開放式回答由本地模型生成，請核對來源。':'Direct facts use profile records; open-ended answers are generated locally. Check the sources.'}</small>}
      </div></div>
      {showLatest&&<button type="button" className="chat-latest" onClick={jumpLatest}>{language==='zh'?'↓ 最新回答':'↓ latest answer'}</button>}
      {inputError&&<p role="alert" className="muted chat-error">{inputError}</p>}
    </section>
  );
}
