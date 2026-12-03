import { useEffect, useRef, useState } from 'react';
import { useWebLLM } from '../hooks.js';
import type { ChatLanguage } from '../chat-engine.js';
import { answerFromVerifiedProfile } from '../desk-answers.js';
import { knowledge } from '../data.js';
import {bytes,QUESTION_BYTES,MAX_HISTORY_MESSAGES} from '../chat-context.js';
import { LFM3_MODEL_ID, getPlatformFlavor, recommendedTier, isMobilePlatform } from '../browser-capability.js';
function getEvidenceLink(q:string,language:ChatLanguage){if(/github|code|project|rag|ai|llm|專案|程式|系統/i.test(q))return {label:language==='zh'?'作品集':'Project portfolio',href:'#/portfolio'};if(/research|publication|paper|研究|論文|發表/i.test(q))return {label:language==='zh'?'研究成果／ORCID':'Research / ORCID',href:knowledge.profile.contact.orcid??knowledge.profile.contact.github};return {label:language==='zh'?'中文履歷':'CV.pdf',href:import.meta.env.BASE_URL+(language==='zh'?'CV_zh_TW.pdf':'CV.pdf')};}
import { inspectBrowserCapability, chooseBrowserModel, type BrowserCapability, type BrowserModelTier } from '../browser-capability.js';

interface MessageItem { role: 'user' | 'assistant'; content: string; generated?:boolean; failed?:boolean; related?: { label:string; href:string } | null; }

const COPY = {
  en: {
    desk: 'LOCAL AI', title: 'Ask about Eric',
    intro: "Verified profile answers work without a model. Load a local model for open-ended questions.",
    init: 'START LOCAL AI', loading: 'Loading model', ready: 'MODEL READY', idle: 'NOT LOADED',
    resume: 'VIEW RESUME', model: 'LFM3 1.7B · Browser WebGPU',
    note: 'Answers are grounded in the CV text extracted at build time plus maintained profile data. Updating CV.pdf and rebuilding refreshes the reference.',
    placeholder: 'Ask about Eric...', send: 'SEND', retry: 'TRY AGAIN',
    topics: ['Background', 'Engineering', 'Research', 'Contact'],
    branches: [['Who is Eric?', 'What is his education?', 'What is his experience?'],['What AI projects has Eric built?', 'What can he build?', 'What skills does he have?'],['What has he published?', 'What is Minerva’s Den?', 'What is RAG?'],['How can I contact Eric?', 'Where is Eric’s CV?', 'Where is his GitHub?']],
    unknown: 'No published evidence is available for that detail.',
    copy: 'COPY ANSWER', copied: 'COPIED TO CLIPBOARD',
  },
  zh: {
    desk: '本地 AI', title: '關於 Eric',
    intro: '無需模型即可查詢已確認的履歷內容。載入本地模型後可回答開放式問題。',
    init: '啟動本地 AI', loading: '正在啟動本地模型', ready: '模型就緒', idle: '尚未啟動',
    resume: '查看履歷', model: 'LFM3 1.7B · 瀏覽器 WebGPU',
    note: '回答依據建置時從 CV.pdf 擷取的文字及個人資料，更新履歷並重新建置後即可同步。',
    placeholder: '詢問關於 Eric 的問題…', send: '送出', retry: '重試',
    topics: ['個人背景', '工程專案', '研究成果', '聯絡方式'],
    branches: [['Eric 是誰？', 'Eric 的學歷？', 'Eric 有哪些工作經歷？'],['Eric 做過哪些 AI 專案？', 'Eric 能開發什麼？', 'Eric 有哪些技術能力？'],['Eric 發表過哪些論文？', '什麼是 Minerva’s Den？', '什麼是 RAG？'],['如何聯絡 Eric？', 'Eric 的履歷在哪裡？', 'Eric 的 GitHub？']],
    unknown: '公開資料中沒有這項資訊。',
    copy: '複製回答', copied: '已複製至剪貼簿',
  },
} as const;

export function ChatPanel({ onGenerationStart, onGenerationEnd, onAnswer, language, onStateChange, onStreamDelta }: {
  onGenerationStart: () => void; onGenerationEnd: () => void; onAnswer?: (answer:string) => void; language: ChatLanguage; onStateChange?: (state:'idle'|'loading'|'thinking'|'ready'|'error')=>void; onStreamDelta?: (text:string)=>void;
}) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [inputError,setInputError]=useState('');
  const [cached,setCached]=useState<boolean|null>(null);

  const mobile=isMobilePlatform();
  const [tier, setTier] = useState<BrowserModelTier>(()=>recommendedTier(getPlatformFlavor()));
  const [previousInterrupted,setPreviousInterrupted]=useState(()=>{try{return sessionStorage.getItem('portfolio-model-loading')==='1';}catch{return false;}});
  const [capability, setCapability] = useState<BrowserCapability | null>(null);
  const { status, progress, progressText, error, initialize, generate, unload } = useWebLLM();
  const scrollRef = useRef<HTMLDivElement>(null);
  const followLatest=useRef(true);
  const [showLatest,setShowLatest]=useState(false);
  const [settingsOpen,setSettingsOpen]=useState(true);
  const jumpLatest=()=>{const el=scrollRef.current;if(el)el.scrollTop=el.scrollHeight;followLatest.current=true;setShowLatest(false);};
  useEffect(() => { onStateChange?.(status === 'generating' ? 'thinking' : status === 'downloading' ? 'loading' : status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'idle'); }, [status,onStateChange]);
  const busy = status === 'generating';
  const loading=status==='downloading';
  const canLoad=capability?!!chooseBrowserModel(tier,capability):false;
  const active = status === 'ready' || busy;
  const t = COPY[language];
  const latestAnswer = [...messages].reverse().find((m) => m.role === 'assistant' && m.content)?.content ?? '';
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
  useEffect(()=>{if(active)setSettingsOpen(false);if(active||status==='error'){try{sessionStorage.removeItem('portfolio-model-loading');}catch{}if(active)setPreviousInterrupted(false);}},[active,status]);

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
    if (!q || busy || loading) return;
    if(bytes(q)>QUESTION_BYTES){setInputError(language==='zh'?'問題過長，請分段提問。':'Question too long for the local context. Split it into shorter questions.');return;}
    setInputError('');followLatest.current=true;setShowLatest(false);
    const verified = answerFromVerifiedProfile(q, language);
    const privateDetail=/\b(gender|sex|pronouns?|birthday|birth date|marital status|how old)\b|性別|生日|年齡|婚姻/i.test(q);
    if (!active || (privateDetail&&verified)) {
      setInput('');
      setCopied(false);
      const response = verified ?? (language==='zh'?'載入本地 AI 後即可分析這個問題。你也可以直接查看作品與履歷。':'Load the local model to discuss this question, or browse the portfolio and CV.');
      onAnswer?.(response);
      setMessages(items => [...items, { role: 'user' as const, content: q },
        { role: 'assistant' as const, content: response, failed:!verified, related: verified ? getEvidenceLink(q,language) : null }].slice(-MAX_HISTORY_MESSAGES));
      return;
    }
    setInput('');
    setCopied(false);
    setMessages(items => [...items, { role: 'user' as const, content: q }, { role: 'assistant' as const, content: '', generated:true, related:getEvidenceLink(q,language) }].slice(-MAX_HISTORY_MESSAGES));
    onGenerationStart();
    try {
      let complete = '';
      await generate(q, token => {
        complete += token;
        setMessages(items => {
          const updated = [...items], index = updated.length - 1;
          if (updated[index]?.role === 'assistant')
            updated[index] = { ...updated[index], content: updated[index].content + token };
          return updated;
        });
      }, language, onStreamDelta,messages);
      if (complete) onAnswer?.(complete);else setMessages(items=>items.map((item,i)=>i===items.length-1?{...item,content:language==='zh'?'模型未輸出文字，請重新提問。':'The model returned no visible text. Try another question.'}:item));
    } catch {
      // Do not leave an empty or partial, misleading response after a runtime error.
      const fallback = language==='zh'?'模型生成失敗。請重新載入模型或查閱履歷。':'Model generation failed. Reload the model or consult the CV.';
      setMessages(items => {
        const updated = [...items], index = updated.length - 1;
        if (updated[index]?.role === 'assistant')
          updated[index] = { ...updated[index], content: fallback, failed:true };
        return updated;
      });
      onAnswer?.(fallback);
    } finally { onGenerationEnd(); }
  };

  return (
    <section className="rpg-panel" aria-label={t.desk}>
      <div className="chat-toolbar">
        <span className="chat-toolbar-label"><span aria-hidden="true">{busy?'[~]':active?'[+]':'[ ]'}</span> {busy?(language==='zh'?'生成中':'generating'):active?(language==='zh'?'本地模型就緒':'local model ready'):(language==='zh'?'公開資料查詢':'profile records')}</span>
        <button type="button" aria-expanded={settingsOpen} aria-controls="chat-settings" onClick={()=>{setSettingsOpen(v=>!v);if(!settingsOpen){followLatest.current=false;requestAnimationFrame(()=>{if(scrollRef.current)scrollRef.current.scrollTop=0;});}}}>{settingsOpen?'[-]':'[+]'} {language==='zh'?'模型':'model'}</button>
      </div>
      <div className="chat-scroll" ref={scrollRef} onScroll={e=>{const el=e.currentTarget;const near=el.scrollHeight-el.scrollTop-el.clientHeight<90;followLatest.current=near;setShowLatest(!near);}} aria-label={language==='zh'?'對話與模型設定':'Conversation and model settings'} tabIndex={0}>
      <div id="chat-settings" hidden={!settingsOpen}>
      <p className="local-ai-intro">{t.intro}</p>
      {!active && (
        <div className="rpg-init">
          {status === 'downloading' ? (
            <><p>{language==='zh'?t.loading:(progressText || t.loading)} {progress ? `${progress}%` : ''}</p>{language==='zh'&&progressText&&<details><summary>技術資訊（原文）</summary><small lang="en">{progressText}</small></details>}
              <div className="rpg-progress"><span style={{ width: `${progress}%` }} /></div></>
          ) : (
            <>
              {mobile&&<small>{language==='zh'?'行動裝置優先使用 Qwen 0.5B。較大的模型可能使瀏覽器因記憶體不足而重新載入。':'Mobile devices default to Qwen 0.5B. Larger models may cause the browser to reload under memory pressure.'}</small>}
              {previousInterrupted&&<small role="status">{language==='zh'?'上次載入可能遭中斷，建議選擇輕量模型。':'Previous loading may have been interrupted. Try a lightweight model.'}</small>}
              <div className="rpg-model-selection">
                <label htmlFor="desk-model-tier">{language === 'zh' ? '模型' : 'Model'}</label>
                <select id="desk-model-tier" value={tier} onChange={e => setTier(e.target.value as BrowserModelTier)}>
                  <option value="small">LFM3 1.7B Q6 · {language==='zh'?'實驗性 · 約 1.46 GB 下載':'experimental · ~1.46 GB download'}</option>
                  <option value="mobile">Qwen2.5 0.5B Q4 · {language==='zh'?'行動裝置建議 / 支援中文':'mobile / multilingual'}</option>
                  <option value="lite">SmolLM2 360M · {language==='zh'?'相容性備援':'compatibility fallback'}</option>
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
      {active&&<div className="model-session"><span>{language==='zh'?'本地模型 · 4K 滑動上下文':'Local model · 4K rolling context'}</span><button type="button" disabled={busy} onClick={()=>{setMessages([]);setCopied(false);}}>{language==='zh'?'清除對話':'clear chat'}</button><button type="button" onClick={()=>{setSettingsOpen(true);void unload();}} disabled={busy}>{language==='zh'?'釋放模型':'unload'}</button></div>}
      {active&&<small className="model-generated-note">{language==='zh'?'回答由本地模型生成，請以履歷與來源為準。':'Responses are generated on-device; verify details against the CV and sources.'}</small>}
      </div>
      {messages.length>0&&<div className="rpg-conversation" aria-live="polite">
        {messages.map((item, index) => (
          <div className={`rpg-message ${item.role}`} key={index}>
            <span className="rpg-speaker">{item.role === 'user' ? (language==='zh'?'$ 你':'$ you') : item.generated?'› AI':(language==='zh'?'› 公開資料':'› record')}</span>
            <p>{item.content || (busy && index === messages.length - 1 ? '…' : '')}</p>
            {item.related && <a className="rpg-evidence" href={item.related.href} target="_blank" rel="noopener noreferrer">{language==='en'?'RELATED RECORD':'相關文件'} · {item.related.label} ↗</a>}
          </div>
        ))}
      </div>}
      {latestAnswer && <div className="rpg-stamp-row"><button type="button" className={`rpg-stamp ${copied ? 'impressed' : ''}`} onClick={() => { if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(latestAnswer).then(() => setCopied(true)).catch(() => setCopied(false)); }} aria-label={t.copy} aria-live="polite" aria-pressed={copied}>{copied ? t.copied : t.copy}</button></div>}
      {messages.length===0&&<div className="local-ai-suggestions">{t.branches.map(group=>group[0]).map(q=><button type="button" key={q} disabled={busy||loading} onClick={()=>void handleSend(q)}>{q} -&gt;</button>)}</div>}
      </div>
      {showLatest&&<button type="button" className="chat-latest" onClick={jumpLatest}>{language==='zh'?'↓ 最新回答':'↓ latest answer'}</button>}
      {inputError&&<p role="alert" className="muted chat-error">{inputError}</p>}
      <form className="rpg-input" onSubmit={(e) => { e.preventDefault(); void handleSend(); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.placeholder} aria-label={t.placeholder} disabled={busy||loading} />
        <button type="submit" disabled={!input.trim() || busy || loading}>{t.send}</button>
      </form>
    </section>
  );
}
