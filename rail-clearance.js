// Conservative 2D proximity check for a guided ball and its rail against
// static key cross-sections. Reports possible contacts, not exact collisions.
(function(root){
  function distanceToKey(x,y,key){
    const {surfaceX,surfaceY,nx,ny,halfLength,thickness=.07}=key;
    if(![x,y,surfaceX,surfaceY,nx,ny,halfLength,thickness].every(Number.isFinite)||Math.abs(Math.hypot(nx,ny)-1)>1e-6||halfLength<=0||thickness<0)throw Error('Hình học phím không hợp lệ.');
    const dx=x-surfaceX,dy=y-surfaceY,tangent=-dx*ny+dy*nx,normal=dx*nx+dy*ny;
    const u=Math.max(0,Math.abs(tangent)-halfLength),v=Math.max(0,-normal,normal-thickness);
    return Math.hypot(u,v);
  }
  function checkRail(rail,duration,keys,options={}){
    const step=options.step??.01,railRadius=options.railRadius??.018;
    if(!rail||typeof rail.stateAt!=='function'||!rail.initial||!Array.isArray(keys)||!Number.isFinite(duration)||duration<=0||duration>3||!Number.isFinite(step)||step<=0||step>.05||!Number.isFinite(railRadius)||railRadius<0)throw Error('Thông số kiểm tra ray không hợp lệ.');
    const {radius,gravity,curvature,side}=rail.initial,contactRadius=rail.initial.contactRadius??radius,n=Math.ceil(duration/step),dt=duration/n,results=[];
    if(![radius,gravity,curvature].every(Number.isFinite)||radius<=0||gravity<=0)throw Error('Thông số động học ray không hợp lệ.');
    let previous=rail.stateAt(0),accelerationBound=(5/7)*gravity;
    if(Number.isFinite(rail.initial.kineticFriction)){
      // dv/dt <= A+Bv² gives an upper speed bound for the entire interval.
      const mu=rail.initial.kineticFriction*radius/contactRadius,A=gravity*(1+mu),B=mu*Math.abs(curvature);let upper;
      if(B<1e-12)upper=previous.speed+A*duration;else{const phase=Math.atan(previous.speed*Math.sqrt(B/A))+Math.sqrt(A*B)*duration;if(phase>=Math.PI/2)throw Error('Không thể chặn vận tốc trong khoảng kiểm tra ray.');upper=Math.sqrt(A/B)*Math.tan(phase);}
      accelerationBound=A+B*upper*upper;
    }
    const trackPoint=p=>({x:p.x-side*Math.sin(p.theta)*contactRadius,y:p.y+side*Math.cos(p.theta)*contactRadius});
    for(let i=0;i<n;i++){
      const end=(i+1)*dt,current=rail.stateAt(end),maxSpeed=Math.max(previous.speed,current.speed)+accelerationBound*dt/2;
      const railSpeed=maxSpeed*(1+Math.abs(curvature)*contactRadius),r0=trackPoint(previous),r1=trackPoint(current);
      for(let k=0;k<keys.length;k++){
        const key=keys[k],ballDistance=Math.min(distanceToKey(previous.x,previous.y,key),distanceToKey(current.x,current.y,key)),railDistance=Math.min(distanceToKey(r0.x,r0.y,key),distanceToKey(r1.x,r1.y,key));
        for(const [part,distance,extent,bound] of [['ball',ballDistance,radius,maxSpeed],['rail',railDistance,railRadius,railSpeed]])if(distance<=extent+bound*dt/2){
          const last=results.at(-1),from=i*dt;if(last&&last.keyIndex===k&&last.part===part&&Math.abs(last.endSeconds-from)<1e-9)last.endSeconds=end;else results.push({keyIndex:k,part,startSeconds:from,endSeconds:end});
        }
      }
      previous=current;
    }
    return {possibleContacts:results,step:dt,method:'conservative_2d_bound',checkedKeys:keys.length};
  }
  const api={distanceToKey,checkRail};if(typeof module!=='undefined')module.exports=api;else root.RailClearance=api;
})(globalThis);
