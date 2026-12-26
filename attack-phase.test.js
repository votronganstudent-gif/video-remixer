const {test}=require('node:test'),assert=require('node:assert/strict'),{compare}=require('./attack-phase');
test('a steady sinusoid has little complex change across analysis windows',()=>{const sr=22050,f=440,s=Float32Array.from({length:sr},(_,i)=>.2*Math.sin(2*Math.PI*f*i/sr));const r=compare(s,sr,.5,69);assert.ok(r.complexChange<.01);});
test('a phase reversal produces measurable complex change',()=>{const sr=22050,f=440,s=Float32Array.from({length:sr},(_,i)=>.2*(i<sr*.5?1:-1)*Math.sin(2*Math.PI*f*i/sr));const r=compare(s,sr,.5,69);assert.ok(r.complexChange>.95);});
test('returns no measurement when a full window is unavailable',()=>{assert.equal(compare(new Float32Array(22050),22050,.03,69),null);});
