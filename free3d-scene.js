// Ballistic 3D route planner. Keys are stationary oriented boxes. No velocity
// resets: all changes are impulses produced by contact impulses and supported rolling.
(function(root){
  const R=typeof module!=='undefined'?require('./rigid-sphere-3d'):root.RigidSphere3D;
  const O=typeof module!=='undefined'?require('./obb-sweep-3d'):root.ObbSweep3D;
  const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const n=Math.hypot(...a);if(n<1e-10)throw Error('Không xác định được hướng tiếp xúc.');return mul(a,1/n);};
  function overlaps(a,b){const axes=[...a.axes,...b.axes];for(const x of a.axes)for(const y of b.axes){const c=cross(x,y);if(Math.hypot(...c)>1e-9)axes.push(norm(c));}const delta=add(b.center,mul(a.center,-1));for(const axis of axes){const ra=a.axes.reduce((s,v,i)=>s+a.half[i]*Math.abs(dot(v,axis)),0),rb=b.axes.reduce((s,v,i)=>s+b.half[i]*Math.abs(dot(v,axis)),0);if(Math.abs(dot(delta,axis))>=ra+rb-1e-8)return false;}return true;}
  function candidate(times,options={}){
    if(!Array.isArray(times)||!times.length||times.length>300||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i&&t-times[i-1]<.08-1e-9)))throw Error('Mốc phải tăng dần và cách nhau ít nhất 0,08 giây.');
const gravity=[0,9.81,0],radius=.12,restitution=.6,events=[],flights=[],boxes=[],rails=[],targets=[];
    const seed=options.variant??0, rules=options.rules, up=[0,-1,0], zero=[0,0,0];
    let state={position:[0,0,0],velocity:[2.5,0,.45],angularVelocity:[-.45/radius,0,2.5/radius],orientation:[0,0,0,1],mass:1,radius},last=-.6;
    function advance(dt,support=null){
      const f={time:last,duration:dt,state,support,acc:support?zero:gravity};
      flights.push(f); state=R.advanceFree(state,dt,f.acc);last+=dt;
      return f;
    }
    function roll(duration,entry){
      const speed=Math.hypot(...state.velocity),axis=norm(state.velocity),length=speed*duration;
      const rail={rail:true,index:rails.length,start:last,end:last+duration,entry,
        center:add(add(state.position,mul(axis,length/2)),[0,radius+.025,0]),
        axes:[axis,up,cross(axis,up)],half:[length/2,.025,.096]};
      rails.push(rail);advance(duration,rail);
    }
    roll(.6,null);
    for(let i=0;i<times.length;i++){
      const gap=times[i]-last;
      if(i&&gap>(rules?.railGap??.7)&&seed<14){
        const delay=gap*(.38+.04*(seed%3)),arrival=R.advanceFree(state,delay,gravity);
        if(arrival.velocity[1]>.1){
          const landed=R.impact(arrival,up,{restitution:0,friction:.55});
          if(!landed.sliding&&Math.hypot(...landed.velocity)>1.2){
            advance(delay);state=landed;
            roll(gap*.28,arrival.velocity);
          }
        }
      }
      targets.push(advance(times[i]-last));
      const before=state,v=before.velocity;
      const pattern=rules?.turns||[],turn=pattern[i%pattern.length]||0;
      const lateral=(i%2?-1:1)*(rules?.side||1);
      const slope=times[i+1]-last>.7?-.68:(rules?.drop??.21)+.035*(seed%4-2);
      const dir=norm([lateral,slope,(.2+.06*(seed%5))*Math.sin(i*1.63+seed)+turn*.23]);
      // Solve Newton restitution along the impulse that gives this outgoing direction.
      const d=(1-restitution)*dot(v,dir),speed=(d+Math.sqrt(d*d+4*restitution*dot(v,v)))/2;
      const n=norm(add(mul(dir,speed),mul(v,-1)));
      const after=R.impact(before,n,{restitution,friction:.018});
      const tangent=norm(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),bitangent=cross(n,tangent);
      const box={center:add(before.position,mul(n,-radius-.035)),axes:[tangent,n,bitangent],half:[rules?.half??.18,.035,.20],index:i};
      boxes.push(box);events.push({index:i,time:times[i],position:before.position,preVelocity:v,postVelocity:after.velocity,normal:n,restitution,box});state=after;last=times[i];
    }
    const end=options.endTime??last;
    if(!Number.isFinite(end)||end<last)throw Error('Thời điểm kết thúc không hợp lệ.');
    advance(end-last);
    const solids=boxes.concat(rails),findings=[];
    let sweeps=0;
    for(const f of flights)for(const box of solids){
      if(!f.duration||box===f.support)continue;
      const hit=O.sweep(f.state,f.acc,box,f.duration);sweeps++;
      const target=box.rail?box.start:events[box.index].time;
      const expected=box.rail?Math.abs(f.time+f.duration-target)<1e-8:f===targets[box.index];
      if(expected&&(!hit||hit.overlap||Math.abs(hit.time-f.duration)>1e-6||dot(hit.normal,box.axes[1])<.99999)){
        findings.push({kind:'missed-target',key:box.index});
      }else if(hit&&!expected){
        findings.push({kind:'unexpected-contact',key:box.index,time:f.time+hit.time});
      }
    }
    for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++)if(overlaps(solids[i],solids[j]))findings.push({kind:'solid-overlap',first:i,second:j});
    return {mode:'free3d',radius,gravity,restitution,events,flights,boxes,rails,rules,findings,conflicts:findings,sweeps,endTime:end,variant:seed,maxSpeed:Math.max(...events.map(e=>Math.hypot(...e.preVelocity))),limitations:'Straight horizontal supports, static boxes, Coulomb impacts, numeric sweep tolerance 1 us'};
  }

  function build(times,options={}){if(options.variant!==undefined)return candidate(times,options);let best;for(let variant=0;variant<32;variant++){if(variant>=16&&!best.findings.length)break;const current=candidate(times,{...options,variant});if(!best||current.findings.length<best.findings.length||(current.findings.length===best.findings.length&&current.maxSpeed-.3*current.rails.length<best.maxSpeed-.3*best.rails.length))best=current;}return best;}
  function stateAt(scene,t){let f=scene.flights[0];for(const candidate of scene.flights){if(candidate.time>t+1e-10)break;f=candidate;}return R.advanceFree(f.state,Math.max(0,Math.min(f.duration,t-f.time)),f.acc);}
  const api={build,stateAt};if(typeof module!=='undefined')module.exports=api;else root.Free3DScene=api;
})(globalThis);
