const {test}=require('node:test'),assert=require('node:assert/strict');global.SceneEngine=require('./scene-engine');global.SlidingRail=require('./sliding-rail');global.RailClearance=require('./rail-clearance');require('./hybrid-motion');require('./hybrid-planner');
test('replans supplied music with continuous rail segments and checks',()=>{const notes=require('./analysis/ai-song-output.json').times.split(/[\s,;]+/).map(Number),times=notes.map(t=>t-notes[0]+.6),scene=global.HybridPlanner.plan(times,{endTime:.6+54.508854166666666-notes[0]});assert.equal(scene.events.length,140);assert.equal(scene.guides.length,7);assert.equal(scene.conflicts.length,0);assert.equal(scene.railFailures.length,0);for(const e of scene.events){const a=global.HybridMotion.stateAt(scene,e.time-1e-7),b=global.HybridMotion.stateAt(scene,e.time+1e-7);assert.ok(Math.hypot(a.x-e.x,a.y-e.y)<1e-4);assert.ok(Math.hypot(b.x-e.x,b.y-e.y)<1e-4);}});
test('rejects unsorted, too-close and invalid timelines',()=>{for(const a of [[],[1,.5],[1,1.01],[-1],[NaN]])assert.throws(()=>global.HybridPlanner.plan(a));});
test('replans another rhythm and reports potential collisions instead of hiding them',()=>{const clear=global.HybridPlanner.plan([.6,1,2.1,2.5,2.9],{endTime:3.2});assert.equal(clear.guides.length,1);assert.equal(clear.conflicts.length,0);const retry=HybridPlanner.plan([.6,.82,1.04,2.14,2.36,3.46],{endTime:3.76});
assert.deepEqual(retry.conflicts,[]);
const blocked=HybridPlanner.plan([.6,.72,.84,2.14,2.36,3.46],{endTime:3.76});
assert.ok(blocked.conflicts.some(c=>c.kind==='ballistic-key'));});

test('rebuilds the 165 onset timeline around key 67 without retiming or dropping rails',()=>{
  const song=require('./analysis/music-before.json');
  const notes=song.times.split(',').map(Number),times=notes.map(t=>t-notes[0]+.6);
  const scene=HybridPlanner.plan(times,{endTime:.6+song.duration-notes[0]});
  assert.deepEqual(scene.events.map(e=>e.time),times);
  assert.equal(scene.guides.length,7);
  assert.deepEqual(scene.conflicts,[]);
  global.PrismCollision3D=require('./prism-collision-3d');
  global.ObbSweep3D=require('./obb-sweep-3d');
  global.RigidSphere3D=require('./rigid-sphere-3d');
  const audit=require('./scene-audit-3d').audit(scene);
  assert.equal(audit.impacts,165);
  assert.deepEqual(audit.findings,[]);
});
