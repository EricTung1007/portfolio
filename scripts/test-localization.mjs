import assert from 'node:assert/strict';
import {localizedKnowledge,missingProfileTranslations} from '/tmp/localization.mjs';
assert.deepEqual(missingProfileTranslations(),[]);
const en=localizedKnowledge('en'),zh=localizedKnowledge('zh');
assert.equal(zh.projects.length,en.projects.length);assert.equal(zh.projects[0].link,en.projects[0].link);assert.equal(zh.publications[0].doi,en.publications[0].doi);assert.equal(zh.education[0].degree,'護理學士');assert.match(zh.projects[1].description[0],/中英雙語/);
console.log('PASS complete profile translation coverage and stable links');
