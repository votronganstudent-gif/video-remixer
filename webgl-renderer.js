// Orthographic WebGL scene. The physical trajectory is a 2D slice; keys are
// extruded along Z, and the sphere is centred inside the extrusion.
(function(root){
const Basis=typeof module!=='undefined'?require('./world-basis'):root.WorldBasis,VIEW_X=[.866,0,.5],VIEW_Y=[-.25,.866,.433],VIEW_SCALE=170;
function projectVector(v){const p=Basis.vector([v.x,v.y,v.z]);return {x:VIEW_X[0]*p[0]+VIEW_X[1]*p[1]+VIEW_X[2]*p[2],y:VIEW_Y[0]*p[0]+VIEW_Y[1]*p[1]+VIEW_Y[2]*p[2]};}
function makeRenderer(width,height){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});if(!gl)return null;
  const vert=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform vec3 camera;uniform vec2 size;uniform vec2 anchor;uniform float zoom;varying vec3 normal;varying vec3 color;void main(){vec3 local=p-camera;vec3 q=vec3(${Basis.cos}*local.x-${Basis.sin}*local.z,local.y,${Basis.sin}*local.x+${Basis.cos}*local.z);float px=size.x*anchor.x+zoom*(q.x*${VIEW_X[0]}+q.y*${VIEW_X[1]}.0+q.z*${VIEW_X[2]});float py=size.y*anchor.y+zoom*(q.x*${VIEW_Y[0]}+q.y*${VIEW_Y[1]}+q.z*${VIEW_Y[2]});float depth=-dot(q,vec3(-.433,-.5,.75))*.015;gl_Position=vec4(px/size.x*2.0-1.0,1.0-py/size.y*2.0,depth,1.0);normal=vec3(${Basis.cos}*n.x-${Basis.sin}*n.z,n.y,${Basis.sin}*n.x+${Basis.cos}*n.z);color=c;}`;
  const frag=`precision mediump float;varying vec3 normal;varying vec3 color;void main(){vec3 N=normalize(normal);float light=.65+.35*max(dot(N,normalize(vec3(-.3,-.55,1.0))),0.0);gl_FragColor=vec4(color*light,1.0);}`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vert));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,offset] of [['p',0],['n',12],['c',24]]){let loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}gl.uniform2f(gl.getUniformLocation(prog,'size'),width,height);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  function parse(hex){if(!/^#[a-f0-9]{6}$/i.test(hex))return [.4,.7,.8];return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
  let vertices=[];
  function triangle(a,b,c,col){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;for(const p of [a,b,c])vertices.push(...p,n[0]/len,n[1]/len,n[2]/len,...col);}
  function quad(a,b,c,d,col){triangle(a,b,c,col);triangle(a,c,d,col);}
  function prism(cx,cy,tx,ty,nx,ny,half,thick,z1,z2,col){let a=[cx-tx*half,cy-ty*half],b=[cx+tx*half,cy+ty*half],c=[b[0]+nx*thick,b[1]+ny*thick],d=[a[0]+nx*thick,a[1]+ny*thick],at=(v,z)=>[v[0],v[1],z];quad(at(a,z2),at(b,z2),at(c,z2),at(d,z2),col);quad(at(b,z1),at(a,z1),at(d,z1),at(c,z1),col);quad(at(a,z1),at(b,z1),at(b,z2),at(a,z2),col);quad(at(b,z1),at(c,z1),at(c,z2),at(b,z2),col);quad(at(c,z1),at(d,z1),at(d,z2),at(c,z2),col);quad(at(d,z1),at(a,z1),at(a,z2),at(d,z2),col);}
  function sphere(x,y,z,r,col,angle){let lat=16,lon=24,ca=Math.cos(angle),sa=Math.sin(angle);for(let i=0;i<lat;i++){let a=-Math.PI/2+Math.PI*i/lat,b=-Math.PI/2+Math.PI*(i+1)/lat;for(let j=0;j<lon;j++){let q=2*Math.PI*j/lon,q2=2*Math.PI*(j+1)/lon,point=(t,p)=>{let xx=r*Math.cos(t)*Math.cos(p),yy=r*Math.sin(t);if(Array.isArray(angle)){const [a,b,c,d]=angle,zz=r*Math.cos(t)*Math.sin(p),u=2*(b*zz-c*yy),v=2*(c*xx-a*zz),w=2*(a*yy-b*xx);return [x+xx+d*u+b*w-c*v,y+yy+d*v+c*u-a*w,z+zz+d*w+a*v-b*u]}return [x+ca*xx-sa*yy,y+sa*xx+ca*yy,z+r*Math.cos(t)*Math.sin(p)];},stripe=(i===7||i===8)?col.map(c=>c*.42):col;quad(point(a,q),point(a,q2),point(b,q2),point(b,q),stripe);}}}
  function line(x1,y1,x2,y2,z,col,side=1){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<1e-8)return;const tx=dx/L,ty=dy/L;prism((x1+x2)/2,(y1+y2)/2,tx,ty,-ty,tx,L/2,.018*side,z-.009,z+.009,col);}
  function sparkle(x,y,z,size,col){const c=[x,y,z],a=[x-size,y,z],b=[x,y-size,z],d=[x+size,y,z],e=[x,y+size,z];triangle(c,a,b,col);triangle(c,b,d,col);triangle(c,d,e,col);triangle(c,e,a,col);}
  function draw(scene,t,lead,ball,keyColor,trailEnabled=false,anchor=[.5,.45]){vertices=[];const worldTime=Math.max(0,t-lead)+(t>=lead?1e-9:0),b=scene.mode==='bouncing'?(t<lead?SceneEngine.launchRailState(scene,t-lead):SceneEngine.stateAt(scene,worldTime)):(t<lead?{x:scene.speed*(t-lead),y:0}:SceneEngine.stateAt(scene,worldTime));
    const z=.15,railColor=[.66,.73,.78],offset=Math.min(.07,scene.radius*.7),radial=SceneEngine.railContactRadius(scene.radius);
    if(scene.mode==='rolling'){for(const sign of [-1,1])line(b.x-5,radial,b.x+5,radial,z+sign*offset,railColor);for(const e of scene.events){if(Math.abs(e.x-b.x)>5)continue;const active=worldTime>=e.time&&t>=lead,col=active?parse(keyColor(e.index)):[.15,.18,.23];prism(e.x+e.width/2,scene.radius,1,0,0,1,e.width/2,.07,z-.26,z+.26,col);}}
    else {for(const sign of [-1,1]){let last=null;for(let i=0;i<=28;i++){let p=SceneEngine.launchRailState(scene,-lead+lead*i/28),v=[p.x-p.ty*radial,p.y+p.tx*radial];if(last)line(last[0],last[1],v[0],v[1],z+sign*offset,railColor);last=v;}}
      for(const guide of scene.guides||[]){for(const sign of [-1,1]){let last=null;for(const p of guide.points){const side=guide.initial.side,v=[p.x-side*Math.sin(p.theta)*radial,p.y+side*Math.cos(p.theta)*radial];if(last&&Math.abs(v[0]-b.x)<7&&Math.abs(v[1]-b.y)<9)line(last[0],last[1],v[0],v[1],z+sign*offset,railColor,side);last=v;}}}
      for(const e of scene.events){if(Math.abs(e.x-b.x)>5||Math.abs(e.y-b.y)>7)continue;const active=worldTime>=e.time&&t>=lead,col=active?parse(keyColor(e.index)):[.13,.16,.20];prism(e.surfaceX,e.surfaceY,-e.ny,e.nx,e.nx,e.ny,e.halfLength,.07,z-.26,z+.26,col);}}
    if(trailEnabled)for(let i=1;i<=12;i++){const past=t-i*.045;if(past<0)break;const p=scene.mode==='bouncing'?(past<lead?SceneEngine.launchRailState(scene,past-lead):SceneEngine.stateAt(scene,past-lead)):(past<lead?{x:scene.speed*(past-lead),y:0}:SceneEngine.stateAt(scene,past-lead));const fade=1-i/14,jitter=.035,px=p.x+Math.sin(i*12.9898)*jitter,py=p.y+Math.cos(i*8.137)*jitter,col=[.9*fade,.73*fade,.28*fade];sparkle(px,py,z+.015,.012+.012*fade,col);}
    const contact=SceneEngine.railContactRadius(scene.radius),angle=scene.mode==='bouncing'?(t<lead?b.distance/contact:(b.angle??scene.speed*(t-lead)/contact)):scene.speed*(t-lead)/scene.radius;
    sphere(b.x,b.y,z,scene.radius,parse(ball),angle);gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(gl.getUniformLocation(prog,'zoom'),VIEW_SCALE);gl.uniform3f(gl.getUniformLocation(prog,'camera'),b.x,b.y,.15);gl.uniform2f(gl.getUniformLocation(prog,'anchor'),anchor[0],anchor[1]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);return canvas;
  }
  function drawFree3D(scene,t,lead,ball,keyColor,anchor=[.5,.45],trail=true){
    vertices=[];const time=t-lead+1e-9,b=Free3DScene.stateAt(scene,time),pos=b.position;
    for(const box of scene.boxes.concat(scene.rails)){const delta=box.center.map((x,i)=>x-pos[i]);if(Math.hypot(...delta)>10)continue;const active=!box.rail&&time>=scene.events[box.index].time&&t>=lead,col=box.rail?[.57,.84,.93]:active?parse(keyColor(box.index)):[.13,.16,.20],v=(x,y,z)=>box.center.map((c,i)=>c+x*box.half[0]*box.axes[0][i]+y*box.half[1]*box.axes[1][i]+z*box.half[2]*box.axes[2][i]);
      for(const [a,b,c,d] of [[[1,1,1],[-1,1,1],[-1,-1,1],[1,-1,1]],[[-1,1,-1],[1,1,-1],[1,-1,-1],[-1,-1,-1]],[[1,1,-1],[1,1,1],[1,-1,1],[1,-1,-1]],[[-1,1,1],[-1,1,-1],[-1,-1,-1],[-1,-1,1]],[[1,1,-1],[-1,1,-1],[-1,1,1],[1,1,1]],[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]])quad(v(...a),v(...b),v(...c),v(...d),col);
    }
    if(trail)for(let i=1;i<=22&&t>=i*.028;i++){
      const p=Free3DScene.stateAt(scene,time-i*.028).position;
      const f=1-i/24;
      sparkle(p[0]+.032*Math.sin(11*i),p[1]+.029*Math.cos(i*8),p[2],.021*f,[f,.8*f,.41*f]);
    }
    const past=Free3DScene.stateAt(scene,Math.max(-lead,time-.16)).position;
    const drift=projectVector({x:pos[0]-past[0],y:pos[1]-past[1],z:pos[2]-past[2]});
    anchor=[anchor[0]+(scene.rules?.spread??.075)*Math.tanh(drift.x*2),anchor[1]+.035*Math.tanh(drift.y)];
    gl.uniform1f(gl.getUniformLocation(prog,'zoom'),scene.rules?.zoom??190);
    sphere(...pos,scene.radius,parse(ball),b.orientation);gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(gl.getUniformLocation(prog,'camera'),...pos);gl.uniform2f(gl.getUniformLocation(prog,'anchor'),...anchor);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);return canvas;
  }
  return {draw,drawFree3D};
}
root.WebGLScene={makeRenderer,projectVector,viewScale:VIEW_SCALE};if(typeof module!=='undefined')module.exports={projectVector,viewScale:VIEW_SCALE};
})(globalThis);
