import assert from 'node:assert/strict';
import {recommendedTier,chooseBrowserModel} from '/tmp/browser-capability.mjs';
assert.equal(recommendedTier('ios'),'mobile');assert.equal(recommendedTier('android'),'mobile');assert.equal(recommendedTier('macos'),'small');
assert.match(chooseBrowserModel('mobile',{gpuAvailable:true,supportsF16:true,note:''}),/Qwen2.5-0.5B.*q4f16/);
assert.match(chooseBrowserModel('mobile',{gpuAvailable:true,supportsF16:false,note:''}),/q4f32/);
assert.equal(chooseBrowserModel('small',{gpuAvailable:true,supportsF16:false,note:''}),null);
assert.equal(chooseBrowserModel('mobile',{gpuAvailable:false,supportsF16:false,note:''}),null);
console.log('PASS mobile recommendation, capability gating and compatibility model IDs');
