// Solid sphere constrained to a circular guide, with kinetic friction while
// slipping and static friction after it reaches the rolling condition.
(function(root){
  function makeRail(input){
    const {x=0,y=0,theta=0,speed,omega,curvature=0,radius=.12,contactRadius=radius,gravity=9.81,kineticFriction=.3,staticFriction=.5,angle=0,side=1}=input||{};
    if(![x,y,theta,speed,omega,curvature,radius,contactRadius,gravity,kineticFriction,staticFriction,angle,side].every(Number.isFinite)||speed<=0||radius<=0||contactRadius<=0||contactRadius>radius||gravity<=0||kineticFriction<0||staticFriction<0||kineticFriction>staticFriction||![1,-1].includes(side))throw Error('Thông số ray trượt không hợp lệ.');
    const initial={x,y,theta,speed,omega,curvature,radius,contactRadius,gravity,kineticFriction,staticFriction,angle,side},inertia=.4*radius*radius,ratio=inertia/(contactRadius*contactRadius);
    function quantities(q){const direction=theta+curvature*q.s,normal=side*(gravity*Math.cos(direction)-q.v*q.v*curvature),normalMagnitude=normal*radius/contactRadius,slip=q.v-side*contactRadius*q.w,required=Math.abs(ratio/(1+ratio)*gravity*Math.sin(direction));return {direction,normal,normalMagnitude,slip,required};}
    function validate(q){const z=quantities(q);if(![q.s,q.v,q.w,q.a,z.normal].every(Number.isFinite)||q.v<=0)throw Error('Bóng dừng hoặc đổi chiều trên ray.');if(z.normal<=0)throw Error('Bóng mất tiếp xúc với ray.');return z;}
    function deriv(q,rolling,sign){const z=validate(q),g=gravity*Math.sin(z.direction);if(rolling){if(z.required>staticFriction*z.normalMagnitude+1e-9)throw Error('Ma sát tĩnh không đủ để duy trì lăn.');const acc=g/(1+ratio);return {s:q.v,v:acc,w:side*acc/contactRadius,a:q.w};}const f=kineticFriction*z.normalMagnitude*sign;return {s:q.v,v:g-f,w:side*f*contactRadius/inertia,a:q.w};}
    function add(q,d,h){return {s:q.s+d.s*h,v:q.v+d.v*h,w:q.w+d.w*h,a:q.a+d.a*h};}
    function advance(q,h,rolling,sign){const a=deriv(q,rolling,sign),b=deriv(add(q,a,h/2),rolling,sign),c=deriv(add(q,b,h/2),rolling,sign),d=deriv(add(q,c,h),rolling,sign);return {s:q.s+h*(a.s+2*b.s+2*c.s+d.s)/6,v:q.v+h*(a.v+2*b.v+2*c.v+d.v)/6,w:q.w+h*(a.w+2*b.w+2*c.w+d.w)/6,a:q.a+h*(a.a+2*b.a+2*c.a+d.a)/6};}
    // Scrubbing, swept checks and camera sampling revisit earlier times.
    // Save only full integration steps so fractional queries stay deterministic.
    const checkpoints=[];
    let cached;
    function stateAt(time){if(!Number.isFinite(time)||time<0||time>30)throw Error('Thời gian trên ray không hợp lệ.');let q={s:0,v:speed,w:omega,a:angle},rolling=Math.abs(speed-side*contactRadius*omega)<1e-10,transitionTime=rolling?0:null,elapsed=0;validate(q);
      // Constant inclination and no slip imply constant acceleration.
      // Solve straight rolling exactly, including the two offset rods.
      if(curvature===0&&rolling&&time>0){
        const acc=deriv(q,true,0).v,dist=(speed+.5*acc*time)*time;
        q={s:dist,v:speed+acc*time,w:omega+side*acc*time/contactRadius,a:angle+side*dist/contactRadius};
        validate(q);elapsed=time;
      }else if(input.cacheSteps&&cached){
        const checkpoint=cached.elapsed<=time?cached:checkpoints[Math.floor((time-.001)/.032)-1];
        if(checkpoint&&checkpoint.elapsed<=time)({q,elapsed,rolling,transitionTime}=checkpoint);
      }
      while(elapsed<time-1e-12){let h=Math.min(.001,time-elapsed),sign=Math.sign(quantities(q).slip),next=advance(q,h,rolling,sign);
        if(!rolling&&sign*quantities(next).slip<=0){let lo=0,hi=h;for(let i=0;i<35;i++){let mid=(lo+hi)/2,z=advance(q,mid,false,sign);if(sign*quantities(z).slip>0)lo=mid;else hi=mid;}const hit=advance(q,hi,false,sign),residual=quantities(hit).slip,impulse=residual/(1+contactRadius*contactRadius/inertia);hit.v-=impulse;hit.w+=side*impulse*contactRadius/inertia;q=hit;elapsed+=hi;rolling=true;transitionTime=elapsed;validate(q);continue;}
        q=next;elapsed+=h;validate(q);
        if(input.cacheSteps&&h===.001&&(!cached||cached.elapsed<elapsed)){
          cached={q,elapsed,rolling,transitionTime};
          if(elapsed>=(checkpoints.length+1)*.032)checkpoints.push(cached);
        }
      }
      const z=quantities(q),dx=Math.abs(curvature)<1e-9?q.s*Math.cos(theta):(Math.sin(z.direction)-Math.sin(theta))/curvature,dy=Math.abs(curvature)<1e-9?q.s*Math.sin(theta):(Math.cos(theta)-Math.cos(z.direction))/curvature;
      return {time,distance:q.s,x:x+dx,y:y+dy,vx:q.v*Math.cos(z.direction),vy:q.v*Math.sin(z.direction),speed:q.v,theta:z.direction,angle:q.a,angularVelocity:q.w,slip:z.slip,rolling,transitionTime,normalForcePerMass:z.normal,frictionRequiredPerMass:z.required};
    }
    return {initial,stateAt};
  }
  const api={makeRail};if(typeof module!=='undefined')module.exports=api;else root.SlidingRail=api;
})(globalThis);
