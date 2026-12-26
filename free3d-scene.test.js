const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('./free3d-scene'),R=require('./rigid-sphere-3d');
const times=[.6,.83,1.06,1.29,1.52];
test('3D route follows gravity and impulses at each scheduled key',()=>{const s=F.build(times,{endTime:1.8});assert.deepEqual(s.findings,[]);assert.equal(s.events.length,times.length);for(let i=0;i<times.length;i++){const e=s.events[i],f=s.flights.find(f=>Math.abs(f.time+f.duration-e.time)<1e-8),pre=R.advanceFree(f.state,f.duration,s.gravity),post=R.impact(pre,e.normal,{restitution:s.restitution,friction:.018});for(let j=0;j<3;j++){assert.ok(Math.abs(pre.position[j]-e.position[j])<1e-9);assert.ok(Math.abs(post.velocity[j]-e.postVelocity[j])<1e-9);}assert.ok(Math.hypot(...post.velocity)<=Math.hypot(...pre.velocity)+1e-9);}const p=s.events.map(e=>e.position),a=p[1].map((v,i)=>v-p[0][i]),b=p[2].map((v,i)=>v-p[0][i]),c=p[3].map((v,i)=>v-p[0][i]),det=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);assert.ok(Math.abs(det)>1e-4,'route must not lie in one plane');assert.deepEqual(F.stateAt(s,times[1]).velocity,s.events[1].postVelocity);});
test('rejects unordered or impossibly dense event times',()=>{assert.throws(()=>F.build([.5,.4]));assert.throws(()=>F.build([.5,.51]));});

test('rolling contact and release conserve tangential velocity and spin',()=>{
  const s=F.build([.6,1.6,2.6,3.6,4.6]);
  assert.deepEqual(s.findings,[]);
  assert.ok(s.rails.length>1);
  for(const r of s.rails){
    const mid=F.stateAt(s,(r.start+r.end)/2),[x,y,z]=mid.velocity,[a,b,c]=mid.angularVelocity;
    assert.ok(Math.hypot(x-c*s.radius,y,z+a*s.radius)<1e-7);
    assert.ok(Math.abs(mid.position[1]+s.radius+.025-r.center[1])<1e-8);
    const exit=F.stateAt(s,r.end);
    assert.deepEqual(exit.velocity,mid.velocity);
    assert.deepEqual(exit.angularVelocity,mid.angularVelocity);
  }
});

test('changing the reference changes the path and solids without moving notes',()=>{
 const a=F.build(times,{rules:{turns:[1],half:.15,side:1}}),b=F.build(times,{rules:{turns:[-1],half:.21,side:-1}});
 assert.deepEqual(a.events.map(e=>e.time),b.events.map(e=>e.time));
 assert.notDeepEqual(a.events[1].position,b.events[1].position);
 assert.notEqual(a.boxes[0].half[0],b.boxes[0].half[0]);
});
