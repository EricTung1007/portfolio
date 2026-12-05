import assert from 'node:assert/strict';
import {shellCommand,publicChecksum} from '/tmp/easter-eggs.mjs';
assert.match(shellCommand('ls -a','en').text,/\.answer.*\.plan.*\.sig/);
assert.equal(shellCommand('cat .answer','zh').href,'#/writing/.answer');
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
