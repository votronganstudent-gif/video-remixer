const {test}=require('node:test');const assert=require('node:assert/strict');const p=require('./physics');
test('ballistic arc reaches target and arrives downwards',()=>{const a=p.solveArc(0,0,2,10);assert.equal(a.v0,10);assert.equal(p.position(0,a.v0,10,2),0);assert.equal(a.arrivalVelocity,-10);});
test('restitution constrains consecutive beats',()=>{const impacts=[{time:0,height:0},{time:2,height:0},{time:3,height:0}];assert.equal(p.validateImpacts(impacts,{gravity:10,restitution:.5}).valid,true);assert.equal(p.validateImpacts(impacts,{gravity:10,restitution:.8}).valid,false);});
test('rejects invalid times',()=>{assert.throws(()=>p.validateImpacts([{time:1,height:0},{time:1,height:0}]));});
