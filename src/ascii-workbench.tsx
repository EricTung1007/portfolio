import {useEffect,useRef,useState} from 'react';
import {knowledge} from './data.js';
import type {Project} from './types.js';
type Language='en'|'zh';
const tr=(l:Language,en:string,zh:string)=>l==='zh'?zh:en;
const tabs=['care','code','research'] as const;
type Domain=typeof tabs[number];
const art:Record<Domain,string[]>={
 care:[
 '          .--------------------.',
 '          |  N T U / N U R S E |',
 '          +--------------------+',
 '            |       +       |',
 '            |      +++      |',
 '            |       +       |',
 '  ______/\\__|__/\\___________|______',
 '            | /  \\   /\\     |',
 '            |/    \\_/  \\____|',
 '          [ HUMAN / SYSTEM ]',
 ],
 code:[
 '    +-------+    +-------+',
 '    | QUERY |--->| INDEX |',
 '    +---+---+    +---+---+',
 '        |            |',
 '       { }         [::]',
 '        |            |',
 '    +---v------------v---+',
 '    |     LOCAL LLM      |',
 '    +---------+----------+',
 '           >_ OUTPUT',
 ],
 research:[
 '       +------------------+',
 '       |  HYPOTHESIS  [?] |',
 '       +--------+---------+',
 '                |',
 '          .-----v-----.',
 '          | A/B STUDY |',
 '          +--+-----+--+',
 '             |     |',
 '            [A]   [B]',
 '             +--+--+',
 '                v',
 '           [ EVIDENCE ]',
 ],
};
export function IdentityWorkbench({language,navigate}:{language:Language;navigate:(v:'chat'|'desktop'|'department'|'weekly')=>void}){
 const [active,setActive]=useState<Domain>('care'),[trace,setTrace]=useState(0),[point,setPoint]=useState({x:.5,y:.5});
 const [hover,setHover]=useState<Domain|null>(null);
 const mode=hover??active;
 const info={
 care:{heading:tr(language,'Clinical practice → usable systems','臨床實務 → 可用的系統'),body:tr(language,'NTU nursing · Registered nurse · Prenatal education and long-term care tools','台大護理 · 護理師 · 產前衛教與長照工具'),link:tr(language,'Explore clinical projects','探索臨床專案'),id:'project-1'},
 code:{heading:tr(language,'Local inference → reliable software','本地推論 → 可靠軟體'),body:tr(language,'Backend engineering, on-device AI, retrieval and native iOS development.','後端工程、裝置端 AI、檢索與原生 iOS 開發。'),link:tr(language,'Explore engineering projects','探索工程專案'),id:'projects'},
 research:{heading:tr(language,'Questions → published evidence','研究問題 → 發表成果'),body:tr(language,'Nursing education research and evidence-based evaluation of AI-generated literature reviews.','護理教育研究與 AI 生成文獻回顧的實證評估。'),link:tr(language,'Read publication','查看研究成果'),id:'research'}
 }[mode];
 const [playing,setPlaying]=useState(true);
 useEffect(()=>{if(!playing||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const timer=window.setInterval(()=>setTrace(t=>(t+1)%12),170);return()=>clearInterval(timer);},[playing]);
 return <section className="identity-board" aria-label={tr(language,'Explore Eric’s background','探索 Eric 的背景')}>
 <div className="workbench-top"><span>+-- E.T. / FIELD INTERFACE</span><span>{tr(language,'03 CHANNELS','03 個頻道')} --+</span></div>
 <div className="identity-tabs" role="group" aria-label={tr(language,'Select a field','選擇領域')}>{tabs.map((tab,i)=><button key={tab} aria-pressed={active===tab} onPointerEnter={()=>setHover(tab)} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(tab)} onBlur={()=>setHover(null)} onClick={()=>{setActive(tab);setTrace(0);}}>{active===tab?'[x]':'[ ]'} {String(i+1).padStart(2,'0')} {tr(language,tab.toUpperCase(),['護理','工程','研究'][i])}</button>)}</div>
 <div className="identity-graphic" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setPoint({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height});}} onPointerLeave={()=>setPoint({x:.5,y:.5})}>
 <div className="identity-dotfield" aria-hidden="true">{Array.from({length:100},(_,i)=><span key={i} style={{opacity:Math.max(.06,.44-Math.hypot(i%20/20-point.x,Math.floor(i/20)/5-point.y)*.8)}}>{i%11===0?'+':'.'}</span>)}</div>
 <pre aria-hidden="true" className="identity-art">{art[mode].map((line,i)=><span key={i} className={i===trace?'identity-trace':''}>{line+'\n'}</span>)}</pre>
 <div className="identity-monitor"><span>{tr(language,'SIGNAL PATH','訊號路徑')}</span><span aria-hidden="true">{Array.from({length:12},(_,i)=>i===trace?'#':i<trace?'+':'.').join('')}</span><button onClick={()=>setPlaying(v=>!v)} aria-pressed={!playing}>{playing?'[||]':'[>]'} {playing?tr(language,'Hold','暫停'):tr(language,'Run','播放')}</button></div>
 </div>
 <div className="identity-info" key={mode}><strong>{info.heading}</strong><p>{info.body}</p><a href={'#/'+ 'portfolio'} onClick={e=>{e.preventDefault();document.getElementById(info.id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>{info.link} -&gt;</a></div>
 <div className="identity-actions"><button onClick={()=>navigate('chat')}>{tr(language,'[>_] TALK TO LOCAL AI','[>_] 與本地 AI 對話')}</button><button onClick={()=>navigate('desktop')}>{tr(language,'[::] EXPLORE DESK','[::] 探索工作台')}</button><button onClick={()=>navigate('department')}>{tr(language,'[?!] PLAY CASE 0451','[?!] 玩案件 0451')}</button></div>
 </section>;
}
function EightBall({language}:{language:Language}){
 const [a,setA]=useState('Build'),[b,setB]=useState('Study'),[answer,setAnswer]=useState(''),[rolling,setRolling]=useState(false);
 const timeout=useRef<number|undefined>();
 useEffect(()=>()=>window.clearTimeout(timeout.current),[]);
 const roll=()=>{if(!a.trim()||!b.trim()||rolling)return;setRolling(true);setAnswer('');const options=[a.trim(),b.trim()];timeout.current=window.setTimeout(()=>{const random=new Uint32Array(1);crypto.getRandomValues(random);setAnswer(options[random[0]%2]);setRolling(false);},matchMedia('(prefers-reduced-motion: reduce)').matches?0:420);};
 return <div className="mini-eight"><button type="button" className={'eight-art '+(rolling?'eight-rolling':'')} onClick={roll} disabled={rolling||!a.trim()||!b.trim()} aria-label={tr(language,'Shake to pick one option','搖動八號球選擇選項')}><pre aria-hidden="true">{'     .-""""-.\n   .:########:.\n  /### .--. ###\\\n |#### ( 8) ####|\n  \\### \`--\' ###/\n   \':########:\'\n     \`------\''}</pre><span>{rolling?'[ ... ]':tr(language,'[ SHAKE ]','[ 搖動 ]')}</span></button><div className="mini-inputs"><label>A <input maxLength={32} value={a} onChange={e=>{setA(e.target.value);setAnswer('');}}/></label><label>B <input maxLength={32} value={b} onChange={e=>{setB(e.target.value);setAnswer('');}}/></label><output className="mini-output" aria-live="polite">{rolling?tr(language,'Selecting…','選擇中…'):answer?'[ OK ] '+answer:tr(language,'Set two choices, then shake.','設定兩個選項，搖動球體。')}</output><small>{tr(language,'Random-choice demo; the iOS app includes additional decision methods.','隨機選擇展示；iOS App 另有其他決策方式。')}</small></div></div>;
}
const examples=[
 {en:'Where does the knowledge come from?',zh:'知識從哪裡來？',key:'PDF',answer:'Official Taiwanese maternal-health PDFs',zhAnswer:'台灣官方孕產婦健康 PDF'},
 {en:'How is information retrieved?',zh:'如何檢索資料？',key:'FAISS',answer:'FAISS vector retrieval (RAG)',zhAnswer:'FAISS 向量檢索（RAG）'},
 {en:'Where does the model run?',zh:'模型在哪裡執行？',key:'LOCAL',answer:'Locally hosted model via LM Studio',zhAnswer:'透過 LM Studio 本地執行模型'}
];
function Retrieval({language}:{language:Language}){
 const [selected,setSelected]=useState(0),[step,setStep]=useState(-1);
 const timer=useRef<number|undefined>();
 useEffect(()=>()=>window.clearInterval(timer.current),[]);
 const run=(i:number)=>{window.clearInterval(timer.current);setSelected(i);if(matchMedia('(prefers-reduced-motion: reduce)').matches){setStep(3);return;}setStep(0);let s=0;timer.current=window.setInterval(()=>{s++;setStep(s);if(s===3)window.clearInterval(timer.current);},260);};
 return <div className="mini-rag"><div className="mini-questions">{examples.map((e,i)=><button key={e.key} onClick={()=>run(i)} aria-pressed={selected===i&&step>=0}>{selected===i&&step>=0?'[x]':'[ ]'} {language==='zh'?e.zh:e.en}</button>)}</div><div className="rag-chain" aria-label={tr(language,'Retrieval demonstration','檢索展示')}>{['QUERY','INDEX','SOURCE','ANSWER'].map((n,i)=><div className={'rag-node '+(step>=i?'rag-done':'')} key={n}><pre aria-hidden="true">{i===0?'[ ? ]':i===1?'[:::]':i===2?'[===]':'[ > ]'}</pre><span>{n}</span>{i<3&&<span aria-hidden="true" className="rag-arrow">-&gt;</span>}</div>)}</div><output className="mini-output" aria-live="polite">{step===3?'[ OK / '+examples[selected].key+' ] '+(language==='zh'?examples[selected].zhAnswer:examples[selected].answer):step>=0?tr(language,'Tracing the retrieval path…','正在追蹤檢索路徑…'):tr(language,'Choose a question to trace its source.','選擇問題，查看來源路徑。')}</output><small>{tr(language,'Illustrative retrieval over documented project facts, not a clinical chatbot.','依已記錄的專案事實展示檢索流程，非臨床問答機器人。')}</small></div>;
}
function CareLedger({language}:{language:Language}){
 const [done,setDone]=useState<boolean[]>([false,false,false]);
 const names=[tr(language,'Review resident record','檢視住民紀錄'),tr(language,'Open vital signs record','開啟生命徵象紀錄'),tr(language,'Complete sample note','完成範例紀錄')],n=done.filter(Boolean).length;
 return <div className="mini-care"><div className="mini-care-header"><span>RESIDENT / DEMO-001</span><span>{n}/3 [ {'#'.repeat(n)+'-'.repeat(3-n)} ]</span></div>{names.map((name,i)=><button key={i} className="care-task" aria-pressed={done[i]} onClick={()=>setDone(old=>old.map((v,j)=>j===i?!v:v))}><span>{done[i]?'[x]':'[ ]'}</span> {name}<span>{done[i]?'OK':'...'}</span></button>)}<div className="mini-care-footer"><output aria-live="polite">{n===3?tr(language,'[ OK ] Demo workflow complete','[ OK ] 範例流程完成'):tr(language,'Sample workflow / no patient data','範例流程 / 不含病患資料')}</output><button onClick={()=>setDone([false,false,false])}>[ RESET ]</button></div></div>;
}
export function ProjectWorkbench({project,language}:{project:Project;language:Language}){
 const kind=/eight ball/i.test(project.title)?'eight':/prenatal/i.test(project.title)?'rag':/long.term care/i.test(project.title)?'care':null;
 if(!kind)return null;
 return <div className="project-workbench"><div className="workbench-top"><span>+-- {tr(language,'INTERACTIVE SPECIMEN','互動樣本')}</span><span>{kind==='eight'?'01 / DECIDE':kind==='rag'?'02 / RETRIEVE':'03 / RECORD'} --+</span></div>{kind==='eight'?<EightBall language={language}/>:kind==='rag'?<Retrieval language={language}/>:<CareLedger language={language}/>}</div>;
}
export function SiteFeedback({language}:{language:Language}){
 const [label,setLabel]=useState(''),[kind,setKind]=useState<'focus'|'input'>('focus'),[serial,setSerial]=useState(0);
 useEffect(()=>{
 const selector='button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[role="button"]';
 let timer:number|undefined;
 function handle(e:Event){const element=e.target instanceof Element?e.target.closest(selector):null;if(!(element instanceof HTMLElement)||element.closest('.site-feedback'))return;
 const name=element.getAttribute('aria-label')||element.getAttribute('title')||element.textContent?.replace(/\s+/g,' ').trim()||element.getAttribute('placeholder')||'CONTROL';
 setLabel(name.slice(0,54));setKind(e.type==='click'?'input':'focus');setSerial(s=>s+1);window.clearTimeout(timer);timer=window.setTimeout(()=>setLabel(''),e.type==='click'?950:600);}
 document.addEventListener('click',handle,true);document.addEventListener('focusin',handle,true);
 return()=>{window.clearTimeout(timer);document.removeEventListener('click',handle,true);document.removeEventListener('focusin',handle,true);};
 },[]);
 return <div className={'site-feedback '+(label?'site-feedback-visible':'')} aria-hidden="true" key={serial}><span>{kind==='input'?tr(language,'INPUT','操作'):tr(language,'FOCUS','焦點')}</span><span>[ {label||'...'} ]</span></div>;
}
