import { useEffect, useRef, useState } from 'react';
import { useWebLLM } from '../hooks.js';
import type { ChatLanguage } from '../chat-engine.js';
import { answerFromVerifiedProfile, unknownDeskAnswer } from '../desk-answers.js';
import { getEvidenceLink } from '../archive.js';
import { inspectBrowserCapability, chooseBrowserModel, type BrowserCapability, type BrowserModelTier } from '../browser-capability.js';

interface MessageItem { role: 'user' | 'assistant'; content: string; related?: { label:string; href:string } | null; }

const COPY = {
  en: {
    desk: 'INFORMATION DESK', title: 'Ask about Eric',
    intro: "The desk answers verified facts instantly. Extended local AI is optional for unusual questions.",
    init: 'START LOCAL AI', loading: 'Awakening the local model', ready: 'ARCHIVIST ONLINE', idle: 'DORMANT',
    resume: 'VIEW RESUME', model: 'Optional Qwen3.5 0.8B · Browser WebGPU',
    note: 'Answers are grounded in the CV text extracted at build time plus maintained profile data. Updating CV.pdf and rebuilding refreshes the reference.',
    placeholder: 'Ask the archivist...', send: 'SEND', retry: 'TRY AGAIN',
    topics: ['Background', 'Engineering', 'Research', 'Contact'],
    branches: [['Who is Eric?', 'What is his education?', 'What is his experience?'],['What AI projects has Eric built?', 'What can he build?', 'What skills does he have?'],['What has he published?', 'What is Minerva’s Den?', 'What is RAG?'],['How can I contact Eric?', 'Where is Eric’s CV?', 'Where is his GitHub?']],
    unknown: 'No published evidence is available for that detail.',
    copy: 'STAMP & COPY', copied: 'COPIED TO CLIPBOARD',
  },
  zh: {
    desk: '個人資訊台', title: '關於 Eric',
    intro: '資訊台會立即回答已確認的履歷內容，延伸本地 AI 為選用功能。',
    init: '啟動本地 AI', loading: '正在啟動本地模型', ready: '檔案管理員已上線', idle: '尚未啟動',
    resume: '查看履歷', model: '可選用 Qwen3.5 0.8B · 瀏覽器 WebGPU',
    note: '回答依據建置時從 CV.pdf 擷取的文字及個人資料，更新履歷並重新建置後即可同步。',
    placeholder: '向檔案管理員提問…', send: '送出', retry: '重試',
    topics: ['個人背景', '工程專案', '研究成果', '聯絡方式'],
    branches: [['Eric 是誰？', 'Eric 的學歷？', 'Eric 有哪些工作經歷？'],['Eric 做過哪些 AI 專案？', 'Eric 能開發什麼？', 'Eric 有哪些技術能力？'],['Eric 發表過哪些論文？', '什麼是 Minerva’s Den？', '什麼是 RAG？'],['如何聯絡 Eric？', 'Eric 的履歷在哪裡？', 'Eric 的 GitHub？']],
    unknown: '公開資料中沒有這項資訊。',
    copy: '蓋章並複製', copied: '已複製至剪貼簿',
  },
} as const;

export function ChatPanel({ onGenerationStart, onGenerationEnd, onAnswer, language, onStateChange, onStreamDelta }: {
  onGenerationStart: () => void; onGenerationEnd: () => void; onAnswer?: (answer:string) => void; language: ChatLanguage; onStateChange?: (state:'idle'|'loading'|'thinking'|'ready'|'error')=>void; onStreamDelta?: (text:string)=>void;
}) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [topicBranch, setTopicBranch] = useState<number|null>(null);
  const [tier, setTier] = useState<BrowserModelTier>('small');
  const [capability, setCapability] = useState<BrowserCapability | null>(null);
  const { status, progress, progressText, error, initialize, generate } = useWebLLM();
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { onStateChange?.(status === 'generating' ? 'thinking' : status === 'downloading' ? 'loading' : status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'idle'); }, [status,onStateChange]);
  const busy = status === 'generating';
  const active = status === 'ready' || busy;
  const t = COPY[language];
  const latestAnswer = [...messages].reverse().find((m) => m.role === 'assistant' && m.content)?.content ?? '';
  useEffect(() => {
    void inspectBrowserCapability().then(setCapability);
  }, []);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleInit = () => {
    if (!capability) return;
    const modelId = chooseBrowserModel(tier, capability);
    if (!modelId) return;
    void initialize(modelId);
  };
  const handleSend = async (question = input) => {
    const q = question.trim();
    if (!q || busy) return;
    const verified = answerFromVerifiedProfile(q, language);
    if (verified || !active) {
      setInput('');
      setCopied(false);
      const response = verified ?? unknownDeskAnswer(language);
      onAnswer?.(response);
      setMessages(items => [...items, { role: 'user', content: q },
        { role: 'assistant', content: response, related: verified ? getEvidenceLink(q) : null }]);
      return;
    }
    setInput('');
    setCopied(false);
    setMessages(items => [...items, { role: 'user', content: q }, { role: 'assistant', content: '' }]);
    onGenerationStart();
    try {
      let complete = '';
      await generate(q, token => {
        complete += token;
        setMessages(items => {
          const updated = [...items], index = updated.length - 1;
          if (updated[index]?.role === 'assistant')
            updated[index] = { role: 'assistant', content: updated[index].content + token };
          return updated;
        });
      }, language, onStreamDelta);
      if (complete) onAnswer?.(complete);
    } catch {
      // Do not leave an empty or partial, misleading response after a runtime error.
      const fallback = unknownDeskAnswer(language);
      setMessages(items => {
        const updated = [...items], index = updated.length - 1;
        if (updated[index]?.role === 'assistant')
          updated[index] = { role: 'assistant', content: fallback };
        return updated;
      });
      onAnswer?.(fallback);
    } finally { onGenerationEnd(); }
  };

  return (
    <section className="rpg-panel" aria-label={t.desk}>
      {busy&&<div className="rpg-panel-header"><span className="rpg-status">{language === 'zh' ? '正在查詢…' : 'SEARCHING…'}</span></div>}
      <div className="rpg-npc">
        <span className="ascii-npc-mark" aria-hidden="true">[::]</span>
        <div><h2>{t.title}</h2></div>
      </div>
      <div className="rpg-conversation" ref={scrollRef} aria-live="polite">
        {messages.map((item, index) => (
          <div className={`rpg-message ${item.role}`} key={index}>
            <span className="rpg-speaker">{item.role === 'user' ? (language === 'en' ? 'VISITOR' : '訪客') : (language === 'en' ? 'ARCHIVIST' : '檔案管理員')}</span>
            <p>{item.content || (busy && index === messages.length - 1 ? '…' : '')}</p>
            {item.related && <a className="rpg-evidence" href={item.related.href} target="_blank" rel="noopener noreferrer">{language==='en'?'RELATED RECORD':'相關文件'} · {item.related.label} ↗</a>}
          </div>
        ))}
      </div>
      {latestAnswer && <div className="rpg-stamp-row"><button type="button" className={`rpg-stamp ${copied ? 'impressed' : ''}`} onClick={() => { if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(latestAnswer).then(() => setCopied(true)).catch(() => setCopied(false)); }} aria-label={t.copy} aria-live="polite" aria-pressed={copied}>{copied ? t.copied : t.copy}</button></div>}
      {!active && (
        <div className="rpg-init">
          {status === 'downloading' ? (
            <><p>{progressText || t.loading} {progress ? `${progress}%` : ''}</p>
              <div className="rpg-progress"><span style={{ width: `${progress}%` }} /></div></>
          ) : (
            <>
              <div className="rpg-model-selection">
                <label htmlFor="desk-model-tier">{language === 'zh' ? '模型' : 'Model'}</label>
                <select id="desk-model-tier" value={tier} onChange={e => setTier(e.target.value as BrowserModelTier)}>
                  <option value="small">Qwen3.5 0.8B · {language === 'zh' ? '建議 · 約 1.63 GB VRAM' : 'recommended · ~1.63 GB VRAM'}</option>
                  <option value="lite">SmolLM2 360M · {language === 'zh' ? '舊版輕量 · 約 376 MB' : 'legacy lite · ~376 MB'}</option>
                  <option value="enhanced">Qwen3.5 2B · {language === 'zh' ? '進階 · 約 2.25 GB VRAM' : 'enhanced · ~2.25 GB VRAM'}</option>
                </select>
              </div>
              <button type="button" className="rpg-primary" onClick={handleInit}
                disabled={!capability?.gpuAvailable}>
                {status === 'error' ? t.retry : t.init}
              </button>
            </>
          )}
          {status === 'error' && <p role="alert">{error}</p>}
          <small>{language === 'zh'
            ? (!capability ? '正在檢查 WebGPU…' : !capability.gpuAvailable ? '此瀏覽器不支援 WebGPU' : '在本機執行 · 需下載模型')
            : (!capability ? 'Checking WebGPU…' : !capability.gpuAvailable ? 'WebGPU unavailable' : 'Runs on your device · download required')}</small>
        </div>
      )}
      {topicBranch !== null && <button type="button" className="rpg-branch-back" onClick={()=>setTopicBranch(null)}>{language==='en'?'← BACK TO TOPICS':'← 返回主題'}</button>}
      <div className="rpg-actions">
        {topicBranch===null ? t.topics.map((topic, i) => (
          <button className="rpg-choice" type="button" key={topic}
            onClick={() => setTopicBranch(i)} disabled={busy}>
            <span>{String(i + 1).padStart(2, '0')}</span> {topic}
          </button>
        )) : t.branches[topicBranch].map((topic,i)=>(
          <button className="rpg-choice" type="button" key={topic} disabled={busy}
            onClick={()=>{void handleSend(topic);}}>
            <span>{String(i + 1).padStart(2,'0')}</span> {topic}
          </button>
        ))}
      </div>
      <form className="rpg-input" onSubmit={(e) => { e.preventDefault(); void handleSend(); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.placeholder} aria-label={t.placeholder} disabled={busy} />
        <button type="submit" disabled={!input.trim() || busy}>{t.send}</button>
      </form>
    </section>
  );
}
