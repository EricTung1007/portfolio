// The RSS feeds must list exactly the posts the Weekly page lists, in the same order.
import assert from 'node:assert/strict';
import {writeFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const root=new URL('..',import.meta.url).pathname;
const work=mkdtempSync(join(tmpdir(),'feed-test-')),entry=join(work,'entry.ts'),out=join(work,'feed.mjs');
writeFileSync(entry,`export {buildFeeds} from '${root}vite-feed';export {isReleased} from '${root}src/post-parse';`);
execFileSync(join(root,'node_modules/.bin/esbuild'),[entry,'--bundle','--platform=node','--format=esm','--external:vite','--log-level=warning','--outfile='+out],{stdio:'inherit'});
const {buildFeeds,isReleased}=await import(out);

// Release rules (same function the Weekly page uses).
assert.equal(isReleased({date:'2026-01-02'},'2026-01-03'),true);
assert.equal(isReleased({date:'2026-01-02',draft:'true'},'2026-01-03'),false);
assert.equal(isReleased({date:'bad'},'2026-01-03'),false);
assert.equal(isReleased({date:'2026-01-02',publish_on:'2026-01-04'},'2026-01-03'),false);
assert.equal(isReleased({date:'2026-01-02',publish_on:'2026-01-03'},'2026-01-03'),true);
assert.equal(isReleased({date:'2026-01-02',publish_on:'soon'},'2026-01-03'),false);

// A small fixture site: one released post with a translation, one scheduled, one draft, one without translation.
const fixture=join(work,'site');mkdirSync(join(fixture,'content/posts/zh'),{recursive:true});
const post=(file,meta,body='First paragraph & <b>markup</b>.\n\nSecond.')=>writeFileSync(join(fixture,'content/posts',file),'---\n'+Object.entries(meta).map(([k,v])=>k+': '+v).join('\n')+'\n---\n\n'+body);
post('old.md',{title:'"Old & <Plain>"',date:'2026-11-01',category:'Journal',tags:'[a, b]'});
post('new.md',{title:'New post',date:'2026-12-01',category:'Technology',tags:'[ai]'});
post('later.md',{title:'Scheduled',date:'2026-12-20',publish_on:'2026-12-20',category:'Journal'});
post('draft.md',{title:'Draft',date:'2026-12-02',draft:'true',category:'Journal'});
writeFileSync(join(fixture,'content/posts/zh/new.md'),'---\ntitle: 新文章\ndate: 2026-12-01\ncategory: Technology\n---\n\n中文第一段。');
const feeds=buildFeeds(fixture,'https://example.test/site/','2026-12-10');
const titles=xml=>[...xml.matchAll(/<item>[\s\S]*?<title>(.*?)<\/title>/g)].map(m=>m[1]);
assert.deepEqual(titles(feeds.en),['New post','Old &amp; &lt;Plain&gt;'],'English feed: newest first, no draft, no scheduled post');
assert.deepEqual(titles(feeds.zh),['新文章','Old &amp; &lt;Plain&gt;（英文原文）'],'Chinese feed: translation when it exists, marked English otherwise');
assert.match(feeds.en,/<link>https:\/\/example\.test\/site\/#\/writing\/new<\/link>/,'item links open the article route');
assert.match(feeds.en,/<atom:link href="https:\/\/example\.test\/site\/feed\.xml" rel="self"/);
assert.match(feeds.zh,/<atom:link href="https:\/\/example\.test\/site\/feed\.zh\.xml" rel="self"/);
assert.match(feeds.en,/<pubDate>Tue, 01 Dec 2026 00:00:00 GMT<\/pubDate>/);
assert.match(feeds.en,/<lastBuildDate>Tue, 01 Dec 2026 00:00:00 GMT<\/lastBuildDate>/,'last build date is the newest post, not the clock');
assert.match(feeds.en,/<description>First paragraph &amp; &lt;b&gt;markup&lt;\/b&gt;\.<\/description>/,'markup in text is escaped');
assert.match(feeds.en,/<category>ai<\/category>/);
assert.match(feeds.en,/<language>en<\/language>/);assert.match(feeds.zh,/<language>zh-TW<\/language>/);
assert(buildFeeds(fixture,'https://example.test/site/','2026-12-20').en.includes('Scheduled'),'a scheduled post appears on its day');
assert.equal(buildFeeds(fixture,'https://example.test/site/','2026-12-10').en,feeds.en,'same inputs give identical bytes');

// The real content builds, and every feed item is a released English article.
const real=buildFeeds(root);
for(const lang of ['en','zh']){assert(real[lang].startsWith('<?xml version="1.0" encoding="UTF-8"?>'));assert.equal((real[lang].match(/<item>/g)||[]).length,(real.en.match(/<item>/g)||[]).length,lang+' feed has every post');}
assert((real.en.match(/<item>/g)||[]).length>0,'real feed has articles');
console.log('PASS RSS feeds: '+(real.en.match(/<item>/g)||[]).length+' real items, release rules, escaping, translation fallback');
