/** Light and dark share one clock. The ball's lamp already moves over THEME_SHIFT_MS with a smoothstep;
 * the page palette follows the same curve, so paper, ink and light arrive together instead of the page
 * flipping in one frame while the ball is still lit for the old theme. */
export const THEME_SHIFT_MS=420;
const VARS=['--paper','--ink','--sub','--line','--accent','--tint','--well','--trace-ink'] as const;
type Rgb=[number,number,number];
let applied:''|'light'|'dark'='',frame=0,startedAt=0,from:Rgb[]=[],to:Rgb[]=[],shown:Rgb[]=[];
const root=()=>document.documentElement;
const smooth=(t:number)=>t*t*(3-2*t);
function parse(value:string):Rgb|null{
 const v=value.trim(),hex=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
 if(hex){const h=hex[1].length===3?hex[1].replace(/./g,'$&$&'):hex[1];return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
 const rgb=/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);return rgb?[+rgb[1],+rgb[2],+rgb[3]]:null;
}
const read=():Rgb[]|null=>{const s=getComputedStyle(root()),out:Rgb[]=[];for(const name of VARS){const c=parse(s.getPropertyValue(name));if(!c)return null;out.push(c);}return out;};
const css=(c:Rgb)=>`rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
function paint(f:number){shown=from.map((a,i)=>a.map((v,k)=>v+(to[i][k]-v)*f) as Rgb);VARS.forEach((name,i)=>root().style.setProperty(name,css(shown[i])));}
function finish(){cancelAnimationFrame(frame);frame=0;for(const name of VARS)root().style.removeProperty(name);root().removeAttribute('data-theme-shift');}
function tick(now:number){
 frame=0;const t=(now-startedAt)/THEME_SHIFT_MS;
 if(t>=1){finish();return;}
 paint(smooth(Math.max(0,t)));frame=requestAnimationFrame(tick);
}
/** Set the theme. The attribute changes at once (every reader of data-theme sees the real state);
 * only the painted palette travels. A second change retargets from the colors on screen. */
export function applyTheme(theme:'light'|'dark'){
 const html=root(),first=applied==='';
 const start=frame?shown:read();
 if(frame)finish();
 html.dataset.theme=theme;applied=theme;
 const target=read();
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(html).getPropertyValue('--paper').trim());
 if(first||!start||!target||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 if(start.every((c,i)=>c.every((v,k)=>Math.abs(v-target[i][k])<.5)))return;
 from=start.map(c=>[...c] as Rgb);to=target;html.setAttribute('data-theme-shift','');
 startedAt=performance.now();paint(0);frame=requestAnimationFrame(tick);
}
