// Seasonal greetings. Pure date logic: no DOM, no React, tested in Node.
// Four seasons: Christmas, New Year, Lunar New Year, Pi Day. The visitor's own calendar date decides.
export type Lang='en'|'zh';
export type SeasonKind='christmas'|'newyear'|'lny'|'pi'|'birthday';
export type Greeting={id:string;kind:SeasonKind;label:string;en:string;zh:string};

// Lunar New Year (month 1, day 1) for 2000-2100, as days after January 21, in base 36.
// Taken from the published Chinese calendar tables (two independent tables agree).
// The browser's own Chinese calendar (Intl) is wrong for 2027 and 2030, so it is not used.
const LNY='f3mb1j8sh5od2kati7qf4mb1k8rg5nd2lati7pe3mb1k9rg5oc2lbti7pe3mc0j8rf5od2lath6pf3mc1j8rg5od3k9sh6pf4mb0j';
export const LNY_FIRST=2000,LNY_LAST=2100;
const day=(y:number,m:number,d:number)=>Math.round(Date.UTC(y,m-1,d)/864e5);
/** The Gregorian date of Lunar New Year, or null outside the table. */
export function lunarNewYear(year:number){
 if(!Number.isInteger(year)||year<LNY_FIRST||year>LNY_LAST)return null;
 const n=parseInt(LNY[year-LNY_FIRST],36),date=new Date(Date.UTC(year,0,21+n));
 return {month:date.getUTCMonth()+1,day:date.getUTCDate()};
}
const ZODIAC={
 en:['Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat','Monkey','Rooster','Dog','Pig'],
 zh:['鼠','牛','虎','兔','龍','蛇','馬','羊','猴','雞','狗','豬'],
};
export const zodiac=(year:number,lang:Lang)=>ZODIAC[lang][(((year-4)%12)+12)%12];
const ZH_DAY=['','','二','三','四','五'];
const PI='3.14159265358979';

/** Greeting for one id. `year` is the Gregorian year the greeting names (New Year, the animal of Lunar New Year). */
export function makeGreeting(id:string,year:number):Greeting|null{
 const animal=zodiac(year,'en'),tier=zodiac(year,'zh');
 switch(id){
 case 'christmas-eve':return {id,kind:'christmas',label:'christmas eve',
  en:'Christmas Eve. If you are on shift tonight, thank you. Merry Christmas.',
  zh:'平安夜。如果你今晚值班，謝謝你。聖誕快樂。'};
 case 'christmas':return {id,kind:'christmas',label:'christmas',
  en:'Merry Christmas. Wherever you are, I hope it is warm.',
  zh:'聖誕快樂。不論你在哪裡，希望那裡是暖的。'};
 case 'newyear':return {id,kind:'newyear',label:'new year',
  en:'Happy New Year. '+year+' starts as a clean commit.',
  zh:'新年快樂。'+year+' 從一個乾淨的 commit 開始。'};
 case 'lny-eve':return {id,kind:'lny',label:'lunar new year eve',
  en:'Lunar New Year’s Eve. Go home if you can. Eat well.',
  zh:'除夕。能回家就回家，好好吃一頓。'};
 case 'lny':return {id,kind:'lny',label:'lunar new year',
  en:'Happy Lunar New Year. Year of the '+animal+'. Health and good luck to you and yours.',
  zh:'新年快樂，'+tier+'年大吉。祝你和家人平安健康。'};
 case 'birthday':return {id,kind:'birthday',label:'birthday',
  en:'Today is my birthday. Thank you for spending a little of it here.',
  zh:'今天是我的生日。謝謝你把一小段時間留在這裡。'};
 case 'pi':return {id,kind:'pi',label:'pi day',
  en:'Happy Pi Day. '+PI+', and the digits keep going.',
  zh:'圓周率日快樂。'+PI+'，後面還有很多位。'};
 }
 const later=id.match(/^lny-([2-5])$/);
 if(later){const n=Number(later[1]);return {id,kind:'lny',label:'lunar new year day '+n,
  en:'Lunar New Year, day '+n+'. Rest well.',zh:'大年初'+ZH_DAY[n]+'。好好休息。'};}
 return null;
}
export const GREETING_IDS=['christmas-eve','christmas','newyear','lny-eve','lny','lny-2','lny-3','lny-4','lny-5','pi','birthday'] as const;

/** What the calendar says on this local date. Always a real date, never a preview. */
export function greetingOn(date:Date):Greeting|null{
 const y=date.getFullYear(),m=date.getMonth()+1,d=date.getDate();
 if(m===12&&d===24)return makeGreeting('christmas-eve',y);
 if(m===12&&d===25)return makeGreeting('christmas',y);
 if(m===1&&d===1)return makeGreeting('newyear',y);
 if(m===3&&d===14)return makeGreeting('pi',y);
 if(m===10&&d===7)return makeGreeting('birthday',y);
 const lny=lunarNewYear(y);
 if(lny){
  const offset=day(y,m,d)-day(y,lny.month,lny.day);
  if(offset===-1)return makeGreeting('lny-eve',y);
  if(offset===0)return makeGreeting('lny',y);
  if(offset>=1&&offset<=4)return makeGreeting('lny-'+(offset+1),y);
 }
 return null;
}

const ALIASES:Record<string,string>={
 xmas:'christmas','christmas-day':'christmas',xmaseve:'christmas-eve','xmas-eve':'christmas-eve',
 ny:'newyear','new-year':'newyear',jan1:'newyear','1/1':'newyear',
 cny:'lny','lunar-new-year':'lny','lunar':'lny',chuxi:'lny-eve','lny-1':'lny',
 'pi-day':'pi','3.14':'pi','3/14':'pi',
 bday:'birthday','birth-day':'birthday','10/7':'birthday','oct-7':'birthday',oct7:'birthday',
};
/** A typed name, or the `season` URL value, to a greeting id. */
export function parsePreview(text:string|null|undefined):string|null{
 const q=(text??'').trim().toLowerCase().replace(/[\s_]+/g,'-');
 if(!q)return null;
 const id=ALIASES[q]??q;
 return (GREETING_IDS as readonly string[]).includes(id)?id:null;
}
/** The year a preview names: this year, or next year once this year's Lunar New Year week is over. */
export function previewYear(id:string,now:Date){
 const y=now.getFullYear();
 if(!id.startsWith('lny'))return y;
 const lny=lunarNewYear(y);
 return lny&&day(y,now.getMonth()+1,now.getDate())>day(y,lny.month,lny.day)+4?y+1:y;
}

/** Cursor-trail glyphs, strongest first. The default trail is o > _ and is kept elsewhere. */
export function trailGlyphs(kind:SeasonKind,year:number):readonly [string,string,string]{
 if(kind==='christmas')return ['*','+','.'];
 if(kind==='lny')return ['8','*','.'];// 8 sounds like 發, fortune: and this is an eight ball
 if(kind==='pi')return ['3','1','4'];
 if(kind==='birthday')return ['i','^','.'];// a candle, its flame, a spark
 const digits=[...new Set(String(year))];
 return [digits[0]??'2',digits[1]??'0',digits[2]??'1'];
}
