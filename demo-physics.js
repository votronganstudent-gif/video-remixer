// A simple world: x right, y down, SI units, static vertical paddles.
// Each collision reverses the horizontal velocity elastically; gravity acts vertically.
function simulate({gravity=9.81,speed=4,halfWidth=1,count=8}={}) {
  if (!(gravity>0&&speed>0&&halfWidth>0&&Number.isInteger(count)&&count>0)) throw new RangeError('Invalid simulation settings');
  const events=[]; let x=0,y=0,vx=speed,vy=0,t=0;
  for(let i=0;i<count;i++){
    const wall=vx>0?halfWidth:-halfWidth,dt=(wall-x)/vx;
    y+=vy*dt+gravity*dt*dt/2;vy+=gravity*dt;t+=dt;x=wall;
    events.push({index:i,time:t,x,y,preVx:vx,postVx:-vx,vy,note: [60,62,64,67,64,62,60,55][i%8]});
    vx=-vx;
  }
  return {gravity,speed,halfWidth,events};
}
function stateAt(sim,t){
  if(t<0)throw new RangeError('Negative time');
  const last=sim.events.filter(e=>e.time<=t).at(-1);let x=0,y=0,vx=sim.speed,vy=0,base=0;
  if(last){({x,y,vy}=last);vx=last.postVx;base=last.time;}
  const dt=t-base;return {x:x+vx*dt,y:y+vy*dt+sim.gravity*dt*dt/2,vx,vy:vy+sim.gravity*dt};
}
if(typeof module!=='undefined')module.exports={simulate,stateAt};else globalThis.DemoPhysics={simulate,stateAt};
