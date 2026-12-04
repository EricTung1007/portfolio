import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify} from './ci-scope.mjs';
import {releaseDate,shouldDeploy} from './scheduled-release.mjs';
test('only known documentation can bypass the build',()=>{
  assert.equal(classify(['README.md','docs/a.md']),'docs');
  assert.equal(classify(['content/posts/a.md','content/posts/zh/a.md','HANDOFF.md']),'content');
  for(const paths of [[],['src/App.tsx'],['.github/workflows/ci.yml'],['package-lock.json'],['content/posts/a.md','public/CV.pdf'],['docs/example.js'],['scripts/test-ci-planning.mjs']])assert.equal(classify(paths),'full');
});
test('scheduled release detection and conservative fallback',()=>{
  const sha='a'.repeat(40),today='2026-12-04',previous={commit:sha,date:'2026-12-03'};
  assert.equal(releaseDate('---\r\npublish_on: "2026-12-04"\r\n---\r\nbody'),today);
  assert.equal(releaseDate('---\npublish_on: 2026-12-04\n---'),today);
  assert.equal(releaseDate('body\npublish_on: 2026-12-04'),null);
  assert.equal(shouldDeploy(previous,sha,today,[]),false);
  assert.equal(shouldDeploy(previous,sha,today,['2026-12-03','2026-12-05']),false);
  assert.equal(shouldDeploy(previous,sha,today,[today]),true);
  assert.equal(shouldDeploy(null,sha,today,[]),true);
  assert.equal(shouldDeploy(previous,'b'.repeat(40),today,[]),true);
  assert.equal(shouldDeploy({...previous,date:'2026-12-05'},sha,today,[]),true);
});
