import { useEffect, useRef, useState } from 'react';
import {useTerminalCaret} from '../terminal-caret.js';
import {TerminalNotices,useTerminalNotices} from '../terminal-transmission.js';
import { useWebLLM } from '../hooks.js';
import type { ChatLanguage } from '../chat-engine.js';
import { resolveProfileQuestion } from '../desk-answers.js';
import {shellCommand,applyShellEffect} from '../easter-eggs.js';
import {bytes,QUESTION_BYTES,MAX_HISTORY_MESSAGES,referenceFor} from '../chat-context.js';
import { LFM3_MODEL_ID, getPlatformFlavor, recommendedTier, isMobilePlatform } from '../browser-capability.js';
function sourceLink(source:{href:string;label:string},language:ChatLanguage){return source.href==='CV.pdf'?{label:language==='zh'?'中文履歷':'CV.pdf',href:import.meta.env.BASE_URL+(language==='zh'?'CV_zh_TW.pdf':'CV.pdf')}:source;}
import { inspectBrowserCapability, chooseBrowserModel, type BrowserCapability, type BrowserModelTier } from '../browser-capability.js';

interface MessageItem { role: 'user' | 'assistant'; content: string; generated?:boolean; failed?:boolean; shell?:boolean; related?: { label:string; href:string } | null; }

const COPY = {
  en: {
    desk: 'LOCAL AI', title: 'Ask about Eric',
    intro: "Profile records are available offline. Load a local model for open-ended questions. eric@ai is an AI interface, not a live conversation with Eric.",
    init: 'START LOCAL AI', loading: 'Loading model', ready: 'MODEL READY', idle: 'NOT LOADED',
    resume: 'VIEW RESUME', model: 'LFM3 1.7B · Browser WebGPU',
    note: 'Answers are grounded in the maintained, verified profile records.',
    placeholder: 'Ask about Eric...', send: 'SEND', retry: 'TRY AGAIN',
    topics: ['Background', 'Engineering', 'Research', 'Contact'],
    branches: [['Who is Eric?', 'What is his education?', 'What is his experience?'],['What AI projects has Eric built?', 'What can he build?', 'What skills does he have?'],['What has he published?', 'What is Minerva’s Den?', 'What is RAG?'],['How can I contact Eric?', 'Where is Eric’s CV?', 'Where is his GitHub?']],
    unknown: 'No published evidence is available for that detail.',
    copy: 'COPY ANSWER', copied: 'COPIED TO CLIPBOARD',
  },
  zh: {
    desk: '本地 AI', title: '關於 Eric',
    intro: '無需模型即可查詢已確認的履歷內容。載入本地模型後可回答開放式問題。eric@ai 是 AI 介面，並非 Eric 本人即時回覆。',
    init: '啟動本地 AI', loading: '正在啟動本地模型', ready: '模型就緒', idle: '尚未啟動',
    resume: '查看履歷', model: 'LFM3 1.7B · 瀏覽器 WebGPU',
    note: '回答依據經確認的個人資料紀錄。',
    placeholder: '詢問關於 Eric 的問題…', send: '送出', retry: '重試',
    topics: ['個人背景', '工程專案', '研究成果', '聯絡方式'],
    branches: [['Eric 是誰？', 'Eric 的學歷？', 'Eric 有哪些工作經歷？'],['Eric 做過哪些 AI 專案？', 'Eric 能開發什麼？', 'Eric 有哪些技術能力？'],['Eric 發表過哪些論文？', '什麼是 Minerva’s Den？', '什麼是 RAG？'],['如何聯絡 Eric？', 'Eric 的履歷在哪裡？', 'Eric 的 GitHub？']],
    unknown: '公開資料中沒有這項資訊。',
    copy: '複製回答', copied: '已複製至剪貼簿',
  },
} as const;

function AnswerCopy({text,language}:{text:string;language:ChatLanguage}){const [state,setState]=useState('');const timer=useRef(0);useEffect(()=>()=>clearTimeout(timer.current),[]);return <button className="answer-copy" type="button" aria-label={language==='zh'?'複製此回答':'Copy this answer'} onClick={async()=>{try{await navigator.clipboard.writeText(text);setState('[+]');}catch{setState('[!]');}clearTimeout(timer.current);timer.current=window.setTimeout(()=>setState(''),1600);}}>{state||(language==='zh'?'[複製]':'[copy]')}</button>;}
export function ChatPanel({ onGenerationStart, onGenerationEnd, onAnswer, language, onStateChange, onStreamDelta, onLoadProgress }: {
  onGenerationStart: () => void; onGenerationEnd: () => void; onAnswer?: (answer:string) => void; language: ChatLanguage; onStateChange?: (state:'idle'|'loading'|'thinking'|'ready'|'error')=>void; onStreamDelta?: (text:string)=>void; onLoadProgress?:(progress:number)=>void;
}) {
  const notices=useTerminalNotices();
  const [input, setInput] = useState('');
  const field=useRef<HTMLInputElement>(null),mirror=useRef<HTMLSpanElement>(null),caret=useRef<HTMLSpanElement>(null);
  const [selection,setSelection]=useState({start:0,end:0}),[focused,setFocused]=useState(false);
  const syncSelection=()=>{const el=field.current;if(el)setSelection({start:el.selectionStart??el.value.length,end:el.selectionEnd??el.value.length});};
  useTerminalCaret(input,selection.start,field,mirror,caret);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [copyError,setCopyError]=useState(false);const copyTimer=useRef<number>(0);
  const sending=useRef(false),stopped=useRef(false),lastQuestion=useRef('');type Metrics={start:number;first:number|null;end:number|null;chars:number};const [metrics,setMetrics]=useState<Metrics|null>(null);const stats=useRef<Metrics|null>(null);
  const recall=useRef({index:-1,draft:''}),composing=useRef(false);
  const recallInput=(direction:-1|1,node:HTMLInputElement)=>{const history=messages.filter(m=>m.role==='user').map(m=>m.content);if(!history.length)return false;const r=recall.current;if(r.index===-1){if(direction===1)return false;r.draft=input;r.index=history.length;}const next=Math.max(0,Math.min(history.length,r.index+direction));r.index=next;setInput(next===history.length?r.draft:history[next]);if(next===history.length)r.index=-1;requestAnimationFrame(()=>{node.setSelectionRange(node.value.length,node.value.length);syncSelection();});return true;};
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
  const [settingsOpen,setSettingsOpen]=useState(true);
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
    if (!q || busy || loading || sending.current || composing.current) return;
    if(bytes(q)>QUESTION_BYTES){setInputError(language==='zh'?'問題過長，請分段提問。':'Question too long for the local context. Split it into shorter questions.');return;}
    lastQuestion.current=q;setInputError('');recall.current={index:-1,draft:''};followLatest.current=true;setShowLatest(false);
    const shell=shellCommand(q,language,true);
    if(shell){
      setInput('');clearCopy();setSettingsOpen(false);
      if(shell.action==='clear'){setMessages([]);return;}
      if(shell.action==='exit'||applyShellEffect(shell.action))return;
      setMessages(items=>[...items,{role:'user' as const,content:q,shell:true},{role:'assistant' as const,content:shell.text,shell:true,related:shell.href?{href:shell.href,label:shell.label??'0x2A'}:null}].slice(-MAX_HISTORY_MESSAGES));
      return;
    }
    const history=messages.filter(m=>!m.shell);
    const verified=resolveProfileQuestion(q,language);
    if (verified || !active) {
      setInput('');clearCopy();setSettingsOpen(!verified&&!active);
      const response=verified?.content??(language==='zh'?'這個問題需要本地模型進一步理解。你也可以直接查閱履歷與作品。':'Load the local model to interpret this question, or browse the CV and projects.');
      onAnswer?.(response);
      setMessages(items=>[...items,{role:'user' as const,content:q},{role:'assistant' as const,content:response,failed:!verified,related:verified?sourceLink(verified,language):null}].slice(-MAX_HISTORY_MESSAGES));
      return;
    }
    sending.current=true;stopped.current=false;setInput('');stats.current={start:performance.now(),first:null,end:null,chars:0};setMetrics({...stats.current});
    clearCopy();setSettingsOpen(false);
    setMessages(items => [...items, { role: 'user' as const, content: q }, { role: 'assistant' as const, content: '', generated:true, related:sourceLink(referenceFor(q,history,language),language) }].slice(-MAX_HISTORY_MESSAGES));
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

  return (
    <section className="rpg-panel terminal-surface ai-terminal" aria-label={t.desk}>
      <div className="chat-toolbar">
        <span className="chat-toolbar-label"><span aria-hidden="true">{busy||loading?'[~]':active?'[+]':status==='error'?'[!]':'[ ]'}</span> {loading?(language==='zh'?'載入中':'loading'):busy?(language==='zh'?'生成中':'generating'):status==='error'?(language==='zh'?'模型錯誤':'model error'):active?(language==='zh'?'本地模型就緒':'local model ready'):(language==='zh'?'公開資料查詢':'profile records')}</span>
        {busy&&<button type="button" onClick={()=>{stopped.current=true;stop();}}>{language==='zh'?'停止生成':'stop generation'}</button>}{loading&&<button type="button" onClick={()=>{try{sessionStorage.removeItem('portfolio-model-loading');}catch{}void unload();}}>{language==='zh'?'取消載入':'cancel loading'}</button>}
        {messages.length>0&&<button type="button" disabled={busy||loading} onClick={()=>{setMessages([]);recall.current={index:-1,draft:''};clearCopy();followLatest.current=true;setShowLatest(false);}}>{language==='zh'?'清除對話':'clear chat'}</button>}
        <button type="button" aria-expanded={settingsOpen} aria-controls="chat-settings" onClick={()=>{setSettingsOpen(v=>!v);if(!settingsOpen){followLatest.current=false;requestAnimationFrame(()=>{if(scrollRef.current)scrollRef.current.scrollTop=0;});}}}>{settingsOpen?'[-]':'[+]'} {language==='zh'?'模型':'model'}</button>
      </div>
      <div className="chat-scroll" ref={scrollRef} onScroll={e=>{const el=e.currentTarget;const near=el.scrollHeight-el.scrollTop-el.clientHeight<90;followLatest.current=near;setShowLatest(messages.length>0&&!near);}} aria-label={language==='zh'?'對話與模型設定':'Conversation and model settings'} tabIndex={0}>
      <div className="ball-slot" aria-hidden="true"/>
      <header className="ai-heading"><h1>eric@ai</h1><p className="ai-session-caption">{language==='zh'?'本地個人資料介面':'local profile interface'}</p></header>
      <TerminalNotices entries={notices} lang={language}/>
      <div id="chat-settings" hidden={!settingsOpen}>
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
      </div>
      {metrics&&metrics.first!==null&&<p className="model-metrics">{language==='zh'?'首字':'first text'} {((metrics.first-metrics.start)/1000).toFixed(2)}s · {metrics.chars} {language==='zh'?'字元':'chars'}{metrics.end!==null&&metrics.end>metrics.first?' · '+(metrics.chars/((metrics.end-metrics.first)/1000)).toFixed(1)+' chars/s':''}</p>}
      {messages.length>0&&<div className="rpg-conversation" role="log" aria-live="polite" aria-busy={busy}>
        {messages.map((item, index) => (
          <div className={`rpg-message ${item.role}`} key={index}>
            <p><span className="rpg-speaker terminal-sender">{item.role==='user'?'visitor@local':item.shell?'eric@local':'eric@ai'} &gt; </span>{item.role==='assistant'&&<span className="terminal-source">{item.shell?'[shell]':item.failed?'[notice]':item.generated?'[local model]':'[record]'}</span>}{item.role==='assistant'?' ':''}{item.content}{busy&&index===messages.length-1&&item.role==='assistant'&&<span className="stream-caret" aria-hidden="true">_</span>}</p>{item.role==='assistant'&&item.content&&!busy&&<AnswerCopy text={item.content} language={language}/>}
            {item.related && <a className="rpg-evidence" href={item.related.href} target={item.related.href.startsWith('#/')?undefined:'_blank'} rel="noopener noreferrer">{item.shell?'':item.generated?(language==='en'?'PROFILE REFERENCE · ':'個人資料參考 · '):(language==='en'?'SOURCE · ':'資料來源 · ')}{item.related.label} ↗</a>}
          </div>
        ))}
      </div>}
      {lastQuestion.current&&!busy&&!loading&&messages[messages.length-1]?.failed&&<button type="button" onClick={()=>{setInput(lastQuestion.current);}}>{language==='zh'?'編輯前次問題':'edit last question'}</button>}
      {latestAnswer && !busy && <div className="rpg-stamp-row"><button type="button" className={`rpg-stamp ${copied ? 'impressed' : ''}`} onClick={()=>void copyAnswer()} aria-label={t.copy}>{copied?(language==='zh'?'[+] 已複製':'[+] COPIED'):copyError?(language==='zh'?'[!] 複製失敗':'[!] COPY FAILED'):t.copy}</button><span className="sr-only" role="status">{copied?t.copied:copyError?(language==='zh'?'複製失敗，請手動選取文字。':'Clipboard unavailable. Select the text manually.'):''}</span></div>}
      {messages.length===0&&<div className="local-ai-suggestions">{t.branches.map(group=>group[0]).map(q=><button type="button" key={q} disabled={busy||loading} onClick={()=>void handleSend(q)}>{q} -&gt;</button>)}</div>}
      </div>
      {showLatest&&<button type="button" className="chat-latest" onClick={jumpLatest}>{language==='zh'?'↓ 最新回答':'↓ latest answer'}</button>}
      {inputError&&<p role="alert" className="muted chat-error">{inputError}</p>}
      <form className="rpg-input terminal-composer" onSubmit={(e) => { e.preventDefault(); void handleSend(); }}>
        <label htmlFor="ai-terminal-input" className="terminal-sender">visitor@local &gt;</label>
        <span className="shell-input-line"><input ref={field} id="ai-terminal-input" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" value={input} onChange={e=>{recall.current.index=-1;setInput(e.target.value);syncSelection();}} onSelect={syncSelection} onClick={syncSelection} onKeyUp={syncSelection} onFocus={()=>{setFocused(true);syncSelection();}} onBlur={()=>setFocused(false)} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;syncSelection();}} onKeyDown={e=>{if(composing.current||e.nativeEvent.isComposing||e.keyCode===229)return;if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.currentTarget.selectionStart===e.currentTarget.selectionEnd){const node=e.currentTarget;if(recall.current.index!==-1||node.selectionStart===node.value.length){if(recallInput(e.key==='ArrowUp'?-1:1,node))e.preventDefault();}}}} placeholder={t.placeholder} aria-label={t.placeholder} disabled={busy||loading} /><span className="shell-measure" ref={mirror} aria-hidden="true"/><span ref={caret} className="caret shell-underline" hidden={busy||loading||(focused&&selection.start!==selection.end)} aria-hidden="true">_</span></span>
        <button type="submit" disabled={!input.trim() || busy || loading}>[{t.send.toLowerCase()}]</button>
      </form>
    </section>
  );
}
