// Boot warm-up: the boot animation already costs the visitor a few seconds, so the idle
// time inside it fetches what the page will ask for next. It only fills caches. It adds
// no waiting: boot never blocks on it, and a slow network just leaves some items for later.
// WebLLM stays out on purpose: it loads only after START LOCAL AI.
import {loadPosts} from './posts.js';
const base=import.meta.env.BASE_URL;
type Item={name:string;run:()=>Promise<unknown>;heavy?:boolean};
const state={total:0,done:0,started:false};
const kept:unknown[]=[];
/** Same URLs the page uses, so the browser cache answers the real request. */
const image=(file:string):Item=>({name:file,run:()=>new Promise<void>(resolve=>{
 const img=new Image();img.decoding='async';img.src=base+file;kept.push(img);
 // decode() moves the work off the main thread now; a failure only means the page loads it later.
 img.decode().then(resolve,resolve);
})});
const items:Item[]=[
 // Visible the moment the boot hands off to the page.
 image('portrait.webp'),
 // The portrait's two other faces appear on click and on the first look back.
 image('portrait-selected.webp'),image('portrait-son.webp'),
 // Article bodies: the Weekly list searches them and the terminal reads them. They wait behind the
 // images above, so they never slow the first screen. Save-data visitors load them only on demand.
 {name:'posts',heavy:true,run:loadPosts},
 // Chunks of features a visitor may ask for. Evaluating them runs no code of their own.
 {name:'gravity',heavy:true,run:()=>import('./gravity-world.js')},
];
const idle=(cb:()=>void)=>{const w=window as Window&{requestIdleCallback?:(f:()=>void,o?:{timeout:number})=>number};w.requestIdleCallback?w.requestIdleCallback(cb,{timeout:800}):setTimeout(cb,60);};
const saving=()=>!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData;
/** Start once. Safe to call again (reboot): it does nothing the second time. */
export function warmUp(){
 if(state.started||typeof window==='undefined')return;
 state.started=true;
 const queue=items.filter(i=>!(i.heavy&&saving()));
 state.total=queue.length;
 const next=()=>{const item=queue.shift();if(!item)return;idle(()=>{item.run().catch(()=>{}).finally(()=>{state.done++;next();});});};
 next();
}
/** What is warm right now. It reads state only and never waits. */
export const warmStatus=()=>({done:state.done,total:state.total});
