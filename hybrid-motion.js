(function(root){
  function hydrate(data){
    if(!data||!data.hybrid||!Array.isArray(data.flights)||!Array.isArray(data.guides))throw Error('Dữ liệu quỹ đạo thử không hợp lệ.');
    const scene={...data,guides:data.guides.map(g=>{const rail=root.SlidingRail.makeRail(g.initial);return {...g,rail,points:Array.from({length:26},(_,i)=>rail.stateAt(g.duration*i/25))};})};return scene;
  }
  function stateAt(scene,t){
    const B=typeof module!=='undefined'?require('./world-basis'):root.WorldBasis;if(!B)throw Error('Thiếu hệ tọa độ thế giới 3D.');
    for(const guide of scene.guides)if(t>=guide.time&&t<guide.time+guide.duration){const p=guide.rail.stateAt(t-guide.time),worldPosition=B.point([p.x,p.y,B.z0]),worldVelocity=B.vector([p.vx,p.vy,0]),spin=B.vector([0,0,p.angularVelocity]),axis=B.vector([0,0,1]),h=Math.sin(p.angle/2);return {...p,z:worldPosition[2],vz:worldVelocity[2],worldPosition,worldVelocity,angularVelocity3D:spin,orientation:[axis[0]*h,axis[1]*h,axis[2]*h,Math.cos(p.angle/2)]};}
    let flight=scene.flights[0];for(const f of scene.flights){if(f.time>t)break;flight=f;}
    const dt=Math.max(0,t-flight.time),Rigid=typeof module!=='undefined'?require('./rigid-sphere-3d'):root.RigidSphere3D;if(!Rigid)throw Error('Thiếu mô-đun chuyển động 3D.');const axis=B.vector([0,0,1]),h=Math.sin(flight.angle/2),state=Rigid.advanceFree({position:B.point([flight.x,flight.y,B.z0]),velocity:B.vector([flight.postVx,flight.vy,0]),angularVelocity:B.vector([0,0,flight.omega]),orientation:[axis[0]*h,axis[1]*h,axis[2]*h,Math.cos(flight.angle/2)],radius:scene.radius,mass:1},dt,[0,scene.gravity,0]);return {x:B.localX(state.position),y:state.position[1],z:state.position[2],vx:B.cos*state.velocity[0]+B.sin*state.velocity[2],vy:state.velocity[1],vz:state.velocity[2],worldPosition:state.position,worldVelocity:state.velocity,angle:flight.angle+flight.omega*dt,angularVelocity:flight.omega,angularVelocity3D:state.angularVelocity,orientation:state.orientation};
  }
  root.HybridMotion={hydrate,stateAt};
})(globalThis);
