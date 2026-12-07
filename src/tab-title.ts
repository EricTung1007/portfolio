// The tab title is a line typed into the site's own terminal.
// A new title does not swap in. The old text is backspaced to the part it shares with the new text,
// then the rest is typed, with the same underline caret as the footer prompt.
// The text on the tab is always the real title, plus the caret while the pen moves.

export const CARET='_';
/** Pause after the last character, with the caret still showing, before the caret leaves. */
export const HOLD_MS=380;
/** Extra wait after a separator, so the line reads as typed by a person. */
const BEAT_MS=46;

/** How to get from one title to the next: keep a shared prefix, erase the rest, type the new tail. */
export function editPlan(from:string,to:string){
 let n=0;
 while(n<from.length&&n<to.length&&from[n]===to[n])n++;
 return {keep:n,erase:from.length-n,type:to.length-n};
}
/** Delay per character. The whole erase takes about 220 ms and the whole write about 700 ms, whatever the length. */
export const eraseDelay=(count:number)=>Math.max(5,Math.min(16,220/Math.max(1,count)));
export const typeDelay=(count:number)=>Math.max(10,Math.min(30,700/Math.max(1,count)));

type Timers={set:(fn:()=>void,ms:number)=>unknown;clear:(id:unknown)=>void};
const real:Timers={set:(fn,ms)=>setTimeout(fn,ms),clear:id=>clearTimeout(id as ReturnType<typeof setTimeout>)};

export function createTitleWriter(show:(text:string)=>void,timers:Timers=real){
 let shown='',goal='',timer:unknown=null,busy=false;
 const stop=()=>{if(timer!==null){timers.clear(timer);timer=null;}};
 const paint=(withCaret:boolean)=>show(withCaret?shown+CARET:shown);
 function step(){
  timer=null;
  const plan=editPlan(shown,goal);
  if(plan.erase>0){
   shown=shown.slice(0,-1);paint(true);
   timer=timers.set(step,eraseDelay(plan.erase));
  }else if(plan.type>0){
   shown=goal.slice(0,shown.length+1);paint(true);
   const last=shown[shown.length-1];
   timer=timers.set(step,typeDelay(plan.type)+(last==='|'||last==='/'||last===' '?BEAT_MS:0));
  }else{
   // Written. The caret stays a moment, then leaves and the plain title remains.
   timer=timers.set(()=>{timer=null;busy=false;paint(false);},HOLD_MS);
  }
 }
 return {
  /** Write a title. Interrupts any earlier write and continues from the text now on the tab. */
  write(next:string,instant=false){
   stop();goal=next;
   if(instant||shown===next&&!busy){shown=next;busy=false;paint(false);return;}
   busy=true;paint(true);timer=timers.set(step,0);
  },
  /** Finish at once. Use it when the tab hides, the page unloads or motion must be reduced. */
  settle(){if(!busy&&shown===goal)return;stop();shown=goal;busy=false;paint(false);},
  /** Put text on the tab that was not written, such as the hidden-tab line. The next write starts from it. */
  set(text:string){stop();shown=goal=text;busy=false;paint(false);},
  shown:()=>shown,
  busy:()=>busy,
 };
}

let writer:ReturnType<typeof createTitleWriter>|null=null;
/** The one writer of document.title. It starts from the title the page loaded with. */
export function tabTitle(){
 if(!writer){
  writer=createTitleWriter(text=>{document.title=text;});
  writer.set(document.title);
  addEventListener('pagehide',()=>writer?.settle());
 }
 return writer;
}
export const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Write a title the way this tab should: typed when visible, at once when hidden or when motion is reduced. */
export function writeTabTitle(text:string){tabTitle().write(text,document.hidden||reducedMotion());}
