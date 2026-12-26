(function(root){
﻿﻿  const defaults={gravity:9.81,speed:2.5,radius:.12};
  function railContactRadius(radius){if(!Number.isFinite(radius)||radius<=0)throw Error('Bán kính bóng không hợp lệ.');const offset=Math.min(.07,radius*.7),innerOffset=Math.max(0,offset-.009);return Math.sqrt(radius*radius-innerOffset*innerOffset);}
  function planBallistic(times,opts={}){
    const {gravity,speed,radius}={...defaults,...opts};
    if(![gravity,speed,radius].every(Number.isFinite)||gravity<=0||speed<=0||radius<=0)throw Error('Thông số vật lý không hợp lệ.');
    if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i>0&&t-times[i-1]<.08)))throw Error('Mốc va chạm phải tăng dần và cách nhau ít nhất 0,08 giây.');
    let x=0,y=0,vy=0,vx=speed,previous=0;const events=[];
    for(let i=0;i<times.length;i++){const time=times[i],dt=time-previous;x+=vx*dt;y+=vy*dt+gravity*dt*dt/2;vy+=gravity*dt;events.push({index:i,time,x,y,preVx:vx,postVx:-vx,vy,surfaceX:x+Math.sign(vx)*radius});vx=-vx;previous=time;}
    const conflicts=[];
    for(let i=0;i<events.length;i++){const a=i?events[i-1]:{time:0,x:0,y:0,vy:0,postVx:speed},b=events[i];for(const p of events){if(p.index===i)continue;const dt=(p.surfaceX-Math.sign(a.postVx)*radius-a.x)/a.postVx;if(dt<=1e-7||dt>=b.time-a.time-1e-7)continue;const yAt=a.y+a.vy*dt+.5*gravity*dt*dt;if(Math.abs(yAt-p.y)<(34/83)+radius)conflicts.push({segment:i,obstacle:p.index,time:a.time+dt});}}
    return {gravity,speed,radius,events,conflicts};
  }
  function ballisticStateAt(scene,t){let a={time:0,x:0,y:0,vy:0,postVx:scene.speed};for(const e of scene.events){if(e.time>t)break;a=e;}const dt=Math.max(0,t-a.time);return {x:a.x+a.postVx*dt,y:a.y+a.vy*dt+.5*scene.gravity*dt*dt,vx:a.postVx,vy:a.vy+scene.gravity*dt};}

  // Ideal rolling on a level supported track. Keys are flush with the track;
  // entering each key is a contact event, not an elastic impact.
  function plan(times,opts={}){
    const speed=opts.speed??2.5,radius=opts.radius??.12;
    if(!Number.isFinite(speed)||speed<=0||!Number.isFinite(radius)||radius<=0)throw Error('Thông số vật lý không hợp lệ.');
    if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i>0&&t-times[i-1]<.08)))throw Error('Mốc va chạm phải tăng dần và cách nhau ít nhất 0,08 giây.');
    const events=times.map((time,i)=>{const gap=i+1<times.length?times[i+1]-time:.3;return {index:i,time,x:speed*time,y:0,width:Math.min(.45,speed*gap*.75),kind:'rolling-contact'};});
    return {mode:'rolling',speed,radius,events,conflicts:[]};
  }
  function stateAt(scene,t){if(scene.hybrid){if(!root.HybridMotion)throw Error('Thiếu bộ dựng quỹ đạo ray thử nghiệm.');return root.HybridMotion.stateAt(scene,t);}if(scene.mode==='bouncing'){let a={time:0,x:0,y:0,vy:scene.initial.vy,postVx:scene.initial.vx};for(const e of scene.events){if(e.time>t)break;a=e;}let dt=Math.max(0,t-a.time);return {x:a.x+a.postVx*dt,y:a.y+a.vy*dt+.5*scene.gravity*dt*dt,vx:a.postVx,vy:a.vy+scene.gravity*dt};}if(scene.mode!=='rolling')return ballisticStateAt(scene,t);const time=Math.max(0,t);return {x:scene.speed*time,y:0,vx:scene.speed,vy:0,angularVelocity:scene.speed/scene.radius};}
﻿﻿﻿﻿  // Solid sphere rolls without slipping on a curved launch rail. The centre
  // path has curvature k, and t=0 is the instant the sphere leaves the rail.
  function launchRailState(scene,t){
    if(scene.mode!=='bouncing'||!Number.isFinite(t)||t>0)throw Error('Thời điểm ray phóng không hợp lệ.');
    const theta0=Math.atan2(scene.initial.vy,scene.initial.vx),k=-.35/(scene.speed*.6+1),g=scene.gravity,contact=railContactRadius(scene.radius),ratio=.4*scene.radius*scene.radius/(contact*contact);
    // State consists of centre-path arc length and speed. RK4 preserves the
    // same rolling energy law as the closed-form straight-rail model.
    let arc=0,speed=scene.speed,remaining=t;
    function deriv(s,v){return [v,g*Math.sin(theta0+k*s)/(1+ratio)];}
    while(remaining < -1e-12){const h=Math.max(-.004,remaining),a=deriv(arc,speed),b=deriv(arc+h*a[0]/2,speed+h*a[1]/2),c=deriv(arc+h*b[0]/2,speed+h*b[1]/2),d=deriv(arc+h*c[0],speed+h*c[1]);arc+=h*(a[0]+2*b[0]+2*c[0]+d[0])/6;speed+=h*(a[1]+2*b[1]+2*c[1]+d[1])/6;remaining-=h;}
    const theta=theta0+k*arc,tx=Math.cos(theta),ty=Math.sin(theta),x=(Math.sin(theta)-Math.sin(theta0))/k,y=(Math.cos(theta0)-Math.cos(theta))/k;
    return {x,y,vx:tx*speed,vy:ty*speed,angularVelocity:speed/contact,distance:arc,tx,ty,curvature:k,contactRadius:contact,normalForcePerMass:g*tx-speed*speed*k};
  }

  // Exact continuous sweep against both sides of a finite segment and its circular end caps.
  // Cubic derivative roots split each corner's quartic distance into monotone intervals.
  function sweepSegment(scene,a,duration,p){
    const g=scene.gravity,r=scene.radius,eps=1e-7,results=[];
    const rootsQuadratic=(A,B,C)=>{if(Math.abs(A)<1e-12)return Math.abs(B)<1e-12?[]:[-C/B];let d=B*B-4*A*C;if(d<0)return [];let q=Math.sqrt(Math.max(0,d));return [(-B-q)/(2*A),(-B+q)/(2*A)];};
    const x=t=>a.x+a.postVx*t,y=t=>a.y+a.vy*t+.5*g*t*t;
    const projection0=(a.x-p.surfaceX)*p.nx+(a.y-p.surfaceY)*p.ny;
    for(const side of [-1,1])for(const t of rootsQuadratic(.5*g*p.ny,a.postVx*p.nx+a.vy*p.ny,projection0-side*r)){
      if(t<=eps||t>=duration-eps)continue;let normalVelocity=a.postVx*p.nx+(a.vy+g*t)*p.ny;if(side*normalVelocity>=0)continue;
      let along=-(x(t)-p.surfaceX)*p.ny+(y(t)-p.surfaceY)*p.nx;if(Math.abs(along)<=p.halfLength)results.push(t);
    }
    for(const sign of [-1,1]){
      const ex=p.surfaceX-sign*p.ny*p.halfLength,ey=p.surfaceY+sign*p.nx*p.halfLength,dx=a.x-ex,dy=a.y-ey,vx=a.postVx,vy=a.vy;
      const c=[dx*dx+dy*dy-r*r,2*(dx*vx+dy*vy),vx*vx+vy*vy+g*dy,g*vy,.25*g*g];
      const f=t=>((((c[4]*t+c[3])*t+c[2])*t+c[1])*t+c[0]);
      const derivative=t=>((4*c[4]*t+3*c[3])*t+2*c[2])*t+c[1];
      // Zeros of the second derivative partition the cubic derivative into monotone pieces.
      const partitions=[0,...rootsQuadratic(12*c[4],6*c[3],2*c[2]).filter(t=>t>0&&t<duration).sort((a,b)=>a-b),duration],stationary=[];
      for(let i=1;i<partitions.length;i++){let l=partitions[i-1],h=partitions[i],fl=derivative(l),fh=derivative(h);if(Math.abs(fl)<1e-10)stationary.push(l);if(fl*fh<0){for(let k=0;k<55;k++){let m=(l+h)/2,fm=derivative(m);if(fl*fm<=0){h=m;fh=fm;}else{l=m;fl=fm;}}stationary.push((l+h)/2);}}
      const candidates=[eps,...stationary.filter(t=>t>eps&&t<duration-eps),duration-eps];
      for(let i=0;i<candidates.length;i++){let t=candidates[i],value=f(t);if(value<-1e-9){if(i&&f(candidates[i-1])>0){let lo=candidates[i-1],hi=t;for(let j=0;j<55;j++){let mid=(lo+hi)/2;if(f(mid)>0)lo=mid;else hi=mid;}t=(lo+hi)/2;}results.push(t);break;}if(i&&Math.abs(value)<1e-9){results.push(t);break;}}
    }
    return results.length?Math.min(...results):null;
  }

  // Match the visible key's rectangular cross section, including its back
  // and short end faces. The sphere remains centred in the Z extrusion.
  function sweepKey(scene,a,duration,p,thickness=.07){
    if(!Number.isFinite(thickness)||thickness<0)throw Error('Độ dày phím không hợp lệ.');
    const faces=[p];
    if(thickness>0){const {nx,ny,halfLength:h,surfaceX:x,surfaceY:y}=p,tx=-ny,ty=nx;
      faces.push({...p,surfaceX:x+nx*thickness,surfaceY:y+ny*thickness});
      for(const sign of [-1,1])faces.push({...p,surfaceX:x+sign*tx*h+nx*thickness/2,surfaceY:y+sign*ty*h+ny*thickness/2,nx:tx,ny:ty,halfLength:thickness/2});
    }
    let first=null;for(const face of faces){const t=sweepSegment(scene,a,duration,face);if(t!==null&&(first===null||t<first))first=t;}return first;
  }

  // Plan a chain of frictionless elastic impacts against static finite surfaces.
  // Positions and surface normals are derived from target contact times.
  function planBouncing(times,opts={}){
    if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i>0&&t-times[i-1]<.08)))throw Error('Mốc va chạm phải tăng dần và cách nhau ít nhất 0,08 giây.');
    const gravity=opts.gravity??9.81,radius=opts.radius??.12,amplitude=opts.amplitude??.5,halfLength=.15;
    if(![gravity,radius,amplitude].every(Number.isFinite)||gravity<=0||radius<=0||amplitude<0)throw Error('Thông số vật lý không hợp lệ.');
    const heights=times.map((_,i)=>amplitude*Math.sin(i*.7));
    const points=[{time:0,y:0},...times.map((time,i)=>({time,y:heights[i]}))];
    let needed=0;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dt=b.time-a.time,v=(b.y-a.y-.5*gravity*dt*dt)/dt;needed=Math.max(needed,v*v-2*gravity*a.y);}
    const speed=Math.max(4,Math.sqrt(Math.max(0,needed)+2*gravity*amplitude)+.75);
    const first=points[1],vFirst=(first.y-.5*gravity*first.time**2)/first.time;
    let x=0,y=0,t=0,vy=vFirst,vx=Math.sqrt(speed*speed-vy*vy);const initial={x,y,vy,vx},events=[];
    for(let i=0;i<times.length;i++){
      const dt=times[i]-t;x+=vx*dt;y+=vy*dt+.5*gravity*dt*dt;vy+=gravity*dt;t=times[i];
      const next=points[i+2],nextDt=next?next.time-t:(i>0?times[i]-times[i-1]:.5);
      const outgoingVy=next?(next.y-y-.5*gravity*nextDt*nextDt)/nextDt:-Math.abs(vy);
      const magnitude2=vx*vx+vy*vy;if(outgoingVy*outgoingVy>=magnitude2)throw Error('Không tìm được quỹ đạo đàn hồi với mốc hiện tại.');
      const outgoingVx=Math.sqrt(magnitude2-outgoingVy*outgoingVy),dx=vx-outgoingVx,dy=vy-outgoingVy,d=Math.hypot(dx,dy);
      if(d<1e-7)throw Error('Không tạo được bề mặt va chạm cho một mốc nhạc.');
      const nx=dx/d,ny=dy/d;events.push({index:i,time:t,x,y,preVx:vx,preVy:vy,postVx:outgoingVx,vy:outgoingVy,nx,ny,surfaceX:x+nx*radius,surfaceY:y+ny*radius,halfLength,kind:'bounce'});
      vx=outgoingVx;vy=outgoingVy;
    }
    const scene={gravity,radius,initial,events};const conflicts=[];
    const endTime=opts.endTime??times.at(-1);if(!Number.isFinite(endTime)||endTime<times.at(-1))throw Error('Thời điểm kết thúc không hợp lệ.');
    for(let i=0;i<=events.length;i++){
      const a=i?events[i-1]:{time:0,x:0,y:0,vy:initial.vy,postVx:initial.vx};
      const end=i<events.length?events[i].time:endTime,duration=end-a.time;if(duration<=0)continue;
      for(const p of events){const dt=sweepKey(scene,a,duration,p);if(dt!==null)conflicts.push({segment:i,obstacle:p.index,time:a.time+dt});}
    }
    return {mode:'bouncing',gravity,radius,speed,initial,events,conflicts};
  }

﻿﻿  // Descending pinball layout: each physical impact determines the outgoing
  // velocity via a stationary surface normal and a coefficient of restitution.
  function planNatural(times,opts={}){
    const gravity=opts.gravity??9.81,radius=opts.radius??.12,materialRestitution=opts.restitution??.6,directionY=opts.directionY??.2,initialVx=opts.initialVx??2.5,phase=opts.phase??0,halfLength=.15,longGapDirection=opts.longGapDirection??null,longGap=opts.longGap??.7;
    if(![gravity,radius,materialRestitution,directionY,initialVx,phase,longGap].every(Number.isFinite)||gravity<=0||radius<=0||materialRestitution<0||materialRestitution>1||directionY<0||directionY>=1||initialVx<=0||![0,1].includes(phase)||longGap<=0||(longGapDirection!==null&&(!Number.isFinite(longGapDirection)||longGapDirection<=-1||longGapDirection>=1)))throw Error('Thông số vật lý không hợp lệ.');
    if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i>0&&t-times[i-1]<.08)))throw Error('Mốc va chạm phải tăng dần và cách nhau ít nhất 0,08 giây.');
    const initial={x:0,y:0,vx:initialVx,vy:-1.1},speed=Math.hypot(initial.vx,initial.vy),events=[];
    let x=0,y=0,vx=initial.vx,vy=initial.vy,last=0;
    for(let i=0;i<times.length;i++){
      const time=times[i],dt=time-last;x+=vx*dt;y+=vy*dt+.5*gravity*dt*dt;vy+=gravity*dt;last=time;
      // For a long flight, a tilted key can redirect the ball upward; gravity
      // then slows it before it falls, without modifying velocity between hits.
      const incoming=Math.hypot(vx,vy),dirY=longGapDirection!==null&&i+1<times.length&&times[i+1]-time>longGap?longGapDirection:directionY,dirX=((i+phase)%2?-1:1)*Math.sqrt(1-dirY*dirY),dot=vx*dirX+vy*dirY;
      const factor=1-materialRestitution,outgoingSpeed=(factor*dot+Math.sqrt(factor*factor*dot*dot+4*materialRestitution*incoming*incoming))/2,outX=outgoingSpeed*dirX,outY=outgoingSpeed*dirY;
      const dx=vx-outX,dy=vy-outY,distance=Math.hypot(dx,dy);if(distance<1e-7)throw Error('Không xác định được mặt va chạm cho nốt '+(i+1)+'.');
      const nx=dx/distance,ny=dy/distance,approach=vx*nx+vy*ny,restitution=-(outX*nx+outY*ny)/approach;
      if(!(approach>0)||restitution < -1e-7||restitution>1+1e-7)throw Error('Nốt '+(i+1)+' cần va chạm không khả thi.');
      events.push({index:i,time,x,y,preVx:vx,preVy:vy,postVx:outX,vy:outY,nx,ny,restitution:Math.max(0,Math.min(1,restitution)),surfaceX:x+nx*radius,surfaceY:y+ny*radius,halfLength,kind:'bounce'});vx=outX;vy=outY;
    }
    const scene={gravity,radius,initial,events},conflicts=[],endTime=opts.endTime??times.at(-1);
    if(!Number.isFinite(endTime)||endTime<times.at(-1))throw Error('Thời điểm kết thúc không hợp lệ.');
    for(let i=0;i<=events.length;i++){
      const a=i?events[i-1]:{time:0,x:0,y:0,vy:initial.vy,postVx:initial.vx},end=i<events.length?events[i].time:endTime,duration=end-a.time;if(duration<=0)continue;
      for(const p of events){let dt=sweepKey(scene,a,duration,p);if(dt!==null)conflicts.push({segment:i,obstacle:p.index,time:a.time+dt});}
    }
    return {mode:'bouncing',gravity,radius,speed,initial,events,conflicts};
  }

  // Search several physically valid layouts; never hide an unresolved collision.
  function planNaturalAuto(times,opts={}){
    let best=null,firstError=null;for(const directionY of [.2,.1,.3,.4])for(const initialVx of [2.5,4])for(const phase of [0,1]){let local=null;for(const longGapDirection of [-.8,-.5,null]){let scene;try{scene=planNatural(times,{...opts,directionY,initialVx,phase,longGapDirection});}catch(error){firstError??=error;continue;}const maxSpeed=Math.max(...scene.events.map(e=>Math.hypot(e.preVx,e.preVy)));scene.maxImpactSpeed=maxSpeed;if(!local||scene.conflicts.length<local.conflicts.length||(scene.conflicts.length===local.conflicts.length&&maxSpeed<local.maxImpactSpeed))local=scene;}if(!local)continue;if(!best||local.conflicts.length<best.conflicts.length||(local.conflicts.length===best.conflicts.length&&local.maxImpactSpeed<best.maxImpactSpeed))best=local;if(!local.conflicts.length)return local;}if(!best)throw firstError??Error('Không tìm được bố cục hợp lệ.');return best;
  }
﻿  // Regular frames plus exact impact frames, with WebM's millisecond timebase
  // taken into account so no two frames receive the same encoded timestamp.
  function frameSchedule(duration,events,fps=60){
    if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(fps)||fps<=0||fps>120||!Array.isArray(events))throw Error('Thông số lịch khung hình không hợp lệ.');
    const end=Math.ceil(duration*fps)/fps,usedEventMs=new Set(),anchors=[0];
    for(const t of events){if(!Number.isFinite(t)||t<0||t>=end)throw Error('Thời điểm chạm nằm ngoài video.');const eventMs=Math.round(t*1000);if(usedEventMs.has(eventMs))throw Error('Hai sự kiện chạm cùng timestamp WebM.');usedEventMs.add(eventMs);if(eventMs!==0)anchors.push(t);}
    anchors.sort((a,b)=>a-b);anchors.push(end);
    // Anchor each interval to its impact, avoiding almost invisible short frames.
    const frames=[];for(let i=0;i<anchors.length-1;i++){const start=anchors[i],gap=anchors[i+1]-start,n=Math.ceil(gap*fps-1e-10);for(let j=0;j<n;j++)frames.push(start+gap*j/n);}
    for(let i=1;i<frames.length;i++)if(Math.round(frames[i]*1000)<=Math.round(frames[i-1]*1000))throw Error('Hai khung quá gần để lưu chính xác trong WebM.');
    return {times:frames,duration:end};
  }

  // Audit animation frame times against planned impact times. This measures
  // canvas draws, not decoded WebM presentation or audio device latency.
  function frameAudit(events,sceneOffset=0){
    const rows=events.map(e=>({index:e.index,time:e.time+sceneOffset,frameTime:null,delta:null}));
    let previous=null,largestGap=0,frames=0;
    function observe(time){if(!Number.isFinite(time))return;frames++;if(previous!==null&&time>=previous)largestGap=Math.max(largestGap,time-previous);previous=time;
      for(const row of rows){const d=time-row.time;if(row.delta===null||Math.abs(d)<Math.abs(row.delta)){row.delta=d;row.frameTime=time;}}
    }
    function result(from=-Infinity,to=Infinity){const selected=rows.filter(row=>row.time>=from&&row.time<=to);return {rows:selected,frames,largestGap,maxAbsDelta:selected.length?Math.max(...selected.map(row=>row.delta===null?Infinity:Math.abs(row.delta))):0};}
    return {observe,result};
  }

﻿  // Compare a short source waveform with the audio decoded from the WebM.
  // `expected` is where referenceStart should occur in the encoded media.
  function compareAudio(source,sourceRate,encoded,encodedRate,referenceStart,expected){
    if(!source||!encoded||![sourceRate,encodedRate,referenceStart,expected].every(Number.isFinite)||sourceRate<=0||encodedRate<=0||referenceStart<0||expected<0)throw Error('Dữ liệu kiểm tra âm thanh không hợp lệ.');
    const sr=8000,length=Math.floor(Math.min(.5,source.length/sourceRate-referenceStart)*sr);
    if(length<800)throw Error('Đoạn nhạc quá ngắn để kiểm tra.');
    const original=new Float32Array(length);let originalPower=0;
    for(let i=0;i<length;i++){const x=source[Math.round((referenceStart+i/sr)*sourceRate)]||0;original[i]=x;originalPower+=x*x;}
    if(originalPower<1e-7)throw Error('Đoạn dùng để so sánh quá yên lặng.');
    const encodedCount=Math.floor(encoded.length/encodedRate*sr),out=new Float32Array(encodedCount);
    for(let i=0;i<encodedCount;i++)out[i]=encoded[Math.round(i/sr*encodedRate)]||0;
    const lower=Math.max(0,Math.round((expected-.5)*sr)),upper=Math.min(out.length-length,Math.round((expected+.5)*sr));
    if(upper<lower)throw Error('Không đủ âm thanh đã mã hóa để đối chiếu.');
    let power=0;for(let i=0;i<length;i++)power+=out[lower+i]*out[lower+i];let best=-Infinity,bestAt=lower;
    for(let pos=lower;pos<=upper;pos++){
      if(power>1e-9){let cross=0;for(let i=0;i<length;i++)cross+=original[i]*out[pos+i];const score=cross/Math.sqrt(originalPower*power);if(score>best){best=score;bestAt=pos;}}
      if(pos<upper)power+=out[pos+length]*out[pos+length]-out[pos]*out[pos];
    }
    if(!Number.isFinite(best))throw Error('Không tìm thấy tín hiệu phù hợp trong bản xuất.');
    return {sourceTime:referenceStart,expectedTime:expected,actualTime:bestAt/sr,offset:bestAt/sr-expected,correlation:best};
  }

  // Compare a short waveform window near each selected event. This checks
  // media alignment, not whether the event is actually part of the melody.
  function compareAudioEvents(source,sourceRate,encoded,encodedRate,events,timelineShift){
    if(!source||!encoded||![sourceRate,encodedRate,timelineShift].every(Number.isFinite)||sourceRate<=0||encodedRate<=0||!Array.isArray(events)||events.some(t=>!Number.isFinite(t)||t<0))throw Error('Dữ liệu kiểm tra âm thanh theo nốt không hợp lệ.');
    const sr=8000,length=960,search=160,original=new Float32Array(Math.floor(source.length/sourceRate*sr)),out=new Float32Array(Math.floor(encoded.length/encodedRate*sr));
    for(let i=0;i<original.length;i++)original[i]=source[Math.round(i*sourceRate/sr)]||0;for(let i=0;i<out.length;i++)out[i]=encoded[Math.round(i*encodedRate/sr)]||0;
    return events.map((time,index)=>{const sourceStart=Math.round((time+.025)*sr),expected=Math.round((time+.025+timelineShift)*sr),lower=Math.max(0,expected-search),upper=Math.min(out.length-length,expected+search);if(sourceStart<0||sourceStart+length>original.length||upper<lower)return {index,time,error:'short_window'};
      let power=0;for(let i=0;i<length;i++)power+=original[sourceStart+i]**2;if(power<1e-6)return {index,time,error:'silent_window'};
      let outPower=0;for(let i=0;i<length;i++)outPower+=out[lower+i]**2;let best=-Infinity,bestAt=lower;const scores=[];
      for(let pos=lower;pos<=upper;pos++){let score=-Infinity;if(outPower>1e-9){let cross=0;for(let i=0;i<length;i++)cross+=original[sourceStart+i]*out[pos+i];score=cross/Math.sqrt(power*outPower);if(score>best){best=score;bestAt=pos;}}scores.push(score);if(pos<upper)outPower+=out[pos+length]**2-out[pos]**2;}
      if(!Number.isFinite(best))return {index,time,error:'no_match'};const ambiguous=scores.some((score,i)=>Math.abs(lower+i-bestAt)>=12&&score>=best-.005);return {index,time,expectedTime:expected/sr,actualTime:bestAt/sr,offset:(bestAt-expected)/sr,correlation:best,ambiguous};
    });
  }

﻿  // Spectral flux: compare short-time spectra after a Hann window. This detects
  // acoustic attacks, not melody notes; mixed tracks may contain other instruments.
  function detect(samples,sampleRate){
    if(!samples.length||!Number.isFinite(sampleRate)||sampleRate<=0)return [];
    const factor=Math.max(1,Math.floor(sampleRate/16000)),sr=sampleRate/factor,n=1024,hop=256;
    const data=new Float32Array(Math.ceil(samples.length/factor));
    for(let i=0;i<data.length;i++){let sum=0,count=0;for(let k=0;k<factor&&i*factor+k<samples.length;k++){sum+=samples[i*factor+k];count++;}data[i]=sum/count;}
    const re=new Float64Array(n),im=new Float64Array(n),previous=new Float64Array(n/2),window=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1))),flux=[];
    function fft(){
      for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let z=re[i];re[i]=re[j];re[j]=z;z=im[i];im[i]=im[j];im[j]=z;}}
      for(let len=2;len<=n;len<<=1){const angle=-2*Math.PI/len,wr0=Math.cos(angle),wi0=Math.sin(angle);for(let i=0;i<n;i+=len){let wr=1,wi=0;for(let j=0;j<len/2;j++){const k=i+j,l=k+len/2,tr=wr*re[l]-wi*im[l],ti=wr*im[l]+wi*re[l],r=re[k],v=im[k];re[k]=r+tr;im[k]=v+ti;re[l]=r-tr;im[l]=v-ti;const next=wr*wr0-wi*wi0;wi=wr*wi0+wi*wr0;wr=next;}}}
    }
    for(let pos=0;pos<data.length;pos+=hop){for(let i=0;i<n;i++){re[i]=(data[pos+i]||0)*window[i];im[i]=0;}fft();let sum=0;
      for(let k=1;k<n/2;k++){let f=k*sr/n;if(f<100||f>5000)continue;const mag=Math.log1p(Math.hypot(re[k],im[k]));sum+=Math.max(0,mag-previous[k]);previous[k]=mag;}
      flux.push(sum);
    }
    const candidates=[];for(let i=1;i<flux.length-1;i++){const local=flux.slice(Math.max(0,i-16),Math.min(flux.length,i+17)).sort((a,b)=>a-b),median=local[Math.floor(local.length/2)]||0;
      if(flux[i]>1.5&&flux[i]>median*1.5&&flux[i]>=flux[i-1]&&flux[i]>flux[i+1])candidates.push({index:i,score:flux[i]});}
    const picked=[];for(const c of candidates.sort((a,b)=>b.score-a.score))if(picked.every(x=>Math.abs(x.index-c.index)*hop/sr>=.12))picked.push(c);
    return picked.sort((a,b)=>a.index-b.index).map(c=>+Math.max(0,(c.index*hop+n/2)/sr).toFixed(3));
  }

  const api={plan,planBouncing,planNatural,planNaturalAuto,planBallistic,stateAt,detect,sweepSegment,sweepKey,railContactRadius,launchRailState,frameAudit,compareAudio,compareAudioEvents,frameSchedule};if(typeof module!=='undefined')module.exports=api;else root.SceneEngine=api;
})(globalThis);



