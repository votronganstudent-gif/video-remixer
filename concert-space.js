// Concert uses metres and a downward Y axis. Each free flight can have its
// own horizontal heading. The supported intervals keep parallel rail axes.
(function(root){
const O=typeof module==='object'?require('./obb-sweep-3d'):root.ObbSweep3D;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b,d=1)=>a.map((v,i)=>v+b[i]*d);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const axes=[[1,0,0],[0,1,0],[0,0,1]];

function phrases(events,notes=[]){
  const gaps=events.slice(1).map((e,i)=>e.time-events[i].time);
  const typical=[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length*.45)]||.3;
  const boundaries=[0];
  let start=0;
  while(start<events.length-1){
    let index=-1,best=-Infinity;
    for(let i=start+1;i<events.length;i++){
      const dt=events[i].time-events[start].time;
      if(dt<7.5)continue;
      const rest=Math.min(4,gaps[i-1]/typical);
      const jump=Math.min(1,Math.abs((notes[i]?.pitch??0)-(notes[i-1]?.pitch??0))/7);
      const accent=clamp((notes[i]?.amplitude??0)-(notes[i-1]?.amplitude??0),0,1);
      const score=rest+.55*jump+accent-.18*Math.abs(dt-11);
      if(score>best){best=score;index=i}
      if(dt>=15)break;
    }
    if(index<0||events.at(-1).time-events[index].time<3)break;
    boundaries.push(index);start=index;
  }
  let j=0;
  for(const e of events){
    if(e.index===boundaries[j+1])j++;
    e.chapter=j%3;
  }
  return boundaries.map(i=>events[i].time);
}
function transform(f,p){
  return {position:[f.origin[0]+(p.x-f.p.x)*f.cos,p.y,f.origin[2]+(p.x-f.p.x)*f.sin],
    velocity:[p.vx*f.cos,p.vy,p.vx*f.sin]};
}
function orient(s,depth,flat){
  let origin=[0,0,0],i=0;
  for(let j=0;j<s.parts.length;j++){
    const f=s.parts[j],prev=s.parts[j-1];
    let sin=0;
    if(i<s.events.length&&Math.abs(s.events[i].time-f.t)<1e-7){
      const e=s.events[i++],dist=f.end.x-f.p.x;
      if(!flat.has(e.index)&&!f.guide&&!s.parts[j+1]?.guide&&Math.abs(dist)>.05){
        const target=depth*Math.sin(i*1.21+.5);
        sin=clamp((target-origin[2])/dist,-.26,.26);
      }
      f.origin=origin;f.sin=sin;f.cos=Math.sqrt(1-sin*sin);
      const before=transform(prev,prev.end).velocity,after=transform(f,f.p).velocity;
      const n=unit(sub(before,after)),u=unit([n[1],-n[0],0]),w=cross(u,n);
      const restitution=-dot(after,n)/dot(before,n);
      if(!(restitution>0&&restitution<=1))return false;
      const surface=add(origin,n,s.radius);
      e.spatial={before,after,restitution,normal:n,surface,position:origin,
        box:{axes:[u,n,w],center:add(surface,n,e.thick/2),half:[e.halfLength,e.thick/2,.22]}};
    }else{f.origin=origin;f.sin=0;f.cos=1}
    origin=transform(f,f.end).position;
    if(f.guide){
      f.path=f.points.map(p=>transform(f,p).position);
      if(f.t===0){
        const [x,y,z]=f.path[0];
        for(let k=1;k<=16;k++){const t=k/16;f.path.unshift([x-t,y-.205*t+.24*t*t,z])}
      }
    }
  }
  return true;
}
function boxDistance(p,box){
  const v=sub(p,box.center);
  return Math.hypot(...box.axes.map((axis,i)=>Math.max(0,Math.abs(dot(v,axis))-box.half[i])));
}
// Bound each curved interval by a chord with its circular sagitta. Use
// a continuous swept sphere against the enclosing box of each fixture.
function spans(s,at){
  const result=[];
  for(const f of s.parts){
    if(!f.d)continue;
    if(!f.guide){
      const {position,velocity}=transform(f,f.p);
      const bottom=f.end.y,apex=clamp(-velocity[1]/s.gravity,0,f.d);
      result.push({f,position,velocity,radius:s.radius,acc:[0,s.gravity,0],d:f.d,
        lo:position[1]+velocity[1]*apex+s.gravity*apex**2/2,hi:Math.max(position[1],bottom)});
    }else{
      let a=f.origin;
      // With positive speed a straight rail sweeps exactly one capsule.
      const n=f.guide.initial.curvature===0?1:(f.points.length-1)*2;
      for(let j=1;j<=n;j++){
        const b=transform(f,at(f,f.d*j/n)).position,v=sub(b,a);
        const k=Math.abs(f.guide.initial.curvature);
        const sag=k?1/k-Math.sqrt(Math.max(0,1/(k*k)-dot(v,v)/4)):0;
        result.push({f,position:a,velocity:v,acc:[0,0,0],radius:s.radius+sag+.00001,d:1,
          lo:Math.min(a[1],b[1]),hi:Math.max(a[1],b[1])});
        a=b;
      }
    }
  }
  return result;
}
function clear(spans,box,audit){
  const reach=box.half.reduce((h,v,i)=>h+v*Math.abs(box.axes[i][1]),0);
  const width=box.half.reduce((h,v,i)=>h+v*Math.abs(box.axes[i][0]),0);
  for(const b of spans){
    const x=b.position[0],end=x+b.velocity[0]*b.d;
    if(box.center[0]+width+b.radius<Math.min(x,end)||box.center[0]-width-b.radius>Math.max(x,end))continue;
    if(box.center[1]+reach+b.radius<b.lo||box.center[1]-reach-b.radius>b.hi)continue;
    audit.sweeps++;
    if(boxDistance(b.position,box)<b.radius-1e-7)return false;
    const hit=O.sweep(b,b.acc,box,b.d);
    if(hit&&(hit.overlap||hit.time<b.d-1e-6))return false;
  }
  return true;
}
function rodBox(a,b,r){
  const v=sub(b,a),axis=unit(v),side=unit(cross(axis,Math.abs(axis[0])<.85?axes[0]:axes[1]));
  return {center:add(a,v,.5),axes:[axis,side,cross(axis,side)],half:[Math.hypot(...v)/2,r,r]};
}
function fixtures(s,sp,audit){
  function safe(rods){return rods.every(([a,b,r])=>clear(sp,rodBox(a,b,r),audit))}
  function mount(p){
    const [x,y]=p;
    return [[[x,y,-.72],p,.015],[[x,y,-.744],[x,y,-.7],.042]];
  }
  for(const e of s.events){
    const {box,surface,normal}=e.spatial;
    if(!clear(sp,box,audit)){audit.blocked=e.index;return false;}
    const [u,,w]=box.axes;
    const pt=(x,z)=>add(add(add(surface,normal,.043),u,x),w,z);
    const h=e.halfLength-.058;
    const rods=[[pt(-h,-.255),pt(h,-.255),.011],...mount(pt(0,-.255))];
    for(const x of [-h,h]){
      rods.push([pt(x,-.255),pt(x,.087),.009],[pt(x,.087),add(pt(x,.087),normal,-.022),.012]);
    }
    if(!safe(rods)){audit.blocked=e.index;return false;}
    e.spatial.rods=rods;
    audit.rods+=rods.length;
  }
  for(const r of s.rails){
    r.rods=[];
    const pts=r.path,count=Math.max(1,Math.ceil(Math.hypot(...sub(pts.at(-1),pts[0]))/.6));
    const used=new Set();
    for(let i=0;i<count;i++){
      for(const shift of [0,-.25,.25,-.44,.44]){
        const j=clamp(Math.floor((i+.5+shift)*pts.length/count),0,pts.length-1);
        if(used.has(j))continue;
        const p=pts[j],v=unit(sub(pts[Math.min(j+1,pts.length-1)],pts[Math.max(0,j-1)]));
        const base=add(p,[-v[1],v[0],0],r.guide.initial.side*.052);
        const rods=mount(add(base,axes[2],s.span));
        for(const z of [-s.span,s.span])rods.push([add(base,axes[2],z),add(p,axes[2],z),.007]);
        if(safe(rods)){r.rods.push(...rods);used.add(j);break}
      }
    }
    if(!r.rods.length)return false;
    audit.rods+=r.rods.length;
  }
  return true;
}
// Closest distance between two finite segments. Reject using an inflated
// chord radius, so a fast ball crossing a rod between frames is still caught.
function separation(p,q,a,b){
  const u=sub(q,p),v=sub(b,a),r=sub(p,a);
  const A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,r),F=dot(v,r);
  let x=0,y=0;
  if(C<1e-16)x=A?clamp(-D/A,0,1):0;
  else if(A<1e-16)y=clamp(F/C,0,1);
  else{
    const det=A*C-B*B;
    if(det>1e-20)x=clamp((B*F-C*D)/det,0,1);
    y=(B*x+F)/C;
    if(y<0){y=0;x=clamp(-D/A,0,1)}
    else if(y>1){y=1;x=clamp((B-D)/A,0,1)}
  }
  return Math.hypot(r[0]+u[0]*x-v[0]*y,r[1]+u[1]*x-v[1]*y,r[2]+u[2]*x-v[2]*y);
}
function railClearance(s,sp,audit){
  const rods=[];
  for(const rail of s.rails){
    // Refine the circular centreline analytically for narrow tangent joins.
    const path=rail.path.slice(0,rail.t===0?17:1);
    const {curvature,theta}=rail.guide.initial;
    const center=curvature?add(rail.origin,[-Math.sin(theta),Math.cos(theta),0],1/curvature):null;
    for(const end of rail.path.slice(path.length)){
      if(center){
        const a=sub(path.at(-1),center),b=sub(end,center),r=Math.hypot(...a);
        for(let k=1;k<4;k++)path.push(add(center,unit(add(a,sub(b,a),k/4)),r));
      }
      path.push(end);
    }
    for(let j=1;j<path.length;j++)for(const z of [-s.span,s.span]){
      const a=add(path[j-1],axes[2],z),b=add(path[j],axes[2],z);
      const l=Math.hypot(...sub(b,a)),k=rail.guide.initial.curvature;
      // The rail centreline has a different radius from the ball path.
      const r=k?Math.abs(1/k-rail.guide.initial.side*Math.sqrt((s.radius+s.rod)**2-s.span**2)):Infinity;
      const sag=rail.t===0&&j<=16?.0004:k?l*l/4/(r+Math.sqrt(Math.max(0,r*r-l*l/4))):0;
      rods.push({a,b,rail,sag,min:Math.min(a[1],b[1]),max:Math.max(a[1],b[1])});
    }
  }
  audit.railChecks=0;
  for(const part of sp){
    const {position,velocity,acc,d,f}=part;
    const candidates=rods.filter(r=>r.rail!==f&&part.hi+.16>=r.min&&part.lo-.16<=r.max);
    if(!candidates.length)continue;
    const count=f.guide?1:Math.ceil(d/.006);
    const radius=part.radius+s.rod+acc[1]*(d/count)**2/8;
    let p=position;
    for(let j=1;j<=count;j++){
      const t=d*j/count,q=add(add(position,velocity,t),acc,t*t/2);
      for(const r of candidates){
        if(Math.max(p[1],q[1])+.16<r.min||Math.min(p[1],q[1])-.16>r.max)continue;
        audit.railChecks++;
        const join=Math.abs(r.rail.t-f.t-f.d)<1e-7||Math.abs(r.rail.t+r.rail.d-f.t)<1e-7;
        // Allow 1 mm at a designed tangent join, including chord error.
        if(separation(p,q,r.a,r.b)<radius+r.sag-(join?.001:0)){
          audit.blocked=s.events.findIndex(e=>e.time>=f.t-1e-7);
          return false;
        }
      }
      p=q;
    }
  }
  return true;
}

function layout(s,at,notes){
  s.changes=phrases(s.events,notes);
  for(const depth of [.115,.078,.042,.018,0]){
    const flat=new Set();
    for(let pass=0;pass<7;pass++){
      const audit={sweeps:0,rods:0,depth};
      if(!orient(s,depth,flat))break;
      const sp=spans(s,at);
      if(!fixtures(s,sp,audit)||!railClearance(s,sp,audit)){
        if(audit.blocked===undefined)break;
        for(let j=-pass-2;j<=pass+1;j++)flat.add(audit.blocked+j);
        continue;
      }
      audit.localRetries=pass;
      s.geometry=audit;
      return s;
    }
  }
  throw Error('Không tìm được đường an toàn cho phím và giá đỡ.');
}
const api={layout,transform,phrases,rodBox,separation};
if(typeof module==='object')module.exports=api;else root.ConcertSpace=api;
})(globalThis);
