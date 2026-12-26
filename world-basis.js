// Embed the vertical route plane in 3D with a fixed yaw.  Gravity is unchanged.
(function(root){
  const yaw=.18,c=Math.cos(yaw),s=Math.sin(yaw),z0=.15;
  function vector(v){return [c*v[0]-s*v[2],v[1],s*v[0]+c*v[2]];}
  function point(v){const p=vector([v[0],v[1],v[2]-z0]);return [p[0],p[1],p[2]+z0];}
  function localX(p){return c*p[0]+s*(p[2]-z0);}
  const api={yaw,cos:c,sin:s,z0,vector,point,localX};if(typeof module!=='undefined')module.exports=api;else root.WorldBasis=api;
})(globalThis);
