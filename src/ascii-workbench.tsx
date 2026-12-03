import {useEffect,useRef,useState} from 'react';
import type {Project} from './types.js';
type Language='en'|'zh';
const tr=(l:Language,en:string,zh:string)=>l==='zh'?zh:en;
function EightBall({language}:{language:Language}){
 const [a,setA]=useState(language==='zh'?'開發':'Build'),[b,setB]=useState(language==='zh'?'讀書':'Study'),[answer,setAnswer]=useState(''),[rolling,setRolling]=useState(false);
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
