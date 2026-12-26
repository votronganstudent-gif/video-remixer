const {test}=require('node:test'),assert=require('node:assert/strict'),P=require('./prism-collision-3d');
const scene={radius:.12,gravity:1,z:0},prism={surfaceX:1,surfaceY:0,nx:1,ny:0,halfLength:1,thickness:.07,zMin:.061,zMax:.079};
test('3D prism clearance includes z separation and side thickness',()=>{assert.ok(Math.abs(P.distance(scene,{x:1.17,y:0},prism)-Math.hypot(.1,.061))<1e-10);assert.equal(P.project(scene,{...prism,zMin:.2,zMax:.3}),null);});
test('swept sphere hits an offset rail at its true 3D projected radius',()=>{const flight={x:2,y:-.405,postVx:-1,vy:0},hit=P.sweep(scene,flight,1.5,prism),projected=Math.sqrt(.12**2-.061**2);assert.ok(Math.abs(hit-(2-1.07-projected))<1e-8);});
test('sphere cannot hit a prism entirely beyond its radius in z',()=>{const f={x:2,y:0,postVx:-1,vy:0},far={...prism,zMin:.2,zMax:.3};assert.equal(P.sweep(scene,f,1.5,far),null);assert.ok(Math.abs(P.distance(scene,{x:1,y:0},far)-.2)<1e-12);});
test('key spanning the sphere centre has the full sphere radius in projection',()=>{const p=P.project(scene,{...prism,zMin:-.26,zMax:.26});assert.equal(p.dz,0);assert.equal(p.radius,scene.radius);});
