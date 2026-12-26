import {backdrop,sparks,pattern} from '../creative/art.mjs';
import {mountStudio} from '../creative/studio.mjs';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const V=(x,y,z)=>new T.Vector3(x,-y,z);
const palette=[0xdfff00,0xffe000,0xdcff00,0xffa000,0xff4de1,0x00fffb,0x73ff00,0xff42d0,0xff11d4,0xff22bb,0xff189b,0xffba00,0xff41d4,0xff00a0,0x00ffff,0xff6bfc,0x8d00ff,0x60ff00,0xf1ff00,0xff14f1,0xff61e4,0x08ff21,0x05ffff,0xff70d0];
const xyz=p=>V(...p);
function radial(){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [p,a] of [[0,1],[.18,.7],[.42,.33],[.7,.094],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
  return new T.CanvasTexture(c);
}

function grain(){
  const c=document.createElement('canvas');c.width=128;c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#d59459';ctx.fillRect(0,0,128,256);
  for(let y=0;y<256;y++){
    ctx.strokeStyle='rgba(89,32,5,'+(.16+.12*Math.sin(y*1.63))+')';
    ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(53,y+Math.sin(y*.12)*8,128,y+3);ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function make(w,h){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setSize(w,h,false);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const sun=new T.DirectionalLight(0xffdfd9,2.1);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-3,right:3,top:3.6,bottom:-3.6,near:.1,far:12});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias=.003;sun.shadow.bias=-.0003;sun.shadow.radius=4.5;
  const bounceLights=Array.from({length:3},()=>new T.PointLight(0xffffff,0,1.65,1.5));
  const wall=new T.Mesh(new T.PlaneGeometry(10,11),new T.ShadowMaterial({opacity:.21}));
  wall.receiveShadow=true;
  const cylinder=new T.CylinderGeometry(1,1,1,12);
  const camera=new T.PerspectiveCamera(74,w/h,.05,20);
  const halo=radial(),wood=grain();
  const metal=new T.MeshStandardMaterial({color:0xb1a7ac,metalness:.68,roughness:.24});
  const black=new T.MeshStandardMaterial({color:0x221c25,metalness:.54,roughness:.36});
  const sphere=new T.SphereGeometry(.12,44,32);
  const orb=new T.ShaderMaterial({
    uniforms:{paint:{value:wood},mapped:{value:false},tint:{value:new T.Color()},style:{value:0},rim:{value:new T.Color()}},
    vertexShader:`varying vec2 st;varying vec3 p,n,v;
      void main(){st=uv;p=normal;n=normalMatrix*normal;vec4 eye=modelViewMatrix*vec4(position,1.);v=-eye.xyz;gl_Position=projectionMatrix*eye;}`,
    fragmentShader:`uniform sampler2D paint;uniform bool mapped;varying vec2 st;varying vec3 p,n,v;uniform vec3 tint,rim;uniform float style;
    void main(){
      vec3 N=normalize(n),L=normalize(vec3(-.52,.74,.65)),eye=normalize(v),r=reflect(-eye,N);
      float edge=pow(1.-max(dot(N,eye),0.),2.);
      float f=sin(4.*p.x+3.*p.y-2.*p.z+sin(p.y*5.+p.z*2.)*.45+sin(14.*p.z)*.13+sin(p.x*17.+p.z*8.)*.18);
      float vein=pow(max(0.,1.-abs(f)),8.);
      vec3 pigment=tint*(.085+.48*max(dot(N,L),0.)+.15*p.y+.13*f*f)+vec3(1.,.16,.012)*vein*.45;
      if(style==1.){vec3 cell=floor(p*8.);pigment=.26+.66*cos(vec3(1.,2.,3.)*dot(cell,vec3(1.7,2.3,5.9)));}
      if(style==2.)pigment=tint*(1.25+.38*dot(N,L));
      if(mapped){
        vec4 tex=texture2D(paint,st);
        pigment=mix(tint,tex.rgb,tex.a)*(.20+1.0*max(dot(N,L),0.));
      }
      vec3 c=pigment*(1.-.75*edge)+rim*(.025+edge*.4)*max(0.,N.y+.5);
      c+=vec3(1.,.83,.7)*pow(max(0.,dot(r,L)),90.);
      c+=vec3(.19,.28,.5)*smoothstep(.91,.99,r.y)*(.5+.5*sin(r.x*15.));
      c+=vec3(.21,.012,.008)*smoothstep(.8,1.,-r.y);
      if(mapped){
        c+=vec3(.72,.62,.45)*pow(max(0.,dot(r,normalize(vec3(-.5,.52,.6)))),25.);
        c+=vec3(1.,.71,.24)*pow(1.-max(dot(N,eye),0.),4.)*1.44;
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});
  const ball=new T.Mesh(sphere,orb);ball.castShadow=true;
  let design,model,world,keys,objects,particles,ballShadow;
  function mesh(parent,geometry,material,pos){
    const obj=new T.Mesh(geometry,material);obj.position.copy(pos);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj;
  }
  function bar(parent,a,b,r,mat=metal){
    const o=mesh(parent,cylinder,mat,a.clone().lerp(b,.5));
    o.scale.set(r,a.distanceTo(b),r);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
    return o;
  }
  function sprite(parent,pos,size,color,shadow=false){
    const mat=new T.SpriteMaterial({map:halo,color,depthWrite:false,transparent:true,blending:shadow?T.NormalBlending:T.AdditiveBlending});
    const s=new T.Sprite(mat);s.position.copy(pos);s.scale.setScalar(size);parent.add(s);return s;
  }
  function hardware(group,rods){
    for(const [a,b,r] of rods){
      bar(group,xyz(a).sub(group.position),xyz(b).sub(group.position),r,r>.03?black:metal);
    }
  }
  const textures=[];
  function texture(image){
    const map=new T.CanvasTexture(image);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    textures.push(map);return map;
  }
  const legacy=id=>['mosaic','stars','neon'].includes(id);
  function rebuild(s,look){
    for(const map of textures.splice(0))map.dispose();
    design=look;
    const {images,ball:marble,keys:deck,rail}=look;
    ball.geometry=look.shapes.ball?.geometry||sphere;
    const paint=images.ball||(!legacy(marble.family)&&pattern(marble,'ball'));
    orb.uniforms.paint.value=paint?texture(paint):wood;
    orb.uniforms.mapped.value=!!paint;
    const keyMaps=images.keys?[texture(images.keys)]:legacy(deck.family)?[]:[0,1,2].map(n=>texture(pattern(deck,'keys',n)));
    sun.color.set(look.lighting==='warm'?0xffc47f:look.lighting==='cool'?0xa7d8ff:0xffdfd9);
    const railPaint=images.rail||(rail.style==='wafer'&&pattern(rail,'rail'));
    metal.map=railPaint?texture(railPaint):null;
    metal.color.set(railPaint?'#ffffff':legacy(rail.family)&&!look.inspired?'#b1a7ac':rail.colors[1]);
    metal.metalness=railPaint?.16:.51;metal.roughness=.23;metal.needsUpdate=true;
    metal.emissive.copy(metal.color).multiplyScalar(images.rail||legacy(rail.family)?0:.1);
    if(world)world.traverse(o=>{
      if(o.geometry?.userData.disposable)o.geometry.dispose();
      if(o.material&&! [orb,metal,black,wall.material].includes(o.material))o.material.dispose();
    });
    model=s;world=new T.Scene();world.add(ball,wall,sun,sun.target,...bounceLights);
    ballShadow=sprite(world,V(0,0,-.66),.65,0x120612,true);ballShadow.material.opacity=.18;
    world.add(new T.HemisphereLight(0xffebe8,0x685069,1.45));
    for(const [x,y,z,power,color] of [[3,-1,1,1.2,0xbabaff],[-2,2,-1,2.7,0xffedf5]]){
      const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);world.add(light);
    }
    keys=s.events.map(e=>{
      const group=new T.Group(),body=new T.Group();world.add(group);group.add(body);
      const {surface,box,rods}=e.spatial;
      group.position.copy(xyz(surface));
      const [u,n,w]=box.axes;
      body.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xyz(u),xyz(n).negate(),xyz(w)));
      const chapter=deck.family==='nursery'?e.index%3:deck.family==='neon'||deck.family==='christmas'?e.chapter:0;
      const geometry=look.shapes.keys?.geometry||(chapter===2&&!keyMaps.length?new T.CylinderGeometry(e.halfLength,e.halfLength,e.thick,32):new RoundedBoxGeometry(e.halfLength*2,e.thick,.44,2,.006));if(!look.shapes.keys)geometry.userData.disposable=true;
      const mat=new T.MeshStandardMaterial({color:0x241924,roughness:.32,metalness:.33});
      const plate=mesh(body,geometry,mat,V(0,e.thick/2,0));
      if(look.shapes.keys)plate.scale.set(e.halfLength*2,e.thick,.44);
      if(keyMaps.length){
        mat.map=keyMaps[chapter%keyMaps.length];mat.emissiveMap=mat.map;mat.metalness=.14;
      }else if(chapter===1){mat.map=wood;mat.metalness=.08;}
      hardware(group,rods);
      const shade=sprite(group,V(.11,.14,-.68),.91,0x13070c,true);
      shade.scale.y=.41;shade.material.rotation=body.rotation.z;shade.material.opacity=.24;
      const spill=sprite(group,V(0,0,-.714-surface[2]),3.15,0xffffff);
      const glow=sprite(group,V(0,0,.25),.69,0xffffff);
      return {group,e,mat,glow,spill,chapter};
    });
    objects=keys.map(k=>k.group);
    for(const rail of s.rails){
      const g=new T.Group();world.add(g);objects.push(g);
      g.position.copy(xyz(rail.path[Math.floor(rail.path.length/2)]));
      const pts=rail.path.map(p=>xyz(p).sub(g.position));
      for(const side of [-1,1]){
        const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p.x,p.y,side*s.span)));
        const tube=new T.TubeGeometry(path,pts.length*2,s.rod,8,false);tube.userData.disposable=true;
        mesh(g,tube,metal,V(0,0,0));
      }
      hardware(g,rail.rods);
      g.userData.reach=pts[0].distanceTo(pts.at(-1));
    }
    particles=Array.from({length:42},()=>sprite(world,V(0,0,0),.05,0xffd884));
  }
  function draw(s,t,ctx,look,color,keyColor,trail){
    if(renderer.domElement.width!==ctx.canvas.width){w=ctx.canvas.width;h=ctx.canvas.height;renderer.setSize(w,h,false);}
    if(model!==s||look!==design)rebuild(s,look);
    const style=look.ball.family;
    const b=Concert.stateAt(s,t);
    // Filter world positions, never the instantaneous collision velocity.
    // Sampling both sides of the playhead keeps scrubbing and export identical.
    let x=0,y=0,z=0,weight=0;
    for(let i=-12;i<=12;i++){
      const dt=i*.038;
      const p=Concert.stateAt(s,t+dt+.014),k=Math.exp(-.5*(dt/.145)**2);
      x+=p.position[0]*k;y+=p.y*k;z+=p.position[2]*k;weight+=k;
    }
    x=x/weight-.48*Math.exp(-t*4.1);
    y=y/weight;
    camera.position.set(x,-y,2.62+z/weight*.52);
    sun.position.set(x-1.17,-y+1.78,5.2);
    sun.target.position.set(x,-y,0);
    wall.position.set(x,-y,-.75);
    let lightIndex=0;
    for(const light of bounceLights)light.intensity=0;
    camera.lookAt(x,-y,0);
    const dark=style==='mosaic',stars=style==='stars';
    backdrop(ctx,look,w,h,t,x,y);
    for(const o of objects){
      const pad=o.userData.reach||0;
      o.visible=Math.abs(o.position.x-x)<2.9+pad&&Math.abs(o.position.y+y)<3.65+pad;
    }
    orb.uniforms.rim.value.set(0x37151b);
    for(let j=keys.length-1;j>=0;j--){
      const {group,e,mat,spill,glow,chapter}=keys[j];
      if(!group.visible)continue;
      const age=t-e.time,active=age>=-1e-8;
      const painted=!!mat.emissiveMap;
      const colors=look.keys.colors;
      const hue=new T.Color(keyColor||(!painted&&!look.inspired?palette[e.index%palette.length]:colors[(e.index+look.keys.seed)%4]));
      const flash=active?Math.exp(-age*5):0;
      mat.color.set(chapter===1?(active?0xffebcc:0xa69a8c):active?0x49404a:0x191319);
      if(chapter===1&&!painted)hue.set(0xffac55);
      mat.emissive.copy(hue).multiplyScalar(active?(chapter===1?.05+.28*flash:1.55+flash*2):0);
      if(painted){
        const nurseryArt=look.keys.family==='nursery'&&!look.images.keys;
        mat.color.set(nurseryArt?(active?0xbcbabe:0x929199):(active?0xffffff:0x969399));
        mat.emissive.set(0xfff8e8).multiplyScalar(nurseryArt?(active?.10+flash*.18:.035):(active?.27+flash*.95:.042));
      }
      for(const o of [spill,glow]){o.visible=active;o.material.color.copy(hue)}
      spill.material.opacity=(painted?.40:chapter===1?.16:dark?.24:.5)*Math.exp(-age*.52);
      glow.material.opacity=look.keys.family==='nursery'&&!look.images.keys?.045+flash*.055:(painted?.19:chapter===1?.015:.22)+flash*.21;
      if(active&&age<1.5&&lightIndex<bounceLights.length){
        if(!lightIndex)orb.uniforms.rim.value.copy(hue).multiplyScalar(Math.exp(-age*2.8));
        const light=bounceLights[lightIndex++];
        light.position.copy(group.position);light.position.z+=.12;
        light.color.copy(hue);light.intensity=(chapter===1?.08:.28)*Math.exp(-age*2);
      }
    }
    orb.uniforms.tint.value.set(look.inspired?look.ball.colors[0]:color);orb.uniforms.style.value=dark?1:stars?2:0;
    ballShadow.position.copy(V(b.position[0]+.13,b.y+.19,-.68));
    ball.position.copy(xyz(b.position));ball.rotation.set(.38,.15,-b.angle,'ZYX');
    for(let i=0;i<particles.length;i++){
      const o=particles[i],age=(i+1)*.016;
      o.visible=trail&&age<t;
      if(!o.visible)continue;
      const p=Concert.stateAt(s,t-age),a=t-age;
      o.position.copy(V(p.position[0]+.085*Math.sin(71*a),p.y+.08*Math.cos(a*138),p.position[2]+.01));
      o.scale.setScalar(.037+.075*Math.sin(213*a)**4);o.material.opacity=(1-i/42)*1.5;
    }
    renderer.render(world,camera);ctx.drawImage(renderer.domElement,0,0);
    sparks(ctx,w,h,t,s,look,x,y,camera.position.z);
  }
  return {draw};
}
window.ConcertView={make,mountStudio};
