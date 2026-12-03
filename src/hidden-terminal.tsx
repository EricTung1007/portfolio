import {useEffect,useRef,useState} from 'react';
import {shellCommand,applyShellEffect,type ShellResult} from './easter-eggs.js';
export function FooterPrompt({lang}:{lang:'en'|'zh'}){
 const [open,setOpen]=useState(false),[input,setInput]=useState(''),[output,setOutput]=useState<ShellResult|null>(null);
 const field=useRef<HTMLInputElement>(null),toggle=useRef<HTMLButtonElement>(null);
 const zh=lang==='zh';
 useEffect(()=>{if(open)field.current?.focus();},[open]);
 useEffect(()=>{const h=()=>{setOpen(true);toggle.current?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};window.addEventListener('portfolio-shell-open',h);return()=>window.removeEventListener('portfolio-shell-open',h);},[]);
 const close=()=>{setOpen(false);setInput('');setOutput(null);requestAnimationFrame(()=>toggle.current?.focus());};
 return <section className="footer-terminal">
  <button ref={toggle} className="footer-prompt" type="button" aria-label={'eric@local:~$ '+(zh?'終端機提示符':'terminal prompt')} aria-expanded={open} onClick={()=>open?close():setOpen(true)}>eric@local:~$ <span className="caret" aria-hidden="true">_</span></button>
  {open&&<form className="hidden-shell" onSubmit={e=>{e.preventDefault();if(!input.trim())return;const result=shellCommand(input,lang);setInput('');if(result?.action==='exit'){close();return;}if(applyShellEffect(result?.action))return;setOutput(result?.action==='clear'?null:result);}} onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing&&!document.documentElement.dataset.gravity){e.preventDefault();close();}}}>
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
