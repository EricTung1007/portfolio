import {useEffect,useRef,useState} from 'react';
import type {ChatLanguage} from './chat-engine.js';
export type TerminalMessage={sequence:number;role:'user'|'assistant';content:string;generated?:boolean;failed?:boolean;shell?:boolean;related?:{label:string;href:string}|null};
let sequence=0;
export const nextTerminalSequence=()=>++sequence;
function AnswerCopy({text,language}:{text:string;language:ChatLanguage}){const [state,setState]=useState('');const timer=useRef(0);useEffect(()=>()=>clearTimeout(timer.current),[]);return <button className="answer-copy" type="button" aria-label={language==='zh'?'複製此回答':'Copy this answer'} onClick={async()=>{try{await navigator.clipboard.writeText(text);setState('[+]');}catch{setState('[!]');}clearTimeout(timer.current);timer.current=window.setTimeout(()=>setState(''),1600);}}>{state||(language==='zh'?'[複製]':'[copy]')}</button>;}

export function TerminalAIMessage({item,language,streaming}:{item:TerminalMessage;language:ChatLanguage;streaming:boolean}){
 return <div className={`rpg-message ${item.role}`}>
  <p><span className="rpg-speaker terminal-sender">{item.role==='user'?'visitor@local':item.shell?'eric@local':'eric@ai'} &gt; </span>{item.role==='assistant'&&<span className="terminal-source">{item.shell?'[shell]':item.failed?'[notice]':item.generated?'[local model]':'[record]'}</span>}{item.role==='assistant'?' ':''}{item.content}{streaming&&<span className="stream-caret" aria-hidden="true">_</span>}</p>
  {item.role==='assistant'&&item.content&&!streaming&&<AnswerCopy text={item.content} language={language}/>}
  {item.related&&<a className="rpg-evidence" href={item.related.href} target={item.related.href.startsWith('#/')?undefined:'_blank'} rel="noopener noreferrer">{item.shell?'':item.generated?(language==='en'?'PROFILE REFERENCE · ':'個人資料參考 · '):(language==='en'?'SOURCE · ':'資料來源 · ')}{item.related.label} ↗</a>}
 </div>;
}
