// Wall-mounted course. SI units, +Y down. The ball centre runs in z=0.
// Each rail is a pair of round rods. Its offset includes the rod radius.
(function(root){
const Space=typeof module==='object'?require('./concert-space'):root.ConcertSpace;
const E=typeof module==='object'?require('./scene-engine'):root.SceneEngine;
const S=typeof module==='object'?require('./sliding-rail'):root.SlidingRail;
const maxEvents=500;
const R=.12, rod=.011, span=.066, offset=Math.sqrt((R+rod)**2-span**2);
const contactRadius=R*offset/(R+rod), gravity=9.81, thick=.026;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function flight(p,dt){
  return {x:p.x+p.vx*dt,y:p.y+(p.vy+gravity*dt/2)*dt,vx:p.vx,vy:p.vy+gravity*dt,
    angle:p.angle+p.omega*dt,omega:p.omega};
}
function at(f,t){
  if(!f.guide)return flight(f.p,t);
  const q=f.guide.stateAt(t);
  return {...q,omega:q.angularVelocity};
}
function segment(p,t,d,curvature,friction=.16){
  const f={p,t,d};
  if(curvature!==undefined){
    const side=Math.sign(p.vx)||1;
    f.guide=S.makeRail({...p,side,speed:Math.hypot(p.vx,p.vy),theta:Math.atan2(p.vy,p.vx),
      radius:R,contactRadius,curvature,kineticFriction:friction,staticFriction:Math.max(.55,friction),cacheSteps:true});
    f.points=Array.from({length:Math.ceil(d*80)+1},(_,i,a)=>i).map((i,_,a)=>{
      const q=at(f,d*i/(a.length-1));
      return {x:q.x-side*Math.sin(q.theta)*offset,y:q.y+side*Math.cos(q.theta)*offset};
    });
  }
  f.end=at(f,d);
  return f;
}
// Invert the frictionless Newton impact equation to get the stationary face normal.
function strike(p,i,t,side,slope,e,half){
  const s=1/Math.hypot(1,slope),ux=side*s,uy=slope*s;
  const b=(1-e)*(ux*p.vx+uy*p.vy);
  const speed=(b+Math.sqrt(b*b+4*e*(p.vx*p.vx+p.vy*p.vy)))/2;
  const vx=ux*speed,vy=uy*speed,delta=Math.hypot(p.vx-vx,p.vy-vy);
  if(delta<.65)return;
  const nx=(p.vx-vx)/delta,ny=(p.vy-vy)/delta;
  return {index:i,time:t,x:p.x,y:p.y,nx,ny,halfLength:half,thick,
    surfaceX:p.x+R*nx,surfaceY:p.y+R*ny,preVx:p.vx,preVy:p.vy,postVx:vx,vy,restitution:e};
}
function keyDistance(p,k){
  const x=p.x-k.surfaceX,y=p.y-k.surfaceY,n=x*k.nx+y*k.ny;
  return Math.hypot(Math.max(0,Math.abs(x*k.ny-y*k.nx)-k.halfLength),Math.max(-n,0,n-thick));
}
function near(f,k){
  if(k.surfaceY<Math.min(f.p.y,f.end.y)-2||k.surfaceY>Math.max(f.p.y,f.end.y)+2)return false;
  if(!f.guide)return E.sweepKey({gravity,radius:R},{...f.p,postVx:f.p.vx},f.d,k,thick)!==null;
  return trace(f).some(p=>keyDistance(p,k)<R+.012);
}
function trace(f){
  if(!f.trace){
    const n=Math.ceil(f.d*(Math.max(Math.hypot(f.p.vx,f.p.vy),Math.hypot(f.end.vx,f.end.vy))+Math.min(1,gravity*f.d))/.017);
    f.trace=Array.from({length:n+1},(_,i)=>at(f,i*f.d/n));
  }
  return f.trace;
}
// Cheap broad phase before point sampling. Include every curved sample.
function bounds(points){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const p of points){
    left=Math.min(left,p.x);right=Math.max(right,p.x);
    top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
  }
  return {left,right,top,bottom};
}
function closeToRail(r,k){
  const b=r.bounds??=bounds(r.points);
  const reach=k.halfLength+thick+.04;
  return k.surfaceX+reach>=b.left&&k.surfaceX-reach<=b.right&&
    k.surfaceY+reach>=b.top&&k.surfaceY-reach<=b.bottom&&
    r.points.some(p=>keyDistance(p,k)<.04);
}
function hitsRail(f,r){
  if(f===r||Math.abs(f.t+f.d-r.t)<1e-7||Math.abs(r.t+r.d-f.t)<1e-7)return false;
  if(Math.abs(f.p.y-r.p.y)>Math.abs(f.end.y-f.p.y)+Math.abs(r.end.y-r.p.y)+3)return false;
  const b=r.bounds??=bounds(r.points),margin=offset+.012;
  return trace(f).some(a=>a.x+margin>=b.left&&a.x-margin<=b.right&&
    a.y+margin>=b.top&&a.y-margin<=b.bottom&&r.points.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<offset+.012));
}
function addPath(a,k,parts){
  const rails=parts.filter(f=>f.guide);
  for(const prev of a.events){
    if(keyDistance(k,prev)<R+.015||keyDistance(prev,k)<R+.015||
      Math.hypot(prev.surfaceX-k.surfaceX,prev.surfaceY-k.surfaceY)<prev.halfLength+k.halfLength+.025)return false;
    if(parts.some(f=>near(f,prev)))return false;
  }
  if(a.parts.some(f=>near(f,k))||parts.some(f=>near(f,k)))return false;
  for(const r of a.rails.concat(rails)){
    if(closeToRail(r,k)||parts.some(f=>hitsRail(f,r)))return false;
  }
  for(const r of rails){
    if(a.parts.some(f=>hitsRail(f,r))||a.events.some(b=>closeToRail(r,b)))return false;
  }
  return true;
}
function connect(p,t,d,bend,finish,variant){
  if(!bend)return [segment(p,t,d)];
  // A long rest needs support between attacks. Keep the fall and release
  // short and absorb the remaining time by rolling on a tangent runout.
  const bridge=d>=1.4;
  if(bridge||(variant===0&&!finish&&d>=.5)){
    // Keep exact flight position, tangent velocity and spin at both joins.
    // Short gaps need a downward exit. Longer gaps have time for a lip.
    const short=d<.6;
    const delay=bridge ? .24 : d*(p.vy<0 ? .39 : short ? .14 : .31);
    const first=segment(p,t,delay),q=first.end;
    const side=Math.sign(q.vx),angle=Math.atan2(q.vy,Math.abs(q.vx)),duration=Math.min(.31,d*(short ? .40 : .42));
    if(angle<(short ? .93 : .15))throw Error("Góc vào ray quá nhỏ.");
    const exitAngle=bridge ? 0 : short ? .42 : angle>1.2 ? -.04 : -.38;
    const turn=angle-exitAngle;
    // Integrated distance includes gravity and friction while sliding.
    // Correct the curvature instead of imposing velocity at release.
    let k=turn/(Math.hypot(q.vx,q.vy)*duration),arc;
    for(let i=0;i<5;i++){
      arc=segment(q,t+delay,duration,-side*k,.55);
      const swept=arc.end.distance*k;
      if(Math.abs(turn-swept)<(bridge ? .001 : .015))break;
      k*=turn/swept;
    }
    const angleError=arc.end.theta-arc.guide.initial.theta+side*turn;
    if(!arc.end.rolling||arc.end.transitionTime>duration-.025||Math.abs(angleError)>.06)
      throw Error('Không đủ thời gian lăn ổn định trước khi rời ray.');
    if(bridge){
      if(Math.abs(angleError)>.006)throw Error('Ray nối quá dốc.');
      const release=finish ? 0 : .19;
      const parts=[first,arc];
      const remaining=d-delay-duration-release;
      // Keep individual queries inside the integrator's 30-second range.
      const count=Math.ceil(remaining/25);
      for(let i=0;i<count;i++){
        const prev=parts.at(-1);
        parts.push(segment(prev.end,prev.t+prev.d,remaining/count,0));
      }
      const run=parts.at(-1);
      if(release)parts.push(segment(run.end,run.t+run.d,release));
      return parts;
    }
    return [first,arc,segment(arc.end,arc.t+duration,d-delay-duration)];
  }
  // Conservative geometry for the coda and fallback searches.
  const delay=finish?.3:d*.38, first=segment(p,t,delay),q=first.end;
  const arcTime=Math.min(.32,d*.34);
  const turn=Math.atan2(q.vy,Math.abs(q.vx))+(finish?.02:variant===1?.33:.56);
  const curvature=-Math.sign(q.vx)*turn/(Math.hypot(q.vx,q.vy)*arcTime);
  const arc=segment(q,t+delay,arcTime,curvature);
  const last=segment(arc.end,t+delay+arcTime,d-delay-arcTime,finish?0:undefined);
  return [first,arc,last];
}
function rollingCost(arc,previous,dx,dy,side,spin,gap){
  // Vary entry angle after a fast drop. Prefer braking against spin on
  // longer runs and carrying spin through short downhill sections.
  const entry=Math.atan2(arc.p.vy,Math.abs(arc.p.vx));
  const target=previous.p.vy>4 ? .83 : 1.5;
  const spinCost=side===Math.sign(spin) ? (gap<.6 ? -8 : 5) : 0;
  return 1.1*Math.abs(dy-.7)+7*Math.abs(entry-target)+Math.abs(dx-1.1)
    +1.4*Math.abs(arc.end.speed-2.45)+spinCost-10;
}
function plan(times,{endTime=times.at(-1),rules={},width=5}={},variant=0){
  if(!times.length||times.length>maxEvents||!Number.isFinite(endTime)||endTime<times.at(-1)||
    times.some((t,i)=>!Number.isFinite(t)||t<.12||(i&&t-times[i-1]<.08-1e-8)))throw Error('Mốc nhạc không hợp lệ.');
  const init={x:0,y:0,vx:2.62,vy:variant===1?.27:.57,omega:2.62/contactRadius,angle:0};
  const air=Math.min(variant===1?.11:.19,times[0]-.035); const rail=segment(init,0,times[0]-air,-.38),launch=segment(rail.end,rail.d,air);
  let beam=[{parts:[rail,launch],events:[],rails:[rail],p:launch.end,score:0}];
  const half=variant===2?.14:clamp(rules.half??.16,.14,.185);
  let checks=0;
  for(let i=0;i<times.length;i++){
    const t=times[i],d=(times[i+1]??endTime)-t,finish=i===times.length-1&&d>.76;
    // Reserve long rolling transitions for gaps in a phrase, not every sixth note.
    const nearby=times.slice(Math.max(0,i-6),i+7);
    const gaps=nearby.slice(1).map((v,j)=>v-nearby[j]).sort((a,b)=>a-b);
    const beat=gaps[Math.floor(gaps.length*.65)]||.36;
    const bend=finish||d>.64||(variant===0
      ? d>=.5&&d>=beat*1.45
      : d>.34&&(variant===1?i%7===3:i%6===1));
    const next=[];
    for(const a of beam){
      const p=a.p,preferred=Math.sin(i*1.28+.4)*.16;
      const target=clamp(.38+preferred,.23,.56);
      for(const curved of bend&&!finish?[true,false]:[bend])for(const side of [-1,1])for(const slope of curved&&!finish&&!variant&&d>=.5?[-.6,-.35,-.15,.05,.22,.52,1.1,3,10,20]:[-1.45,-.84,-.48,-.24,-.04,.22,.52,1.1]){
        const e=clamp(.79+(2.6-Math.hypot(p.vx,p.vy))*.065,.5,.9);
        const k=strike(p,i,t,side,slope,e,half);
        if(!k||(!i&&side>0))continue;
        const start={...p,vx:k.postVx,vy:k.vy};
        const raw=flight(start,d);
        if(!bend&&d>.1&&(raw.y-p.y<.075||Math.abs(raw.x-p.x)>1.95))continue;
        let parts;
        try{parts=connect(start,t,d,curved,finish,variant)}catch{continue}
        const q=parts.at(-1).end,dy=q.y-p.y,dx=Math.abs(q.x-p.x);
        if(!finish&&d>.1&&dy<.065)continue;
        const prev=a.events.at(-1);
        const repeat=prev&&Math.sign(prev.postVx)===side;
        // Minimize repeated lateral drift, with tighter spacing during fast runs.
        const rhythmCost=variant===0&&!finish
          ? (repeat?1.95:0)+Math.abs(dx-clamp(d*2.4,.38,1.1))*.74
            +Math.max(0,Math.abs(k.postVx)-2.9)*.55
          : 0;
        const steep=curved&&!finish&&!variant&&d>=.5;
        const cost=d>=1.4 ? (curved ? Math.abs(parts[2].end.speed-2.2)+.2*dx : 100)
          : steep ? rollingCost(parts[1],a.rails.at(-1),dx,dy,side,p.omega,d)
          : finish?Math.abs(k.vy+.25):Math.abs(dy-target)*2.8+Math.abs(dx-.80)+(curved&&variant!==1?Math.max(0,1.05-Math.abs(parts[1].guide.initial.curvature)*Math.hypot(parts[1].p.vx,parts[1].p.vy)*parts[1].d)*1.7:0)
          +Math.abs(q.x-rail.end.x)*.31+Math.max(0,Math.abs(q.x-rail.end.x)-1.2)*2
          +(repeat?(i%6===2?-.55:.42):0)+Math.abs(slope)*.12
          +(rules.turns?.[i%rules.turns.length]===side?-.09:0);
        next.push({a,k,parts,score:a.score+cost+rhythmCost+(bend&&!curved?(variant===1?1.2:variant===0?6:3.3):0),p:q});
      }
    }
    next.sort((a,b)=>a.score-b.score);
    beam=[];
    for(const c of next){
      checks++;
      if(!addPath(c.a,c.k,c.parts))continue;
      beam.push({parts:c.a.parts.concat(c.parts),events:c.a.events.concat(c.k),
        rails:c.a.rails.concat(c.parts.filter(f=>f.guide)),score:c.score,p:c.p});
      if(beam.length===width)break;
    }
    if(!beam.length)throw Error('Không tìm được đường an toàn ở mốc '+(i+1));
  }
  const {events,parts,rails}=beam[0];
  for(const f of parts)delete f.trace;
  return {variant,mode:'concert',events,parts,rails,checks,radius:R,span,rod,gravity,endTime,conflicts:[]};
}
function build(times,opts={}){
  for(let variant=0;variant<3;variant++){
    try{return Space.layout(plan(times,variant===2?{...opts,width:10}:opts,variant),at,opts.notes)}
    catch(err){if(variant===2||!err.message.startsWith('Không tìm được đường'))throw err}
  }
}
function stateAt(s,t){
  t=clamp(t,0,s.endTime);
  const f=s.parts.findLast(f=>f.t<=t+1e-9)||s.parts[0];
  const p=at(f,clamp(t-f.t,0,f.d));return {...p,...Space.transform(f,p)};
}
const api={build,stateAt,maxEvents};
if(typeof module==='object')module.exports=api;else root.Concert=api;
})(globalThis);




