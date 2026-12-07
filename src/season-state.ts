// Runtime side of the seasonal greetings: today's greeting, the preview override, the oracle reading.
// The dates themselves live in seasons.ts, which has no DOM.
import {greetingOn,makeGreeting,parsePreview,previewYear,trailGlyphs,type Greeting} from './seasons.js';
import {randomAnswerIndex,seasonAnswerIndex} from './ball-behavior.js';
import {discover} from './visitor-memory.js';

export type Preview={id:string;rev:number};
let preview:Preview|null=null,rev=0;
/** Readings already given on a festival, per kind, in this page load. */
const spent=new Set<string>();
// `?season=pi` opens the page as if it were that day. Nothing is saved.
if(typeof location!=='undefined'){const id=parsePreview(new URLSearchParams(location.search).get('season'));if(id)preview={id,rev:++rev};}

export const currentPreview=():Preview|null=>preview;
/** The greeting in force: a preview if one is set, otherwise the one the real calendar date calls for. */
export function activeGreeting(now=new Date()):Greeting|null{
 return preview?makeGreeting(preview.id,previewYear(preview.id,now)):greetingOn(now);
}
/** Set (or clear) the preview and tell every listener: the terminal, the cursor trail. Each call is a new send. */
export function setPreview(id:string|null){
 preview=id?{id,rev:++rev}:null;spent.clear();
 if(typeof window!=='undefined')window.dispatchEvent(new Event('portfolio-season'));
}
/** The cursor-trail glyphs for today, or null for the ordinary o > _ trail. */
export function activeTrail(now=new Date()){
 const g=activeGreeting(now);
 return g?trailGlyphs(g.kind,now.getFullYear()):null;
}
/** The next oracle reading. On a festival day the first one is the greeting, then the die is fair again. */
export function nextReading(now=new Date()){
 const g=activeGreeting(now);
 if(g&&!spent.has(g.kind)){spent.add(g.kind);if(!preview)discover('season');return seasonAnswerIndex(g.kind);}
 return randomAnswerIndex();
}
