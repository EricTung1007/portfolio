import assert from 'node:assert/strict';
import {moonPhase,moonPath,editDistance,suggestRoute,readMinutes,daysAgo,dateNote,fnv1a,isNight,isNursesDay,isMagritteDay,zoneOverlap,zoneText} from '/tmp/hidden-helpers.mjs';
// Moon: known full moon 2000-01-21 and new moon 2000-02-05 (within a day of the mean cycle)
assert(moonPhase(new Date('2000-01-21T04:40:00Z')).illumination>.97);
assert(moonPhase(new Date('2000-02-05T13:03:00Z')).illumination<.03);
assert(moonPhase(new Date('2000-01-14T00:00:00Z')).waxing);
assert.equal(moonPath(0).d,'');assert(moonPath(.5).d.startsWith('M2 8'));assert.equal(moonPath(.75).flip,true);
// Distance and suggestions
assert.equal(editDistance('weekly','weekly'),0);assert.equal(editDistance('wekly','weekly'),1);
const routes=[{name:'work'},{name:'weekly'},{name:'chat'}];
assert.equal(suggestRoute('wekly',routes).name,'weekly');assert.equal(suggestRoute('chta',routes).name,'chat');assert.equal(suggestRoute('zzzzzzzz',routes),null);
// Reading time and dates
assert.equal(readMinutes('word '.repeat(440)),2);assert.equal(readMinutes('一'.repeat(900)),2);assert.equal(readMinutes(''),1);
assert.equal(daysAgo('2026-11-20',new Date('2026-12-04T10:00:00Z')),14);
assert.match(dateNote('2026-11-20','a b c','en',new Date('2026-12-04T10:00:00Z')),/14 days ago · 1 min read/);
assert.match(dateNote('2026-11-20','a b c','zh',new Date('2026-12-04T10:00:00Z')),/14 天前/);
// Checksum: same function as the shell's, known FNV-1a vectors
assert.equal(fnv1a(''),'811c9dc5');assert.equal(fnv1a('a'),'e40c292c');
// Calendar
assert(isNight(new Date(2026,11,4,1,0)));assert(!isNight(new Date(2026,11,4,5,0)));
assert(isNursesDay(new Date(2026,4,12)));assert(!isNursesDay(new Date(2026,4,13)));
assert(isMagritteDay(new Date(2026,10,21)));assert(!isMagritteDay(new Date(2026,10,22)));
// Time zones, minutes east of UTC. Taiwan is +480.
assert.equal(zoneOverlap(480).diff,0);
let z=zoneOverlap(-300);// New York (EST): 13 h apart, no shared 09:00-18:00 hours
assert.equal(z.diff,13);assert.equal(z.overlap,null);
z=zoneOverlap(0);// London: Taiwan is 8 h aheadassert.equal(z.diff,8);assert.equal(z.overlap.from,9);assert.equal(z.overlap.to,10);
z=zoneOverlap(330);// India
assert.equal(z.diff,2.5);assert.equal(z.overlap.from,9);assert.equal(z.overlap.to,15.5);
z=zoneOverlap(-480);// Los Angeles: wraps past midnight
assert.equal(z.overlap.from,17);assert.equal(z.overlap.to,18);
assert.match(zoneText(0,'en'),/Taiwan is 8 h ahead of you/);assert.match(zoneText(480,'en'),/Eric’s time zone/);
assert.match(zoneText(540,'zh'),/台灣比你慢 1 小時/);
console.log('PASS moon, route suggestions, read time, dates, checksum, calendar, time zones');
