// A solid sphere rolling without slipping on a fixed circular centre path.
// Coordinates: x right, y down. Positive curvature turns toward +y.
(function(root){
  function makeRail(input){
    const {x=0,y=0,theta=0,speed,curvature=0,radius=.12,gravity=9.81,friction=.8,angle=0,side=1}=input||{};
    if(![x,y,theta,speed,curvature,radius,gravity,friction,angle,side].every(Number.isFinite)||speed<=0||radius<=0||gravity<=0||friction<0||![1,-1].includes(side))throw Error('Thông số ray không hợp lệ.');
    const initial={x,y,theta,speed,curvature,radius,gravity,friction,angle,side};
    function metrics(s,v){
      const direction=theta+curvature*s,tx=Math.cos(direction),ty=Math.sin(direction);
      const normal=side*(gravity*tx-v*v*curvature);
      // Static friction required by I=2/5 mr² for a solid sphere.
      const frictionRequired=Math.abs((2/7)*gravity*ty);
      return {direction,tx,ty,normal,frictionRequired};
    }
    function check(s,v){const m=metrics(s,v);if(!Number.isFinite(v)||v<=0)throw Error('Bóng dừng hoặc đổi chiều trên ray.');if(m.normal<=0)throw Error('Bóng mất tiếp xúc với ray.');if(m.frictionRequired>friction*m.normal+1e-9)throw Error('Ma sát không đủ để lăn không trượt.');return m;}
    function stateAt(time){
      if(!Number.isFinite(time)||time<0||time>30)throw Error('Thời gian trên ray không hợp lệ.');
      let s=0,v=speed;check(s,v);
      const steps=Math.max(1,Math.ceil(time/.002)),h=time/steps;
      const derivative=(arc,velocity)=>[velocity,(5/7)*gravity*Math.sin(theta+curvature*arc)];
      for(let i=0;i<steps;i++){
        const a=derivative(s,v),b=derivative(s+h*a[0]/2,v+h*a[1]/2),c=derivative(s+h*b[0]/2,v+h*b[1]/2),d=derivative(s+h*c[0],v+h*c[1]);
        check(s+h*b[0]/2,v+h*b[1]/2);s+=h*(a[0]+2*b[0]+2*c[0]+d[0])/6;v+=h*(a[1]+2*b[1]+2*c[1]+d[1])/6;check(s,v);
      }
      const m=metrics(s,v),dx=Math.abs(curvature)<1e-9?s*Math.cos(theta):(Math.sin(m.direction)-Math.sin(theta))/curvature,dy=Math.abs(curvature)<1e-9?s*Math.sin(theta):(Math.cos(theta)-Math.cos(m.direction))/curvature;
      return {time,distance:s,x:x+dx,y:y+dy,vx:v*m.tx,vy:v*m.ty,speed:v,theta:m.direction,angularVelocity:side*v/radius,angle:angle+side*s/radius,normalForcePerMass:m.normal,frictionRequiredPerMass:m.frictionRequired};
    }
    return {initial,stateAt};
  }
  // At a rail end the sphere is released with its current linear and angular
  // velocity; frictionless flight cannot change its spin.
  function flightAt(release,time,gravity=9.81){
    if(!release||![release.x,release.y,release.vx,release.vy,release.angle,release.angularVelocity,time,gravity].every(Number.isFinite)||time<0||gravity<=0)throw Error('Trạng thái rời ray không hợp lệ.');
    return {x:release.x+release.vx*time,y:release.y+release.vy*time+.5*gravity*time*time,vx:release.vx,vy:release.vy+gravity*time,angle:release.angle+release.angularVelocity*time,angularVelocity:release.angularVelocity};
  }
  const api={makeRail,flightAt};if(typeof module!=='undefined')module.exports=api;else root.GuidedRail=api;
})(globalThis);
