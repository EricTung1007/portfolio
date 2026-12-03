import {useEffect,useRef,useState} from 'react';
import {shellWords} from './virtual-shell.js';
import {discover} from './visitor-memory.js';
import {shellCommand,applyShellEffect,type ShellResult} from './easter-eggs.js';
export function FooterPrompt({lang}:{lang:'en'|'zh'}){
 const [open,setOpen]=useState(false),[input,setInput]=useState(''),[output,setOutput]=useState<ShellResult|null>(null);
 const field=useRef<HTMLInputElement>(null),toggle=useRef<HTMLButtonElement>(null);
 const zh=lang==='zh',commands=useRef<string[]>([]),historyIndex=useRef(0),draft=useRef('');
 const [transcript,setTranscript]=useState<{command:string;result:ShellResult|null}[]>([]);
 useEffect(()=>{if(open){field.current?.focus();discover('shell');}},[open]);
 useEffect(()=>{const h=()=>{setOpen(true);toggle.current?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};window.addEventListener('portfolio-shell-open',h);return()=>window.removeEventListener('portfolio-shell-open',h);},[]);
 const close=()=>{setOpen(false);setInput('');setOutput(null);setTranscript([]);requestAnimationFrame(()=>toggle.current?.focus());};
 return <section className="footer-terminal">
  <button ref={toggle} className="footer-prompt" type="button" aria-label={'eric@local:~$ '+(zh?'終端機提示符':'terminal prompt')} aria-expanded={open} onClick={()=>open?close():setOpen(true)}>eric@local:~$ <span className="caret" aria-hidden="true">_</span></button>
  {open&&<form className="hidden-shell" onSubmit={e=>{e.preventDefault();if(!input.trim())return;const cmd=input.trim();commands.current.push(cmd);historyIndex.current=commands.current.length;draft.current='';const result=shellCommand(input,lang);setInput('');if(result?.action==='exit'){close();return;}if(applyShellEffect(result?.action))return;if(result?.action==='clear'){setTranscript([]);setOutput(null);}else{setTranscript(v=>[...v.slice(-24),{command:cmd,result}]);setOutput(null);}}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const h=commands.current;if(historyIndex.current===h.length)draft.current=input;historyIndex.current=Math.max(0,Math.min(h.length,historyIndex.current+(e.key==='ArrowUp'?-1:1)));setInput(h[historyIndex.current]??draft.current);return;}if(e.key==='Tab'&&!e.shiftKey&&input){const matches=shellWords.filter(w=>w.startsWith(input));if(matches.length){e.preventDefault();const prefix=matches.reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i);});setInput(prefix);if(matches.length>1)setOutput({text:matches.join('  ')});return;}}if(e.key==='Escape'&&!e.nativeEvent.isComposing&&!document.documentElement.dataset.gravity){e.preventDefault();close();}}}>
   {transcript.map((entry,i)=><section key={i} className={i===transcript.length-1&&!output?'shell-response':'shell-history-entry'}><pre className="muted">{'$ '+entry.command}</pre><pre>{entry.result?.text}</pre>{entry.result?.href&&<a href={entry.result.href}>{entry.result.label} ↗</a>}</section>)}
   <label><span>$</span><input ref={field} aria-label={zh?'本地終端機指令':'Local shell command'} value={input} onChange={e=>setInput(e.target.value)} autoComplete="off" spellCheck={false} enterKeyHint="go"/></label>
   {output&&<section className="shell-response" role="status"><pre>{output.text}</pre>{output.href&&<a href={output.href}>{output.label} ↗</a>}</section>}
  </form>}
 </section>;
}
export function HiddenAnswer({lang}:{lang:'en'|'zh'}){
 const [value,setValue]=useState(42),zh=lang==='zh';
 return <main className="shell writing reading hidden-answer">
  <a className="prompt" href="#/weekly">&lt;- {zh?'cd 週刊':'cd weekly'}</a>
  <h1>0x{value.toString(16).toUpperCase().padStart(2,'0')}</h1>
  <div className="byte-lattice" role="group" aria-label={zh?'八位元':'Eight-bit byte'}>
   {Array.from({length:8},(_,i)=>{const bit=7-i,on=Boolean(value&(1<<bit));return <button key={bit} type="button" aria-label={(zh?'位元 ':'Bit ')+bit} aria-pressed={on} onClick={()=>setValue(v=>v^(1<<bit))}><small>{1<<bit}</small><span>{on?'1':'0'}</span></button>;})}
  </div>
  <p className="byte-result" aria-live="polite">DEC {value.toString().padStart(3,'0')} · HEX 0x{value.toString(16).toUpperCase().padStart(2,'0')}</p>
  <p>{value===42?(zh?'二十一種答案，其中一個是宇宙的答案。':'Twenty-one possible answers. One for the universe.'):(zh?'改變一個位元，改變整個答案。':'One bit changes the answer.')}</p>
  <a className="prompt" href="#/portfolio">{zh?'返回八號球':'./8ball'} -&gt;</a>
 </main>;
}
