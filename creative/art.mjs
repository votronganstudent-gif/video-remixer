import {random} from './director.mjs';
import villageURL from '../assets/winter-village.png';
export const village=new Image();
village.src=villageURL;
import nurseryURL from '../assets/nursery.png';
export const nursery=new Image();
nursery.src=nurseryURL;
export const ready=Promise.allSettled([village.decode(),nursery.decode()]);

export function canvas(w,h=w){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function star(g,x,y,r,n=4){
  g.beginPath();
  for(let i=0;i<2*n;i++){
    const a=i*Math.PI/n,d=i%2?r*.32:r;
    g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
  }
  g.closePath();g.fill();
}
function flake(g,x,y,r){
  g.save();g.translate(x,y);g.lineWidth=r*.082;g.lineCap='round';
  for(let i=0;i<6;i++){
    g.beginPath();g.moveTo(0,0);g.lineTo(0,r);
    for(const sign of [-1,1]){g.moveTo(0,.54*r);g.lineTo(sign*.24*r,.78*r)}
    g.stroke();g.rotate(Math.PI/3);
  }
  g.restore();
}
export function pattern(slot,key,chapter=0){
  const isBall=key==='ball',w=isBall?1024:512,h=512,c=canvas(w,h),g=c.getContext('2d');
  const [red,gold,green,cream]=slot.colors;
  const holiday=slot.family==='christmas';
  const rand=random(slot.seed);
  const phase=Math.floor(rand()*96);
  g.fillStyle=red;g.fillRect(0,0,w,h);
  if(slot.style==='solid'){
    g.fillStyle=key==='rail'?gold:red;g.fillRect(0,0,w,h);return c;
  }
  if(slot.style==='rainbow'){
    const sweets=[red,'#fffbe7','#ffad00','#fffbe7','#00c9b4','#fffbe7','#9251fc','#fffbe7'];
    for(let i=-8;i<24;i++){
      g.fillStyle=sweets[(i+8)%8];
      g.beginPath();
      const x=i*64+phase;
      g.moveTo(x,0);g.lineTo(x+65,0);g.bezierCurveTo(x+65,200,x+385,312,x+385,h);
      g.lineTo(x+320,h);g.bezierCurveTo(x+320,312,x,200,x,0);g.fill();
    }
    return c;
  }
  if(slot.style==='wafer'){
    g.fillStyle='#ffcf84';g.fillRect(0,0,w,h);
    for(let x=-64;x<=w;x+=32){
      g.fillStyle='#9a4c29';g.beginPath();g.moveTo(x,0);g.lineTo(x+12,0);g.lineTo(x+44,h);g.lineTo(x+32,h);g.fill();
    }
    return c;
  }
  if(slot.style==='toys'||(!isBall&&slot.family==='nursery')){
    const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
    const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
    const brown='#a75b35',ink='#512b2a';
    box(0,0,512,512,0,[green,red,gold][chapter]);box(18,18,476,476,48,cream);
    g.translate(256,256);
    if(chapter===0){
      for(const x of [-112,112]){dot(x,-95,64,brown);dot(x,-95,40,'#ffb9a5')}
      dot(0,5,146,brown);dot(0,50,70,'#ffe3b9');
      for(const x of [-66,66])dot(x,-16,16,ink);dot(0,32,21,ink);
    }else if(chapter===1){
      g.rotate(.48);box(-30,-195,60,100,30,gold);box(-90,-106,180,282,40,green);
      box(-76,-46,152,204,28,'#ffffff');box(-106,-134,212,54,19,red);
      for(let y=-16;y<142;y+=38)box(-76,y,54,12,6,'#409da6');
    }else{
      g.rotate(-.5);dot(0,90,95,red);dot(0,90,53,cream);dot(0,-65,123,green);
      g.fillStyle=gold;star(g,0,-65,95,5);
    }
    return c;
  }
  if(isBall){
    if(holiday){
      g.fillStyle=gold;
      g.translate(phase,0);
      for(const y of [82,98,140,368,410,426])g.fillRect(-phase,y,w,7);
      g.fillStyle=cream;g.strokeStyle=cream;
      for(let x=-128;x<w;x+=128){
        flake(g,x+64,256,56);
        star(g,x,256,14);
        for(const y of [119,393])star(g,x+32,y,13);
        for(const y of [165,347])star(g,x+5,y,10);
      }
    }else{
      g.fillStyle=green;
      for(let x=-512;x<w;x+=128){
        g.beginPath();g.moveTo(x,0);g.lineTo(x+60,0);g.lineTo(x+572,h);g.lineTo(x+512,h);g.fill();
      }
      g.fillStyle=gold;for(let i=0;i<105;i++)star(g,rand()*w,rand()*h,5+rand()*15);
    }
  }else if(holiday&&chapter===1){
    g.fillStyle=green;g.fillRect(0,0,w,h);
    g.fillStyle=gold;g.fillRect(214,0,84,h);g.fillRect(0,216,w,80);
    g.strokeStyle=cream;g.lineWidth=9;g.strokeRect(16,16,480,480);
    g.fillStyle=red;g.beginPath();g.arc(256,256,94,0,Math.PI*2);g.fill();
    flake(g,256,256,72);
  }else if(holiday&&chapter===2){
    g.fillStyle='#99502b';g.fillRect(0,0,w,h);
    g.strokeStyle=cream;g.lineWidth=15;g.beginPath();g.roundRect(26,26,460,460,44);g.stroke();
    flake(g,256,256,158);
  }else{
    g.fillStyle=cream;g.fillRect(0,0,w,h);
    for(let i=-4;i<5;i++){
      g.fillStyle=holiday?red:(i%2?red:green);
      const x=i*(holiday?205:128)+phase;
      for(const [start,size] of (holiday?[[0,98],[116,18]]:[[0,55],[70,12]])){
        g.beginPath();g.moveTo(x+start,0);g.lineTo(x+start+size,0);g.lineTo(x+start+size+512,h);g.lineTo(x+start+512,h);g.fill();
      }
    }
  }
  return c;
}
export function cover(ctx,img,w,h,dx=0,dy=0,zoom=1){
  const k=Math.max(w/img.width,h/img.height)*zoom;
  const a=img.width*k,b=img.height*k;
  ctx.drawImage(img,(w-a)*(.5+dx),(h-b)*(.5+dy),a,b);
}
export function backdrop(ctx,look,w,h,t,x,y){
  const {background:b,images}=look,theme=b.family;
  const g=ctx.createRadialGradient(w*.48,h*.46,0,w*.49,h*.45,h*.69);
  g.addColorStop(0,b.colors[4]);g.addColorStop(1,b.colors[5]);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const image=images.background||b.style!=='solid'&&(theme==='nursery'&&nursery.naturalWidth?nursery:theme==='christmas'&&village.naturalWidth?village:null);
  if(image){
    cover(ctx,image,w,h,.26*Math.tanh(x*.64),.26*Math.sin(y*.09),1.06);
    ctx.fillStyle=images.background?'rgba(5,10,22,.26)':'rgba(3,12,24,.09)';ctx.fillRect(0,0,w,h);
    if(!images.background){
      const veil=ctx.createLinearGradient(0,h*.62,0,h);
      veil.addColorStop(0,'#021b2400');veil.addColorStop(.62,'#00132156');veil.addColorStop(1,'#0d162026');
      ctx.fillStyle=veil;ctx.fillRect(0,h*.62,w,h*.38);
    }
    if(look.inspired){ctx.fillStyle=b.colors[4]+'66';ctx.fillRect(0,0,w,h)}
  }
  if(look.lighting){
    ctx.fillStyle=look.lighting==='warm'?'#ff94231a':'#418dff28';ctx.fillRect(0,0,w,h);
  }
  if(['neon','stars','mosaic'].includes(theme)&&!images.background)return;
  const snow=['ice','christmas'].includes(theme);
  const rng=random(b.seed),scale=w/576;
  ctx.save();ctx.scale(scale,scale);
  for(let i=0;i<(snow?125:52);i++){
    const k=rng(),v=rng(),u=rng(),size=(.6+2.2*k*k);
    const px=((v*620+Math.sin(t*.8+u*19)*13-14*x*k)%620+620)%620-22;
    const py=(u*1100+(snow?1:-1)*t*(15+35*k)+y*2*k+11000)%1100-38;
    ctx.fillStyle=snow?'#f8fcff':b.colors[i%4];ctx.globalAlpha=.19+.6*k;
    if(i%13===0)star(ctx,px,py,2.8*size);
    else{ctx.beginPath();ctx.arc(px,py,size,0,Math.PI*2);ctx.fill()}
  }
  ctx.restore();
}
export function sparks(ctx,w,h,t,s,look,cameraX,cameraY,cameraZ){
  if(!['nursery','christmas','ice','candy','pulse','forest','amber'].includes(look.keys.family))return;
  const scale=h/(2*Math.tan(37*Math.PI/180));
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=s.events.length-1;i>=0;i--){
    const e=s.events[i],age=t-e.time;if(age<0)continue;if(age>.48)break;
    const [x,y,z]=e.spatial.surface,f=scale/(cameraZ-z);
    const r=random(look.keys.seed+i);
    for(let j=0;j<10;j++){
      const a=r()*6.283,d=.13+age*(.21+r()*.94);
      const px=w*.5+f*(x-cameraX+d*Math.cos(a)),py=h*.5+f*(y-cameraY+d*Math.sin(a)+.5*age*age);
      ctx.fillStyle=j%2?'#fff9d8':look.keys.colors[1];
      ctx.globalAlpha=(1-age/.48)*.9;star(ctx,px,py,f*(.012+r()*.029));
    }
  }
  ctx.restore();
}
