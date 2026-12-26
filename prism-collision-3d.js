// Sphere centre moves in a plane of fixed z; each obstacle is a static
// oriented rectangular prism with its extrusion parallel to z.
(function(root){
  const E=typeof module!=='undefined'?require('./scene-engine'):root.SceneEngine;
  function project(scene,prism){
    const {radius,z=0}=scene,{surfaceX,surfaceY,nx,ny,halfLength,thickness=.07,zMin,zMax}=prism;
    if(![radius,z,surfaceX,surfaceY,nx,ny,halfLength,thickness,zMin,zMax].every(Number.isFinite)||radius<=0||halfLength<=0||thickness<0||zMin>zMax||Math.abs(Math.hypot(nx,ny)-1)>1e-6)throw Error('Hình học va chạm 3D không hợp lệ.');
    const dz=Math.max(0,zMin-z,z-zMax);if(dz>radius)return null;
    return {radius:Math.sqrt(Math.max(0,radius*radius-dz*dz)),dz,face:{surfaceX,surfaceY,nx,ny,halfLength},thickness};
  }
  function distance(scene,position,prism){project(scene,prism);if(!position||![position.x,position.y].every(Number.isFinite))throw Error('Vị trí bóng không hợp lệ.');const dx=position.x-prism.surfaceX,dy=position.y-prism.surfaceY,tangent=-dx*prism.ny+dy*prism.nx,normal=dx*prism.nx+dy*prism.ny,u=Math.max(0,Math.abs(tangent)-prism.halfLength),v=Math.max(0,-normal,normal-(prism.thickness??.07)),dz=Math.max(0,prism.zMin-(scene.z??0),(scene.z??0)-prism.zMax);return Math.hypot(u,v,dz);}
  function sweep(scene,flight,duration,prism){const p=project(scene,prism);if(!p)return null;if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(scene.gravity)||scene.gravity<=0)throw Error('Thời gian hoặc trọng lực quét 3D không hợp lệ.');return E.sweepKey({gravity:scene.gravity,radius:Math.max(p.radius,1e-10)},flight,duration,p.face,p.thickness);}
  const api={project,distance,sweep};if(typeof module!=='undefined')module.exports=api;else root.PrismCollision3D=api;
})(globalThis);
