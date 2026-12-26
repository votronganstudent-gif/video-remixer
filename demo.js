const c=document.getElementById('scene'),ctx=c.getContext('2d'),status=document.getElementById('status'),events=document.getElementById('events');
const sim=DemoPhysics.simulate(),end=sim.events.at(-1).time+.4,scale=140,cx=c.width/2,cy=c.height*.42;let running=false;
events.textContent=sim.events.map(e=>`${(e.index+1)}. ${e.time.toFixed(3)} giây · MIDI ${e.note}`).join('\n');events.style.whiteSpace='pre-line';
function draw(t){let s=DemoPhysics.stateAt(sim,Math.min(t,sim.events.at(-1).time));let cameraY=s.y;
  ctx.fillStyle='#171724';ctx.fillRect(0,0,c.width,c.height);let grad=ctx.createRadialGradient(cx,cy,20,cx,cy,600);grad.addColorStop(0,'#493b50');grad.addColorStop(1,'#141522');ctx.fillStyle=grad;ctx.fillRect(0,0,c.width,c.height);
  for(const e of sim.events){let x=cx+e.x*scale+Math.sign(e.x)*19,y=cy+(e.y-cameraY)*scale,active=t>=e.time&&t<e.time+.18;if(y< -80||y>c.height+80)continue;ctx.save();if(active){ctx.shadowBlur=38;ctx.shadowColor='#69e8ff';}ctx.fillStyle=active?'#a4f7ff':'#6a7588';ctx.fillRect(x-(e.x>0?0:12),y-55,12,110);ctx.restore();}
  ctx.beginPath();ctx.arc(cx+s.x*scale,cy,19,0,Math.PI*2);ctx.fillStyle='#ffbd56';ctx.shadowBlur=15;ctx.shadowColor='#ffd04c';ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#fff';ctx.font='22px Segoe UI';ctx.fillText(`${t.toFixed(2)} s`,24,38);
}
draw(0);
document.getElementById('start').onclick=async()=>{if(running)return;running=true;let ac;
  try{ac=new AudioContext();await ac.resume();const start=ac.currentTime+.15;
    for(const e of sim.events){const osc=ac.createOscillator(),gain=ac.createGain(),when=start+e.time;osc.type='sine';osc.frequency.value=440*Math.pow(2,(e.note-69)/12);gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(.22,when+.005);gain.gain.exponentialRampToValueAtTime(.0001,when+.35);osc.connect(gain).connect(ac.destination);osc.start(when);osc.stop(when+.36);}
    status.textContent='Đang phát cảnh thử…';await new Promise(resolve=>{function tick(){const t=ac.currentTime-start;if(t>=end){draw(end);return resolve();}draw(Math.max(0,t));requestAnimationFrame(tick);}tick();});status.textContent='Đã phát xong.';
  }catch(e){status.textContent='Không thể phát: '+e.message;}finally{if(ac)await ac.close();running=false;}
};

