import {useEffect,useRef,useState} from 'react';
import {shellWords} from './virtual-shell.js';
import {discover} from './visitor-memory.js';
import {shellCommand,applyShellEffect,type ShellResult} from './easter-eggs.js';

export function FooterPrompt({lang}:{lang:'en'|'zh'}){
 const [input,setInput]=useState(''),[output,setOutput]=useState<ShellResult|null>(null);
 const [focused,setFocused]=useState(false),[selection,setSelection]=useState({start:0,end:0});
 const field=useRef<HTMLInputElement>(null),form=useRef<HTMLFormElement>(null),caret=useRef<HTMLSpanElement>(null),mirror=useRef<HTMLSpanElement>(null);
 const zh=lang==='zh',commands=useRef<string[]>([]),historyIndex=useRef(0),draft=useRef('');
 const [transcript,setTranscript]=useState<{command:string;result:ShellResult|null}[]>([]);
 const syncSelection=()=>{const el=field.current;if(el)setSelection({start:el.selectionStart??el.value.length,end:el.selectionEnd??el.value.length});};
 // The original prompt is always the input. No expanding panel or second cursor.
 const focus=()=>field.current?.focus({preventScroll:true});
 useEffect(()=>{const h=()=>{form.current?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});focus();};window.addEventListener('portfolio-shell-open',h);return()=>window.removeEventListener('portfolio-shell-open',h);},[]);
 useEffect(()=>{const el=field.current,m=mirror.current,c=caret.current;if(!el||!m||!c)return;
  const position=()=>{m.textContent=input.slice(0,selection.start)||'';const x=m.getBoundingClientRect().width-el.scrollLeft;c.style.left=Math.max(0,Math.min(el.clientWidth-2,x))+'px';};
  position();const observer=new ResizeObserver(position);observer.observe(el);el.addEventListener('scroll',position,{passive:true});document.fonts.ready.then(position);return()=>{observer.disconnect();el.removeEventListener('scroll',position);};
 },[input,selection.start]);
 const replaceInput=(value:string)=>{setInput(value);setSelection({start:value.length,end:value.length});requestAnimationFrame(()=>{field.current?.setSelectionRange(value.length,value.length);syncSelection();});};
 const clear=()=>{setInput('');setSelection({start:0,end:0});setOutput(null);setTranscript([]);historyIndex.current=commands.current.length;draft.current='';};
 return <section className="footer-terminal" data-has-output={Boolean(transcript.length||output)} data-focused={focused}>
  <form ref={form} className="hidden-shell" onSubmit={e=>{
   e.preventDefault();if(!input.trim())return;
   const cmd=input.trim();commands.current.push(cmd);historyIndex.current=commands.current.length;draft.current='';
   const result=shellCommand(input,lang);replaceInput('');setOutput(null);
   if(result?.action==='exit'){clear();field.current?.blur();return;}
   if(applyShellEffect(result?.action))return;
   if(result?.action==='clear')setTranscript([]);else setTranscript(v=>[...v.slice(-24),{command:cmd,result}]);
   // Keep the next prompt visible after long output without moving the document on every keystroke.
   requestAnimationFrame(()=>field.current?.scrollIntoView({block:'nearest',behavior:'instant'}));
  }} onKeyDown={e=>{
   if(e.nativeEvent.isComposing||e.target!==field.current)return;
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const h=commands.current;if(historyIndex.current===h.length)draft.current=input;historyIndex.current=Math.max(0,Math.min(h.length,historyIndex.current+(e.key==='ArrowUp'?-1:1)));replaceInput(h[historyIndex.current]??draft.current);return;}
   if(e.key==='Tab'&&!e.shiftKey&&input){const matches=shellWords.filter(w=>w.startsWith(input));if(matches.length){e.preventDefault();const prefix=matches.reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i);});replaceInput(prefix);if(matches.length>1)setOutput({text:matches.join('  ')});return;}}
   if(e.key==='Escape'&&!document.documentElement.dataset.gravity){e.preventDefault();field.current?.blur();}
   if(e.key.toLowerCase()==='l'&&e.ctrlKey&&!e.metaKey){e.preventDefault();clear();}
   if(e.key.toLowerCase()==='c'&&e.ctrlKey&&!e.metaKey&&selection.start===selection.end){e.preventDefault();setTranscript(v=>[...v.slice(-24),{command:input+'^C',result:null}]);replaceInput('');setOutput(null);}
  }}>
   {transcript.map((entry,i)=><section key={i} className={i===transcript.length-1&&!output?'shell-response':'shell-history-entry'}><pre className="shell-command">{'eric@local:~$ '+entry.command}</pre>{entry.result?.text&&<pre>{entry.result.text}</pre>}{entry.result?.href&&<a href={entry.result.href}>{entry.result.label} ↗</a>}</section>)}
   {output&&<section className="shell-response" role="status"><pre>{output.text}</pre>{output.href&&<a href={output.href}>{output.label} ↗</a>}</section>}
   <label className="footer-prompt" onClick={focus}>
    <span className="shell-prompt-name" aria-hidden="true">eric@local:~$</span>
    <span className="shell-input-line">
     <input ref={field} aria-label={zh?'本地終端機指令':'Local shell command'} value={input} onChange={e=>{setInput(e.target.value);setOutput(null);syncSelection();}} onSelect={syncSelection} onClick={syncSelection} onKeyUp={syncSelection} onFocus={()=>{setFocused(true);discover('shell');syncSelection();}} onBlur={()=>setFocused(false)} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"/>
     <span className="shell-measure" ref={mirror} aria-hidden="true"/>
     <span ref={caret} className="caret shell-underline" aria-hidden="true" hidden={focused&&selection.start!==selection.end}>_</span>
    </span>
   </label>
  </form>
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
