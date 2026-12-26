const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('./concert');
const E=require('./scene-engine');
const S=require('./sliding-rail');
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const times=[.221,.58,.94,1.30,2.02,2.206,2.38,2.566,2.752,2.926,3.111,3.471,3.831,4.191,4.911,5.097,5.283,5.457,5.642,5.817,6.002,6.362,6.722,7.082,7.465];
test('Concert · benchmark 8 s, Newton impulses and swept key clearance',()=>{
  const s=C.build(times,{endTime:8});
  assert.deepEqual(s.events.map(k=>k.time),times);
  const transitions=s.rails.filter(r=>r.t>0);
  for(const i of [3,13]){
    const arc=transitions.find(r=>r.t>=times[i]&&r.t+r.d<=times[i+1]);
    assert.ok(arc&&arc.d>=.30);
  }
  assert.ok(transitions.every(r=>r.t>=times[3]));
  const runs=s.events.slice(1,-1).filter((e,i)=>e.postVx*s.events[i].postVx>0);
  assert.ok(runs.length<=2);
  assert.ok(s.events.some(k=>k.vy<0));
  for(const e of s.events){
    const p=C.stateAt(s,e.time);
    near(p.x,e.x);near(p.y,e.y);
    near(p.vx,e.postVx);near(p.vy,e.vy);
    near(Math.hypot(e.surfaceX-p.x,e.surfaceY-p.y),s.radius);
    near(e.postVx*e.nx+e.vy*e.ny,-e.restitution*(e.preVx*e.nx+e.preVy*e.ny));
    near((e.postVx-e.preVx)*e.ny,(e.vy-e.preVy)*e.nx);
    for(const f of s.parts)if(!f.guide)assert.equal(E.sweepKey(s,{...f.p,postVx:f.p.vx},f.d,e,e.thick),null);
  }
  for(const [i,f] of s.parts.entries()){
    if(i){
      const prev=s.parts[i-1].end;
      near(prev.x,f.p.x);near(prev.y,f.p.y);near(prev.angle,f.p.angle);
      if(f.guide||s.parts[i-1].guide){near(prev.vx,f.p.vx);near(prev.vy,f.p.vy)}
    }
    if(!f.guide)near(f.end.vy,f.p.vy+s.gravity*f.d);
    else for(const [j,pt] of f.points.entries()){
      const p=C.stateAt(s,f.t+f.d*j/(f.points.length-1));
      near(Math.hypot(p.x-pt.x,p.y-pt.y,s.span),s.radius+s.rod);
    }
  }
});
test('Concert · deterministic guide queries after seeking, with and without cache',()=>{
  const input={speed:3,omega:7,theta:.54,curvature:-.68};
  const a=S.makeRail(input),b=S.makeRail({...input,cacheSteps:true});
  for(const t of [.0391,.1426,.15,.3438,.051,.35,.355,.26]){
    const p=a.stateAt(t),q=b.stateAt(t);
    for(const k of ['x','y','vx','vy','angularVelocity','angle'])near(p[k],q[k]);
  }
});
test('Concert · rejects unsafe timing, keeps last note on a long coda',()=>{
  assert.throws(()=>C.build([.22,.24]));
  assert.throws(()=>C.build([.22,.42],{endTime:.3}));
  const s=C.build([.32,.52,.72,.92,1.15,1.4,1.7],{endTime:3.9});
  assert.ok(s.parts.at(-1).guide);
  assert.ok(Number.isFinite(C.stateAt(s,3.9).x));
});
const Space=require('./concert-space');
const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
test('Concert · 3D flight joins meet each tilted key at the exact contact point',()=>{
  const s=C.build(times,{endTime:8});
  assert.ok(s.geometry.depth>.01);
  assert.ok(s.geometry.rods>7*times.length);
  assert.ok(s.geometry.railChecks>0);
  for(const e of s.events){
    const {position,normal,before,after,surface,restitution,box}=e.spatial;
    const hit=C.stateAt(s,e.time),prior=C.stateAt(s,e.time-1e-6);
    near(dot(after,normal),-restitution*dot(before,normal));
    const impulse=dot(before,normal)*(1+restitution);
    for(let j=0;j<3;j++){
      near(hit.position[j],position[j]);
      near(hit.velocity[j],after[j]);
      near(prior.velocity[j],before[j],1.1e-5);
      near(prior.position[j],position[j]-before[j]*1e-6);
      near(after[j],before[j]-normal[j]*impulse);
      near(position[j]+normal[j]*s.radius,surface[j]);
      near(dot(box.axes[j],box.axes[j]),1);
    }
  }
  for(const r of s.rails){
    assert.ok(r.rods.length>=4);
    const middle=C.stateAt(s,r.t+r.d/2);
    near(middle.velocity[2],0);
    near(middle.position[2],r.path[0][2]);
  }
});
test('Concert · rod clearance catches crossings between frames and near endpoints',()=>{
  const d=Space.separation;
  near(d([-10,0,0],[10,0,0],[0,-.5,0],[0,1,0]),0);
  near(d([1,0,0],[1,0,0],[0,-1,0],[0,1,0]),1);
  near(d([0,0,0],[0,0,2],[0,.2,-2],[0,.2,1]),.2);
  near(d([0,0,0],[0,0,1],[0,0,2],[0,0,3]),1);
});
test('Concert · scene changes follow a shifted musical pause',()=>{
  const make=t=>Array.from({length:80},(_,index)=>({time:index*.3+(index>=t?1:0),index}));
  const a=make(30),b=make(37);
  assert.equal(Space.phrases(a)[1],a[30].time);
  assert.equal(Space.phrases(b)[1],b[37].time);
  assert.equal(a[29].chapter,0);
  assert.equal(a[30].chapter,1);
});

test('Concert · steep drops roll before release and preserve velocity and spin',()=>{
  const s=C.build(times,{endTime:8});
  const arcs=s.rails.filter(r=>r.t>0);
  assert.equal(arcs.length,3);
  const degrees=p=>Math.atan2(p.vy,Math.abs(p.vx))*180/Math.PI;
  const [a,b,c]=arcs;
  assert.ok(degrees(a.p)>75 && a.end.vx<0 && Math.abs(degrees(a.end))<6);
  assert.ok(degrees(b.p)>35 && degrees(b.p)<60 && b.end.vx>0 && degrees(b.end)<-12);
  assert.ok(degrees(c.p)>70 && c.end.vx>0 && degrees(c.end)>12);
  for(const arc of arcs){
    const i=s.parts.indexOf(arc);
    const incoming=s.parts[i-1].end,outgoing=s.parts[i+1].p;
    const first=arc.guide.stateAt(0),last=arc.guide.stateAt(arc.d);
    for(const k of ['x','y','vx','vy','angle']){
      near(first[k],incoming[k]);near(last[k],outgoing[k]);
    }
    near(first.angularVelocity,incoming.omega);
    near(last.angularVelocity,outgoing.omega);
    assert.ok(last.rolling && last.transitionTime<=arc.d-.025);
    near(last.slip,0);
    assert.ok(last.speed>1 && last.speed<5);
    const energy=p=>.5*p.speed**2+.2*s.radius**2*p.angularVelocity**2-s.gravity*p.y;
    let previous=first;
    for(let j=1;j<=60;j++){
      const p=arc.guide.stateAt(arc.d*j/60);
      assert.ok(p.normalForcePerMass>0);
      assert.ok(energy(p)<=energy(previous)+1e-6);
      previous=p;
    }
  }
});

test('Concert · Baby Shark piano, 268 AI hits including the 3.308 s rest before hit 209',()=>{
  // Millisecond deltas from the 103.20 s piano cover, with the same preroll as the UI.
  const gaps=[
    2821,395,255,267,151,279,279,1091,557,546,279,267,267,127,267,128,
    557,244,279,255,256,151,255,128,278,279,255,267,256,267,151,267,
    128,290,267,278,674,441,546,545,279,279,255,151,279,139,290,267,
    256,255,255,279,128,278,140,290,267,255,256,267,267,162,244,140,
    290,255,291,1149,534,534,279,267,267,139,267,128,302,267,267,278,
    256,278,151,256,162,279,267,255,279,255,267,418,140,302,278,291,
    1137,558,522,279,278,256,151,267,151,290,267,522,256,267,139,256,
    139,302,267,534,255,279,139,290,140,302,545,1126,569,534,279,267,
    255,151,279,151,279,278,511,256,267,406,162,279,267,244,267,255,
    267,140,267,139,279,278,279,1161,569,546,290,267,267,139,267,151,
    279,278,523,255,267,395,151,279,278,244,290,256,290,128,255,139,
    291,267,278,1103,534,511,279,255,244,139,244,151,267,256,510,244,
    267,140,255,151,267,255,256,255,256,243,140,255,139,291,267,302,
    3308,627,639,325,302,476,290,163,615,313,279,314,278,163,290,163,
    290,278,291,278,302,256,185,302,151,302,627,1173,568,569,302,290,
    291,139,290,151,569,302,279,290,278,151,279,163,301,291,278,291,
    278,290,465,162,314,279,290,302,162,302,151,313
  ];
  let ms=0;
  const times=gaps.map(d=>(ms+=d)/1000-2.821+.45);
  const s=C.build(times,{endTime:103.201104-2.821+.45});
  assert.equal(s.events.length,268);
  assert.deepEqual(s.events.map(e=>e.time),times);
  near(times[208]-times[207],3.308);
  const run=s.rails.find(f=>f.t>times[207]&&f.t+f.d<times[208]&&f.guide.initial.curvature===0);
  assert.ok(run&&run.d>2&&run.end.rolling);
  assert.ok(s.geometry.railChecks>0&&s.geometry.sweeps>0);
  for(const r of s.rails.filter(f=>f.t>times[207]&&f.t<times[208])){
    for(const t of [r.t,r.t+r.d]){
      const a=C.stateAt(s,t-1e-7),b=C.stateAt(s,t);
      for(const k of ['x','y','vx','vy','omega'])near(a[k],b[k],.0001);
    }
  }
  assert.ok(Number.isFinite(C.stateAt(s,s.endTime).x));
});
test('Concert · full 322-hit onset track keeps all times and the tail',()=>{
  const frames=[
    143,16,17,25,16,17,9,17,17,9,39,21,35,8,26,18,16,17,8,8,
    9,8,16,18,16,17,16,16,9,16,8,17,18,16,16,16,18,9,16,8,
    18,17,18,11,17,8,34,9,24,9,26,17,17,16,10,9,8,9,18,16,
    16,17,16,17,8,17,9,18,17,16,16,17,16,10,16,8,19,16,17,9,
    20,24,19,34,33,18,16,17,9,8,8,8,19,17,17,17,16,17,9,9,
    8,10,17,17,16,17,17,16,9,17,9,18,18,18,8,36,28,34,10,23,
    18,17,16,10,16,10,18,16,16,17,16,16,9,16,9,18,17,17,17,16,
    17,9,10,8,9,19,16,18,11,12,19,28,36,9,24,18,16,16,10,17,
    9,18,17,16,16,16,17,9,16,10,17,17,16,17,16,16,9,9,8,8,
    18,17,17,45,28,8,27,35,18,16,17,9,16,10,17,18,16,16,16,17,
    9,8,8,9,17,18,16,18,15,18,9,15,9,19,16,18,69,11,22,8,
    24,17,16,15,9,15,9,17,16,16,16,16,16,9,16,9,17,16,16,16,
    16,15,9,8,8,9,18,16,19,207,39,40,20,19,19,11,10,8,11,18,
    20,19,18,19,18,10,9,9,10,19,17,18,17,19,16,12,9,10,9,19,
    18,21,73,11,25,8,28,19,17,18,9,10,9,9,18,18,18,18,18,17,
    10,17,10,19,18,17,19,17,18,10,11,8,11,19,18,17,20,10,19,9,
    20,106
  ];
  let n=0;
  const times=frames.map(d=>(n+=d)*16/1000-2.288+.45);
  const s=C.build(times,{endTime:103.201104-2.288+.45});
  assert.equal(s.events.length,322);
  assert.deepEqual(s.events.map(e=>e.time),times);
  assert.ok(s.parts.at(-1).end.rolling);
});
