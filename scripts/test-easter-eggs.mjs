import assert from 'node:assert/strict';
import {shellCommand,publicChecksum} from '/tmp/easter-eggs.mjs';
assert.match(shellCommand('ls -a','en').text,/\.answer.*\.plan.*\.sig/);
assert.equal(shellCommand('cat .answer','zh').href,'#/writing/.answer');
// 42 asked the hex way leads to the file; on the AI page only an explicit shell prompt does.
assert.match(shellCommand('echo $((0x2A))','en').text,/^42/);assert.match(shellCommand('printf %x 42','en').text,/^2a/);assert.equal(shellCommand('echo 0x2A','en').href,'#/writing/.answer');
assert.equal(shellCommand('echo 0x2A','en',true),null);assert.equal(shellCommand('$ echo 0x2A','en',true).href,'#/writing/.answer');assert.match(shellCommand('echo hello','en').text,/command not found/);
assert.match(shellCommand('uptime','en',false,42000).text,/42s/);
assert.match(publicChecksum(),/^[0-9a-f]{8}$/);
assert.equal(shellCommand('What does Eric do?','en',true),null);
assert.match(shellCommand('whoami','en',true).text,/Eric Tung/);// commands work on the AI page since the docked terminal
assert.match(shellCommand('$ whoami','en',true).text,/Eric Tung/);
assert.equal(shellCommand('rm -rf /','en',true),null);
assert.match(shellCommand('rm -rf /','en').text,/command not found/);
assert.equal(shellCommand('clear','en').action,'clear');
assert.equal(shellCommand('exit','en').action,'exit');
console.log('PASS read-only hidden shell, actual uptime and public checksum, isolated profile questions');

assert.equal(shellCommand('gravity enabled','en',true).action,'gravity');assert.equal(shellCommand('gravity moon','zh').action,'moon');assert.equal(shellCommand('gravity zero','en',true).action,'zero');assert.equal(shellCommand('what is gravity?','en',true),null);

assert.equal(shellCommand('reverse gravity','en',true).action,'reverse');assert.equal(shellCommand('cat .dream','en',true).href,'#/writing/.dream');assert.equal(shellCommand('time travel','en',true).href,'#/writing/.history');assert.equal(shellCommand('sudo','en',true).text,'You are already free.');assert.equal(shellCommand('cat .morse','en',true).action,'morse');

// Manual pages: each page is real, bilingual and consistent with the command it describes.
{
 const man=(q,lang='en',chat=false)=>shellCommand(q,lang,chat);
 assert.match(man('man').text,/What manual page do you want\?/);
 assert.match(man('man','zh').text,/哪一頁手冊/);
 const index=man('man portfolio').text;
 assert.match(index,/^portfolio\(7\)/);assert.equal(man('help').text.includes('man <command>'),true);
 // Everyday pages listed in the index all open, in both languages, with the same sections.
 const names=index.split('\n').filter(l=>/^[a-z.]+ {2,}\S/.test(l)).map(l=>l.split(/ +/)[0]);
 assert(names.length>=20,'index lists the everyday pages');
 for(const n of names)for(const lang of ['en','zh']){const page=man('man '+n,lang).text;assert(!/No manual entry|沒有這一頁/.test(page),n+' '+lang);assert(page.startsWith(n+'(1)'),n+' header');assert.equal(page.split('\n').filter(l=>/^[A-Z ]+$|^(名稱|用法|說明|範例|另見)$/.test(l)).length,5,n+' '+lang+' sections');}
 // Every command that Tab completes has a page, except those that only take a file argument.
 for(const word of ['whoami','pwd','cd','ls','tree','grep','wc','diff','checksum','find','clear','exit','sbar','instrument','moon','forget','gravity','billiards','disassemble','git','time travel','pool','rss','man','fortune','date','uptime','reboot'])assert(!/No manual entry/.test(man('man '+word).text),'page for '+word);
 // Examples on a page really run: the first example of each page must not be "command not found".
 for(const ex of ['cat projects','grep AI experience','wc -l projects','diff profile.en profile.zh','checksum profile.en','ls -a','ls weekly','cd research','tree'])assert(!/command not found|no such file/.test(man(ex).text),'example '+ex);
 // Unknown page, suggestion, aliases, and no leak of hidden files or secrets.
 assert.match(man('man gravty').text,/No manual entry for gravty\ndid you mean: man gravity$/);
 assert.match(man('man zzzzzzzz').text,/try man portfolio/);
 assert.equal(man('man pool').text,man('man billiards').text);assert.equal(man('man time travel').text,man('man time-travel').text);
 for(const secret of ['.answer','.dream','morse','sudo','uname','.sig','.plan'])assert.match(man('man '+secret).text,/No manual entry/,secret+' has no page');
 assert(!/morse|sudo|\.dream|\.answer/i.test(index),'index does not spoil hidden commands');
 // On the AI page a plain question stays a question. A real page runs.
 assert.equal(man('man page of the weekly','en',true),null);assert.equal(man('man','en',true),null);assert.equal(man('man foo','en',true),null);
 assert.match(man('man ls','en',true).text,/^ls\(1\)/);assert.match(man('$ man foo','en',true).text,/No manual entry/);
 assert.match(man('rss','en').text,/feed\.xml/);assert.match(man('rss','zh').href,/feed\.zh\.xml$/);assert.equal(man('rss','en').href,'./feed.xml');
 console.log('PASS manual pages, index, aliases, misses, AI-page routing, rss command');
}
