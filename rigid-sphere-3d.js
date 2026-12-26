// Ideal rigid sphere in 3D against a fixed surface. Coordinates and normals
// are world-space; normal points from the surface toward the sphere centre.
(function(root){
  const finite=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
  function check(state){if(!state||!finite(state.position)||!finite(state.velocity)||!finite(state.angularVelocity)||!Number.isFinite(state.radius)||state.radius<=0||!Number.isFinite(state.mass??1)||(state.mass??1)<=0)throw Error('Trạng thái quả cầu 3D không hợp lệ.');}
  function advanceFree(state,time,gravity=[0,9.81,0]){
    check(state);if(!Number.isFinite(time)||time<0||!finite(gravity))throw Error('Thời gian hoặc trọng lực 3D không hợp lệ.');
    const q=state.orientation??[0,0,0,1];if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.hypot(...q)<1e-12)throw Error('Hướng quay 3D không hợp lệ.');
    const norm=Math.hypot(...q),base=q.map(x=>x/norm),w=state.angularVelocity,mag=Math.hypot(...w),s=mag>1e-12?Math.sin(mag*time/2)/mag:time/2,d=[w[0]*s,w[1]*s,w[2]*s,Math.cos(mag*time/2)];
    const [x,y,z,k]=d,[a,b,c,h]=base,orientation=[k*a+x*h+y*c-z*b,k*b-x*c+y*h+z*a,k*c+x*b-y*a+z*h,k*h-x*a-y*b-z*c];
    return {...state,position:add(add(state.position,mul(state.velocity,time)),mul(gravity,.5*time*time)),velocity:add(state.velocity,mul(gravity,time)),angularVelocity:[...w],orientation};
  }
  function impact(state,normal,options={}){
    check(state);const restitution=options.restitution??.6,friction=options.friction??0;if(!finite(normal)||!Number.isFinite(restitution)||restitution<0||restitution>1||!Number.isFinite(friction)||friction<0)throw Error('Thông số va chạm 3D không hợp lệ.');
    const nmag=Math.hypot(...normal);if(nmag<1e-12)throw Error('Pháp tuyến 3D không hợp lệ.');const n=mul(normal,1/nmag),mass=state.mass??1,inertia=.4*mass*state.radius**2,arm=mul(n,-state.radius),contactVelocity=add(state.velocity,cross(state.angularVelocity,arm)),vn=dot(contactVelocity,n);if(vn>=-1e-10)throw Error('Bóng không tiến vào mặt va chạm.');
    const jn=-(1+restitution)*vn*mass,tangent=add(contactVelocity,mul(n,-vn)),denominator=1/mass+state.radius**2/inertia,raw=mul(tangent,-1/denominator),rawMag=Math.hypot(...raw),limit=friction*jn,jt=rawMag>limit&&rawMag>0?mul(raw,limit/rawMag):raw,impulse=add(mul(n,jn),jt),velocity=add(state.velocity,mul(impulse,1/mass)),angularVelocity=add(state.angularVelocity,mul(cross(arm,jt),1/inertia));
    return {...state,position:[...state.position],velocity,angularVelocity,impulse,normalImpulse:jn,tangentialImpulse:jt,sliding:rawMag>limit+1e-10};
  }
  const api={advanceFree,impact};if(typeof module!=='undefined')module.exports=api;else root.RigidSphere3D=api;
})(globalThis);
