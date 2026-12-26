const {test}=require('node:test');const assert=require('node:assert/strict');const {peaks,makeMap,sourceAt}=require('./core');
test('detects separated peaks',()=>{const values=Array(100).fill(0);values[20]=4;values[50]=3;assert.deepEqual(peaks(values,.1,.5).map(x=>x.time),[2,5]);});
test('maps events in order and interpolates',()=>{const map=makeMap([{time:2},{time:4}],[{time:2.2},{time:4.2}],6,8);assert.equal(map.length,4);assert.equal(sourceAt(map,2.2),2);assert.ok(map.every((a,i)=>i===0||(a.target>map[i-1].target&&a.source>map[i-1].source)));});
test('short music truncates source',()=>{const map=makeMap([],[],10,4);assert.equal(map.at(-1).source,4);assert.equal(map.at(-1).target,4);});
