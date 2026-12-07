import {useEffect,useLayoutEffect,useRef,useState,type MutableRefObject} from 'react';
import {createPortal} from 'react-dom';
import {TerminalAIMessage,nextTerminalSequence,type TerminalMessage} from './terminal-history.js';
import {useTerminalCaret} from './terminal-caret.js';
import {TerminalNotices,useTerminalNotices} from './terminal-transmission.js';
import {loadHistory,storeHistory,reverseHistory} from './shell-history.js';
import {completeShell} from './virtual-shell.js';
import {loadPosts,postsLoaded} from './posts.js';
import {discover} from './visitor-memory.js';
import {shellCommand,applyShellEffect,type ShellResult} from './easter-eggs.js';

// Results that act on the page itself. Inside a scene these wait for the scene to leave; all other results print where they are.
const SCENE_PAGE_ACTIONS=['topic','gravity','moon','zero','reverse','gravity-reset','sbar','instrument','blame','billiards','disassemble','forty-two','pong','pendulum','minerva','ouroboros','minerva-documents','ouroboros-documents','morse'];
export type TerminalAIBridge={send:(question:string)=>Promise<void>;recall:(direction:-1|1,draft:string)=>string|null;resetRecall:()=>void};
export function FooterPrompt({lang,aiMode,aiDraft,setAIDraft,aiBridge,aiBusy,aiHost,aiMessages}:{aiMessages:TerminalMessage[];lang:'en'|'zh';aiMode:boolean;aiDraft:string;setAIDraft:(value:string)=>void;aiBridge:MutableRefObject<TerminalAIBridge|null>;aiBusy:boolean;aiHost:HTMLDivElement|null}){
 const [cwd,setCwd]=useState('~'),cwdRef=useRef('~');const [localInput,setLocalInput]=useState(''),[output,setOutput]=useState<ShellResult|null>(null);
 const input=aiMode?aiDraft:localInput,setInput=aiMode?setAIDraft:setLocalInput;
 const [focused,setFocused]=useState(false),[selection,setSelection]=useState({start:0,end:0});
 const transcriptRef=useRef<HTMLDivElement>(null),field=useRef<HTMLInputElement>(null),form=useRef<HTMLFormElement>(null),caret=useRef<HTMLSpanElement>(null),mirror=useRef<HTMLSpanElement>(null);
 const zh=lang==='zh',commands=useRef<string[]>(loadHistory()),historyIndex=useRef(commands.current.length),draft=useRef(''),reverse=useRef<{query:string;index:number}|null>(null),composing=useRef(false);
 type Entry={sequence:number;command:string;result:ShellResult|null;cwd:string};
 const [transcript,setTranscript]=useState<Entry[]>([]),[frozen,setFrozen]=useState<Entry[]|null>(null),[repairing,setRepairing]=useState(false),[frozenAI,setFrozenAI]=useState<TerminalMessage[]|null>(null);
 const aiEntries=useRef(aiMessages);aiEntries.current=aiMessages;
 const entries=useRef(transcript);entries.current=transcript;const queue=useRef<string[]>([]),executeRef=useRef<(cmd:string)=>void>(()=>{});
 useEffect(()=>{const start=()=>{setFrozen(entries.current.slice());setFrozenAI(aiEntries.current.slice());},repair=()=>setRepairing(true),restored=()=>{setFrozen(null);setFrozenAI(null);setRepairing(false);const pending=queue.current.splice(0);for(const cmd of pending)executeRef.current(cmd);};window.addEventListener('portfolio-gravity-started',start);window.addEventListener('portfolio-gravity-repairing',repair);window.addEventListener('portfolio-gravity-restored',restored);return()=>{window.removeEventListener('portfolio-gravity-started',start);window.removeEventListener('portfolio-gravity-repairing',repair);window.removeEventListener('portfolio-gravity-restored',restored);};},[]);
 useEffect(()=>{const away=()=>{setPanel(false);field.current?.blur();};window.addEventListener('portfolio-terminal-dismiss',away);return()=>window.removeEventListener('portfolio-terminal-dismiss',away);},[]);
 const syncSelection=()=>{const el=field.current;if(el)setSelection({start:el.selectionStart??el.value.length,end:el.selectionEnd??el.value.length});};
 // The original prompt is always the input. No expanding panel or second cursor.
 const focus=()=>field.current?.focus({preventScroll:true});
 useEffect(()=>{const h=()=>{if(!document.documentElement.dataset.gravity)form.current?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});focus();};window.addEventListener('portfolio-shell-open',h);return()=>window.removeEventListener('portfolio-shell-open',h);},[]);
 useTerminalCaret(input,selection.start,field,mirror,caret);
 useLayoutEffect(()=>{composing.current=false;syncSelection();if(aiMode&&!document.documentElement.dataset.secretScene&&!document.documentElement.dataset.sceneHandoff){focus();const el=field.current;if(el){el.setSelectionRange(el.value.length,el.value.length);syncSelection();}}},[aiMode]);
 const replaceInput=(value:string)=>{setInput(value);setSelection({start:value.length,end:value.length});requestAnimationFrame(()=>{const el=field.current;// A slow frame (a scene is drawing) must not move the caret of text typed since.
   if(el&&el.value===value)el.setSelectionRange(value.length,value.length);syncSelection();});};
 const clear=()=>{setInput('');setSelection({start:0,end:0});setOutput(null);setTranscript([]);historyIndex.current=commands.current.length;draft.current='';};
 const status=(message:string)=>window.dispatchEvent(new CustomEvent('portfolio-gravity-output',{detail:message}));
 const execute=(cmd:string)=>{
   // Article files arrive in their own chunk at boot. A file-reading command typed
   // before it lands runs the moment it does, instead of printing an empty file.
   if(!postsLoaded()&&/\b(cat|grep|head|tail|less|more|wc|find)\b|weekly|\.md\b/.test(cmd+' '+cwdRef.current)){loadPosts().then(()=>execute(cmd));return;}
   const active=Boolean(document.documentElement.dataset.gravity),dir=cwdRef.current,scene=document.documentElement.dataset.secretScene;
   const result=shellCommand(cmd,lang,false,performance.now(),new Date(),dir);
   if(result?.cwd){cwdRef.current=result.cwd;setCwd(result.cwd);}
   // A physical scene owns the page, not the terminal. Text commands answer in place. A command that needs the page
   // (another scene, gravity, SBAR...) lets the scene leave through its own exit first, then runs. The same scene answers "already open".
   if(scene&&result?.action&&SCENE_PAGE_ACTIONS.includes(result.action)){
    const topic=result.action==='minerva'||result.action==='ouroboros'||result.action==='minerva-documents'||result.action==='ouroboros-documents';
    if(topic&&result.action.replace(/-documents$/,'')===scene){
     // The same machine again: the documents view follows the command (as before), and the terminal answers like it does for every other scene. The field keeps the caret.
     applyShellEffect(result.action);
     const docs=result.action.endsWith('-documents'),sequence=nextTerminalSequence();
     setTranscript(v=>[...v.slice(-99),{sequence,command:cmd,result:{text:docs?(zh?'顯示相關文件 · [esc] 離開':'showing the related documents · [esc] leaves'):(zh?'已開啟 · [esc] 離開':'already open · [esc] leaves')},cwd:dir}]);
     return;
    }
    const same=result.action===scene,sequence=nextTerminalSequence();
    setTranscript(v=>[...v.slice(-99),{sequence,command:cmd,result:{text:same?(zh?'已開啟 · [esc] 離開':'already open · [esc] leaves'):(zh?'先離開場景，再執行':'leaving the scene first, then running')},cwd:dir}]);
    if(!same){
     // The scene reports closed one frame before React removes it. Run the command once the page really is free (at most 40 frames), or it would find the scene still open and ask it to leave again.
     window.addEventListener('portfolio-scene-closed',()=>{let n=0;const tick=()=>{if(!document.documentElement.dataset.secretScene||n++>40)executeRef.current(cmd);else requestAnimationFrame(tick);};requestAnimationFrame(tick);},{once:true});window.dispatchEvent(new Event('portfolio-scene-close'));}
    return;
   }
   if(result?.action==='clear'){clear();if(active){setFrozen([]);status(zh?'已清除輸出':'Output cleared');}return;}
   if(result?.action==='exit'){clear();cwdRef.current='~';setCwd('~');field.current?.blur();return;}
   const gravityAction=['gravity','moon','zero','reverse','gravity-reset'].includes(result?.action??'');
   if(active&&['sbar','instrument','blame','topic'].includes(result?.action??'')){queue.current.push(cmd);window.dispatchEvent(new Event('portfolio-gravity-restore'));return;}
   if(applyShellEffect(result?.action,result?.query)){if(gravityAction&&matchMedia('(pointer: coarse)').matches)field.current?.blur();return;}
   const sequence=nextTerminalSequence();setTranscript(v=>[...v.slice(-99),{sequence,command:cmd,result,cwd:dir}]);
   if(active){status(result?.text??'');if(result?.href)window.dispatchEvent(new Event('portfolio-gravity-restore'));}
   else requestAnimationFrame(()=>field.current?.scrollIntoView({block:'nearest',behavior:'instant'}));
 };
 executeRef.current=execute;
 const notices=useTerminalNotices();
 const visibleEntries=frozen??transcript,visibleAI=frozenAI??aiMessages;
 const rows=[...visibleEntries.map((entry,i)=>({kind:'local' as const,entry,i,sequence:entry.sequence})),...visibleAI.map(item=>({kind:'ai' as const,item,sequence:item.sequence}))].sort((a,b)=>a.sequence-b.sequence);
 // The dock shows one input line. Output opens in a log above it when something is produced, and stays until dismissed.
 const [panel,setPanel]=useState(false),panelBy=useRef<'notice'|'use'>('notice'),seen=useRef(-1),count=rows.length+(output&&!frozen?1:0);
 useEffect(()=>{if(seen.current<0){seen.current=count;return;}if(!aiMode&&count>seen.current){panelBy.current='use';setPanel(true);}seen.current=count;},[count,aiMode]);
 useEffect(()=>{if(aiMode||panelBy.current!=='notice'||!notices.length)return;setPanel(true);},[notices.length,aiMode]);
 // The log hides itself 5 s after the last output, unless it is still typing or the pointer or focus is inside it.
 // Short output keeps the 5 s and 12 s limits. A long page (a manual) stays open longer, 40 ms for each character past 200, up to 25 s.
 const extra=Math.min(25000,Math.max(0,(visibleEntries[visibleEntries.length-1]?.result?.text.length??0)-200)*40);
 const [hold,setHold]=useState(false),typing=notices.some(n=>n.progress<1);
 const openedAt=useRef(0);
 useEffect(()=>{if(panel)openedAt.current=performance.now();},[panel]);
 // Reading is over when the visitor clicks the page, scrolls it, or leaves the log open too long.
 useEffect(()=>{if(aiMode||!panel)return;const away=(e:Event)=>{if(!(e.target as Element|null)?.closest?.('.site-footer'))setPanel(false);},scroll=()=>{if(performance.now()-openedAt.current>700)setPanel(false);},cap=window.setTimeout(()=>setPanel(false),12000+extra*1.5);window.addEventListener('pointerdown',away,true);window.addEventListener('scroll',scroll,{passive:true});return()=>{window.clearTimeout(cap);window.removeEventListener('pointerdown',away,true);window.removeEventListener('scroll',scroll);};},[panel,aiMode,count,extra]);
 useEffect(()=>{if(aiMode||!panel||hold||typing)return;const id=window.setTimeout(()=>setPanel(false),5000+extra);return()=>window.clearTimeout(id);},[panel,hold,typing,count,aiMode,extra]);
 useEffect(()=>{const close=()=>setPanel(false);window.addEventListener('hashchange',close);return()=>window.removeEventListener('hashchange',close);},[]);
 const log=<div ref={transcriptRef} className="gravity-transcript shared-terminal-transcript" onPointerEnter={()=>setHold(true)} onPointerLeave={()=>setHold(false)} onFocus={()=>setHold(true)} onBlur={()=>setHold(false)} data-has-ai={visibleAI.length>0}>{!aiMode&&<button type="button" className="terminal-panel-close" onClick={()=>{setPanel(false);focus();}} aria-label={zh?'收合輸出':'Hide output'}>[x]</button>}<TerminalNotices entries={notices} lang={lang}/>
  {rows.length>0&&<div className="rpg-conversation terminal-history" role="log" aria-live="polite" aria-busy={aiBusy&&!frozenAI}>{rows.map(row=>row.kind==='local'?<section key={row.sequence} className={row.i===visibleEntries.length-1&&(!output||frozen)?'shell-response':'shell-history-entry'}><pre className="shell-command">{'eric@local:'+row.entry.cwd+'$ '+row.entry.command}</pre>{row.entry.result?.text&&<pre>{row.entry.result.text}</pre>}{row.entry.result?.href&&<a href={row.entry.result.href}>{row.entry.result.label} ↗</a>}</section>:<TerminalAIMessage key={row.sequence} item={row.item} language={lang} streaming={aiBusy&&!frozenAI&&row.item.role==='assistant'&&row.item.sequence===visibleAI[visibleAI.length-1]?.sequence}/>)}</div>}
  {output&&!frozen&&<section className="shell-response" role="status"><pre>{output.text}</pre>{output.href&&<a href={output.href}>{output.label} ↗</a>}</section>}
 </div>;
 useLayoutEffect(()=>{const el=transcriptRef.current;if(!aiMode&&!frozen&&el)el.scrollTop=el.scrollHeight;},[aiMode,transcript.length,output,frozen]);
 return <section className="footer-terminal terminal-surface" data-has-output={!aiMode&&Boolean(notices.length||rows.length||output&&!frozen)} data-panel={aiMode?undefined:panel?'open':'closed'} data-focused={focused} data-repairing={repairing}>
  <form ref={form} className={"hidden-shell"+(aiMode?" rpg-input terminal-composer":"")} onSubmit={e=>{
   e.preventDefault();if(composing.current||e.nativeEvent instanceof KeyboardEvent&&e.nativeEvent.isComposing)return;const submitted=field.current?.value??input;if(!submitted.trim())return;
   if(aiMode){
    const typed=submitted.trim(),probe=shellCommand(typed,lang,true,performance.now(),new Date(),cwdRef.current);
    // Any real command runs here, on every route. Clear and exit also reset the conversation, so the AI panel keeps them.
    if(probe&&probe.action!=='clear'&&probe.action!=='exit'){if(commands.current[commands.current.length-1]!==typed){commands.current=[...commands.current.slice(-99),typed];storeHistory(commands.current);}reverse.current=null;historyIndex.current=commands.current.length;draft.current='';replaceInput('');setOutput(null);execute(typed);return;}
    if(!aiBusy&&aiHost)void aiBridge.current?.send(submitted);return;
   }
   const cmd=submitted.trim();if(commands.current[commands.current.length-1]!==cmd){commands.current=[...commands.current.slice(-99),cmd];storeHistory(commands.current);}reverse.current=null;historyIndex.current=commands.current.length;draft.current='';replaceInput('');setOutput(null);
   if('gravityLeave' in document.documentElement.dataset){queue.current.push(cmd);status(lang==='zh'?'已排入佇列；重組後執行':'Queued until reassembly completes');return;}
   execute(cmd);
  }} onKeyDown={e=>{
   if(composing.current||e.nativeEvent.isComposing||e.target!==field.current)return;
   if(aiMode){if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&selection.start===selection.end){const value=aiBridge.current?.recall(e.key==='ArrowUp'?-1:1,input);if(value!==null&&value!==undefined){e.preventDefault();replaceInput(value);}}if(e.key==='Escape')field.current?.blur();return;}
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){reverse.current=null;e.preventDefault();const h=commands.current;if(historyIndex.current===h.length)draft.current=input;historyIndex.current=Math.max(0,Math.min(h.length,historyIndex.current+(e.key==='ArrowUp'?-1:1)));replaceInput(h[historyIndex.current]??draft.current);return;}
   if(e.key==='Tab'&&!e.shiftKey&&input){const matches=completeShell(input,cwd,lang);if(matches.length){e.preventDefault();const prefix=matches.reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i);});replaceInput(prefix);if(matches.length>1){const message=matches.join('  ');if(frozen)status(message);else setOutput({text:message});}return;}}
   if(e.key==='Escape'&&!document.documentElement.dataset.gravity){e.preventDefault();setPanel(false);field.current?.blur();}
   if(e.key.toLowerCase()==='r'&&e.ctrlKey&&!e.metaKey){e.preventDefault();const prior=reverse.current,query=prior?.query??input.trim(),match=reverseHistory(commands.current,query,prior?.index??commands.current.length);if(match){reverse.current={query,index:match.index};replaceInput(match.value);}else if(frozen)status(zh?'找不到歷史指令':'No matching history');else setOutput({text:zh?'找不到歷史指令':'No matching history'});return;}
   if(e.key.toLowerCase()==='l'&&e.ctrlKey&&!e.metaKey){e.preventDefault();setTranscript([]);setOutput(null);if(frozen)status(zh?'已清除輸出':'Output cleared');}
   if(e.key.toLowerCase()==='c'&&e.ctrlKey&&!e.metaKey&&selection.start===selection.end){e.preventDefault();const sequence=nextTerminalSequence();setTranscript(v=>[...v.slice(-24),{sequence,command:input+'^C',result:null,cwd}]);replaceInput('');setOutput(null);}
  }}>
   {aiMode?(aiHost?createPortal(log,aiHost):null):log}
   <div className="shared-prompt-row"><label className="footer-prompt" onClick={()=>{focus();if(!aiMode&&count>0){panelBy.current='use';setPanel(true);}}}>
    <span className="shell-prompt-name" aria-hidden="true">{aiMode?'eric@ai >':'eric@local:'+cwd+'$'}</span>
    <span className="shell-input-line">
     <input ref={field} aria-label={aiMode?(zh?'輸入面試問題':'Ask an interview question'):(zh?'本地終端機指令':'Local shell command')} disabled={aiMode&&aiBusy} value={input} maxLength={4096} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;syncSelection();}} onChange={e=>{if(aiMode){aiBridge.current?.resetRecall();setInput(e.target.value);syncSelection();return;}reverse.current=null;if(historyIndex.current!==commands.current.length){historyIndex.current=commands.current.length;draft.current=e.target.value;}setInput(e.target.value);setOutput(null);syncSelection();}} onSelect={syncSelection} onClick={syncSelection} onKeyUp={syncSelection} onFocus={()=>{setFocused(true);discover('shell');syncSelection();if(!aiMode&&count>0){panelBy.current='use';setPanel(true);}}} onBlur={()=>setFocused(false)} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint={aiMode?"send":"go"}/>
     <span className="shell-measure" ref={mirror} aria-hidden="true"/>
     <span ref={caret} className="caret shell-underline" aria-hidden="true" hidden={aiMode&&aiBusy||focused&&selection.start!==selection.end}>_</span>
    </span>
   </label><button type="submit" className="terminal-enter" disabled={!input.trim()||aiMode&&(aiBusy||!aiHost)} aria-label={aiMode?(zh?'送出':'Send'):(zh?'執行指令':'Execute command')}>[enter]</button></div>
  </form>
 </section>;
}
const popcount=(n:number)=>{let c=0;for(let v=n;v;v>>=1)c+=v&1;return c;};
/** How many bits separate a byte from the answer. */
export const bitsFrom42=(value:number)=>popcount((value^42)&255);
/** The page opens one wrong bit away from 42, and which bit is wrong changes each visit. */
export const startingByte=(random=Math.random())=>42^(1<<Math.min(7,Math.floor(random*8)));
export function HiddenAnswer({lang}:{lang:'en'|'zh'}){
 const [byte,setByte]=useState(()=>({value:startingByte(),delta:0,bit:-1,prev:1,clicks:0})),value=byte.value,zh=lang==='zh',solved=value===42;
 const setValue=(fn:(v:number)=>number)=>setByte(old=>{const next=fn(old.value),changed=old.value^next;return changed?{value:next,delta:next-old.value,bit:Math.round(Math.log2(changed)),prev:bitsFrom42(old.value),clicks:old.clicks+1}:old;});
 const play=()=>window.dispatchEvent(new CustomEvent('portfolio-scene',{detail:'forty-two'}));
 // The right byte is acknowledged on the lattice first, then the story starts. Another click in between cancels it.
 useEffect(()=>{if(!solved||!byte.clicks)return;const id=window.setTimeout(play,750);return()=>window.clearTimeout(id);},[solved,byte.clicks]);
 const hex='0x'+value.toString(16).toUpperCase().padStart(2,'0'),far=bitsFrom42(value);
 const note=solved?(zh?'0x2A = 42。宇宙回答了。':'0x2A = 42. The universe answers.'):byte.bit<0?(zh?'有一個位元不對。點選應該改變的數字。':'One bit is wrong. Tap the digit that should change.'):(far<byte.prev?(zh?'更近 · ':'Closer · '):(zh?'更遠 · ':'Farther · '))+(zh?'距離 0x2A 還差 '+far+' 位元':far+(far===1?' bit':' bits')+' from 0x2A');
 return <main className="shell writing reading hidden-answer" data-solved={solved}>
  <a className="prompt" href="#/weekly">&lt;- {zh?'cd 週刊':'cd weekly'}</a>
  <h1>{hex}</h1>
  <div className="byte-lattice" onKeyDown={e=>{const buttons=Array.from(e.currentTarget.querySelectorAll('button')),i=buttons.indexOf(document.activeElement as HTMLButtonElement);if(i<0)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();buttons[(i+(e.key==='ArrowRight'?1:7))%8]?.focus();}if(e.key==='0'||e.key==='1'){e.preventDefault();const bit=1<<(7-i);setValue(v=>e.key==='1'?v|bit:v&~bit);}}} role="group" aria-label={zh?'八位元':'Eight-bit byte'}>
   {Array.from({length:8},(_,i)=>{const bit=7-i,on=Boolean(value&(1<<bit));return <button key={bit} type="button" aria-label={(zh?'位元 ':'Bit ')+bit} aria-pressed={on} data-changed={byte.bit===bit} data-wrong={byte.bit===bit&&!solved&&far>byte.prev} title={(zh?'權重 ':'weight ')+(1<<bit)} onClick={()=>setValue(v=>v^(1<<bit))}><small>{1<<bit}</small><span>{on?'1':'0'}</span></button>;})}
  </div>
  <p className="byte-result">DEC {value.toString().padStart(3,'0')} · HEX {hex} · BIN {value.toString(2).padStart(8,'0')} · ASCII {value>=32&&value<=126?String.fromCharCode(value):'--'}{byte.bit>=0?' · Δ '+(byte.delta>0?'+':'')+byte.delta:''}</p>
  <p className="byte-note" aria-live="polite">{note}</p>
  {solved&&byte.clicks>0&&<p><button type="button" className="byte-replay" onClick={play}>[{zh?'重播 42':'replay 42'}]</button></p>}
  <a className="prompt" href="#/portfolio">{zh?'返回八號球':'./8ball'} -&gt;</a>
 </main>;
}
