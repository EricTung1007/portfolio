import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
// Seasonal greetings: dates, Lunar New Year table, preview names, notices, oracle reading, cursor-trail glyphs, secret shell command.
const dir=mkdtempSync(join(tmpdir(),'seasons-test-'));
try{
 const build=async entry=>{const target=join(dir,entry.split('/').pop().replace(/\.ts$/,'.mjs'));execFileSync('./node_modules/.bin/esbuild',[entry,'--bundle','--platform=node','--format=esm','--outfile='+target,'--log-level=error'],{stdio:'inherit'});return import(pathToFileURL(target).href);};
 const {lunarNewYear,greetingOn,makeGreeting,parsePreview,previewYear,trailGlyphs,zodiac,GREETING_IDS}=await build('src/seasons.ts');

 // Lunar New Year: published dates (Hong Kong Observatory). The browser's Chinese calendar is wrong for 2027 and 2030, so the table is the source.
 const known={2020:'1-25',2021:'2-12',2022:'2-1',2023:'1-22',2024:'2-10',2025:'1-29',2026:'2-17',2027:'2-6',2028:'1-26',2029:'2-13',2030:'2-3',2031:'1-23',2032:'2-11',2033:'1-31',2034:'2-19',2035:'2-8',2036:'1-28',2037:'2-15',2038:'2-4',2039:'1-24',2040:'2-12',2000:'2-5',2100:'2-9'};
 for(const [y,md] of Object.entries(known)){const d=lunarNewYear(Number(y));assert.equal(d.month+'-'+d.day,md,'Lunar New Year '+y);}
 assert.equal(lunarNewYear(1999),null);assert.equal(lunarNewYear(2101),null);assert.equal(lunarNewYear(2026.5),null);
 for(let y=2000;y<=2100;y++){const d=lunarNewYear(y),t=Date.UTC(y,d.month-1,d.day);assert(t>=Date.UTC(y,0,21)&&t<=Date.UTC(y,1,20),'inside the possible window '+y);}

 // Every day of 2026 and 2027: only the expected dates have a greeting.
 const days=y=>{const out={};for(let d=new Date(y,0,1);d.getFullYear()===y;d.setDate(d.getDate()+1)){const g=greetingOn(new Date(d.getFullYear(),d.getMonth(),d.getDate(),13));if(g)out[(d.getMonth()+1)+'-'+d.getDate()]=g.id;}return out;};
 assert.deepEqual(days(2026),{'1-1':'newyear','2-16':'lny-eve','2-17':'lny','2-18':'lny-2','2-19':'lny-3','2-20':'lny-4','2-21':'lny-5','3-14':'pi','10-7':'birthday','12-24':'christmas-eve','12-25':'christmas'});
 assert.deepEqual(days(2027),{'1-1':'newyear','2-5':'lny-eve','2-6':'lny','2-7':'lny-2','2-8':'lny-3','2-9':'lny-4','2-10':'lny-5','3-14':'pi','10-7':'birthday','12-24':'christmas-eve','12-25':'christmas'});
 // Midnight edges: the local date decides, not the hour.
 assert.equal(greetingOn(new Date(2026,11,25,0,0,0)).id,'christmas');assert.equal(greetingOn(new Date(2026,11,25,23,59,59)).id,'christmas');assert.equal(greetingOn(new Date(2026,11,26,0,0,0)),null);
 assert.equal(greetingOn(new Date(2026,11,7,13)),null);assert.equal(greetingOn(new Date(2026,4,12,13)),null,'nurses day has its own notice');assert.equal(greetingOn(new Date(2026,10,21,13)),null);
 assert.equal(greetingOn(new Date(2101,1,9)),null,'outside the table there is no Lunar New Year, and no crash');
 // Each of the 100 years has an eve, a day one and four more days, and they never collide with another season.
 for(let y=2000;y<=2100;y++){const ids=Object.values(days(y)).filter(i=>i.startsWith('lny'));assert.deepEqual(ids,['lny-eve','lny','lny-2','lny-3','lny-4','lny-5'],'lny days '+y);}

 // October 7 is a birthday greeting in every year, only that day, and the local date decides.
 for(let y=2000;y<=2100;y+=7){assert.equal(greetingOn(new Date(y,9,7,0,0,0)).id,'birthday');assert.equal(greetingOn(new Date(y,9,7,23,59,59)).id,'birthday');assert.equal(greetingOn(new Date(y,9,6,13)),null);assert.equal(greetingOn(new Date(y,9,8,13)),null);}
 assert.match(makeGreeting('birthday',2026).en,/my birthday/);assert.match(makeGreeting('birthday',2026).zh,/我的生日/);

 // Texts: both languages, named year and animal, no stray template values.
 for(const id of GREETING_IDS){const g=makeGreeting(id,2027);assert(g,id);for(const lang of ['en','zh']){assert(g[lang].length>8&&g[lang].length<110,id+' '+lang);assert(!/undefined|NaN|\[object/.test(g[lang]));}assert(g.label.length>0&&g.label.length<30);}
 assert.equal(makeGreeting('nope',2027),null);
 assert.match(makeGreeting('newyear',2031).en,/2031/);assert.match(makeGreeting('newyear',2031).zh,/2031/);
 assert.equal(zodiac(2026,'en'),'Horse');assert.equal(zodiac(2027,'en'),'Goat');assert.equal(zodiac(2027,'zh'),'羊');assert.equal(zodiac(2028,'zh'),'猴');assert.equal(zodiac(2032,'en'),'Rat');assert.equal(zodiac(2020,'en'),'Rat');
 assert.match(makeGreeting('lny',2027).en,/Year of the Goat/);assert.match(makeGreeting('lny',2027).zh,/羊年/);
 assert.match(makeGreeting('lny-3',2027).zh,/初三/);assert.match(makeGreeting('lny-5',2027).zh,/初五/);assert.match(makeGreeting('pi',2027).en,/3\.14159265358979/);

 // Preview names.
 for(const [text,id] of [['xmas','christmas'],['Christmas','christmas'],['christmas eve','christmas-eve'],['new-year','newyear'],['NY','newyear'],['cny','lny'],['lny 3','lny-3'],['lny-3','lny-3'],['chuxi','lny-eve'],['pi day','pi'],['3.14','pi'],['birthday','birthday'],['BDAY','birthday'],['oct 7','birthday'],['10/7','birthday'],['',null],[null,null],['easter',null],['lny-6',null]])assert.equal(parsePreview(text),id,String(text));
 assert.equal(previewYear('newyear',new Date(2026,11,7)),2026);
 assert.equal(previewYear('lny',new Date(2026,11,7)),2027,'after this year\'s Lunar New Year week, the next one');
 assert.equal(previewYear('lny',new Date(2026,0,5)),2026);
 assert.equal(previewYear('lny',new Date(2026,1,20)),2026,'still inside day four');
 assert.equal(previewYear('lny',new Date(2026,1,22)),2027);

 // Cursor-trail glyphs: one per strength level, always three single cells.
 for(const kind of ['christmas','newyear','lny','pi','birthday']){const g=trailGlyphs(kind,2027);assert.equal(g.length,3);assert(g.every(c=>Array.from(c).length===1));}
 assert.deepEqual(trailGlyphs('pi',2027),['3','1','4']);assert.deepEqual(trailGlyphs('birthday',2027),['i','^','.']);assert.deepEqual(trailGlyphs('lny',2027)[0],'8');assert.deepEqual(trailGlyphs('newyear',2027),['2','0','7']);assert.deepEqual(trailGlyphs('newyear',2100),['2','1','0']);

 // Notices: a real greeting is a discovery, a preview is not and can be sent again.
 const {noticesAt}=await build('src/terminal-notices.ts');
 {const n=noticesAt(new Date(2026,11,25,10));assert.equal(n.length,1);assert.equal(n[0].id,'season:christmas:2026-12-25');assert.equal(n[0].egg,'season');assert.match(n[0].zh,/聖誕/);
  assert.equal(noticesAt(new Date(2026,11,7,10)).length,0);
  const p=noticesAt(new Date(2026,11,7,10),{id:'pi',rev:3});assert.equal(p.length,1);assert.equal(p[0].id,'season:pi:preview3');assert.equal(p[0].egg,null);
  assert.notEqual(noticesAt(new Date(2026,11,7,10),{id:'pi',rev:4})[0].id,p[0].id);
  const over=noticesAt(new Date(2026,11,25,10),{id:'pi',rev:1});assert.equal(over.length,1,'a preview replaces the real greeting');assert.equal(over[0].id,'season:pi:preview1');
  const bday=noticesAt(new Date(2026,9,7,10));assert.equal(bday.length,1);assert.equal(bday[0].id,'season:birthday:2026-10-07');assert.equal(bday[0].egg,'season');assert.match(bday[0].en,/birthday/);
  const both=noticesAt(new Date(2026,11,25,2));assert.deepEqual(both.map(x=>x.egg),['night','season'],'the night message and a greeting can both arrive');}

 // Oracle: seasonal readings are outside the twenty-face die, fit the window, and the die itself is untouched.
 const {ORACLE_ANSWERS,SEASON_ANSWERS,SEASON_KINDS,seasonAnswerIndex,answerPair,seasonNote,ANSWER_COUNT,oracleLines,recordReading,currentReading}=await build('src/ball-behavior.ts');
 assert.equal(ORACLE_ANSWERS.length,21);assert.equal(ANSWER_COUNT,26);
 for(const kind of SEASON_KINDS){const i=seasonAnswerIndex(kind);assert(i>=21&&i<ANSWER_COUNT);assert.deepEqual(answerPair(i),SEASON_ANSWERS[kind]);
  for(const [k,text] of SEASON_ANSWERS[kind].entries()){const lines=oracleLines(text,k===1);assert(lines.length<=3&&lines.every(l=>Array.from(l).length<=(k===1?5:12)),kind+' fits the window');}
  assert(seasonNote(i,false)&&seasonNote(i,true));recordReading(i);assert.equal(currentReading(),i);}
 assert.equal(seasonNote(4,false),null);assert.deepEqual(answerPair(20),['42','42']);assert.deepEqual(answerPair(999),ORACLE_ANSWERS[0],'a stale index never crashes');
 recordReading(ANSWER_COUNT);assert.notEqual(currentReading(),ANSWER_COUNT);

 // Runtime state and the secret shell command.
 // One bundle for both, so the shell and the state module share the one preview.
 const entry=join(dir,'entry.ts');writeFileSync(entry,`export * from ${JSON.stringify(resolve('src/season-state.ts'))};export {shellCommand} from ${JSON.stringify(resolve('src/easter-eggs.ts'))};`);
 const runtime=await build(entry);
 {const {setPreview,currentPreview,activeGreeting,nextReading,activeTrail,shellCommand}=runtime;
  assert.equal(currentPreview(),null);assert.equal(activeGreeting(new Date(2026,11,7)),null);assert.equal(activeTrail(new Date(2026,11,7)),null);
  const day=new Date(2026,11,25,10);
  const first=nextReading(day);assert.equal(first,seasonAnswerIndex('christmas'),'first reading on the day is the greeting');
  for(let i=0;i<40;i++)assert(nextReading(day)<21,'afterwards only the die');
  assert(nextReading(new Date(2026,11,7))<21,'an ordinary day is a fair die');
  assert.equal(nextReading(new Date(2026,9,7,9)),seasonAnswerIndex('birthday'),'on October 7 the first reading says it is my birthday');for(let i=0;i<40;i++)assert(nextReading(new Date(2026,9,7,9))<21);
  assert.deepEqual(activeTrail(new Date(2026,9,7)),['i','^','.']);
  const text=shellCommand('season xmas','en',false,0,new Date(2026,11,7)).text;assert.match(text,/preview: christmas/);assert.match(text,/nothing is saved/);
  assert.equal(currentPreview().id,'christmas');assert.equal(activeGreeting(new Date(2026,11,7)).id,'christmas');assert.deepEqual(activeTrail(new Date(2026,11,7)),['*','+','.']);
  assert.equal(nextReading(new Date(2026,11,7)),seasonAnswerIndex('christmas'),'a new preview arms the reading again');
  const rev=currentPreview().rev;shellCommand('season xmas','en');assert(currentPreview().rev>rev,'the same preview can be sent again');
  assert.match(shellCommand('season pi','zh').text,/預覽：pi/);assert.equal(activeGreeting(new Date(2026,11,7)).kind,'pi');
  assert.match(shellCommand('season','en',false,0,new Date(2026,11,7)).text,/season christmas \| newyear \| lny \| pi \| birthday/);
  assert.match(shellCommand('season nope','en').text,/unknown season: nope/);
  assert.equal(shellCommand('season nope','en',true),null,'on the AI page an unknown word is still a question');
  assert.equal(shellCommand('what season is it?','en',true),null);assert.match(shellCommand('season lny','en',true).text,/preview: lny/);
  assert.match(shellCommand('season off','en').text,/preview ended/);assert.equal(currentPreview(),null);assert.equal(activeGreeting(new Date(2026,11,7)),null);assert.equal(activeTrail(new Date(2026,11,7)),null);
  assert.match(shellCommand('season','en',false,0,day).text,/today: christmas/);
  assert.equal(shellCommand('fortune','en',false,0,day)?.text.length>0,true);
  assert(!/season/.test(shellCommand('help','en').text),'secret command: not in help');
  assert.match(shellCommand('ls .eggs','en').text,/32 \[locked\]/);}
 console.log('PASS seasonal greetings: dates for every year 2000-2100, Lunar New Year table, previews, notices, oracle reading, trail glyphs, secret command');
}finally{rmSync(dir,{recursive:true,force:true});}
