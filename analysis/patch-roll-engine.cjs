const fs=require('fs');let f='scene-engine.js',s=fs.readFileSync(f,'utf8');s=s.replace('  function plan(times,opts={}){','  function planBallistic(times,opts={}){');s=s.replace('  function stateAt(scene,t){let a=', '  function ballisticStateAt(scene,t){let a=');const marker='  // Spectral flux:';let p=s.indexOf(marker);if(p<0)throw Error('marker missing');let code=`  // Ideal rolling on a level supported track. Keys are flush with the track;
  // entering each key is a contact event, not an elastic impact.
  function plan(times,opts={}){
    const speed=opts.speed??2.5,radius=opts.radius??.12;
    if(!Number.isFinite(speed)||speed<=0||!Number.isFinite(radius)||radius<=0)throw Error('Thông số vật lý không hợp lệ.');
    if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||t<=0||(i>0&&t-times[i-1]<.08)))throw Error('Mốc va chạm phải tăng dần và cách nhau ít nhất 0,08 giây.');
    const events=times.map((time,i)=>{const gap=i+1<times.length?times[i+1]-time:.3;return {index:i,time,x:speed*time,y:0,width:Math.min(.45,speed*gap*.75),kind:'rolling-contact'};});
    return {mode:'rolling',speed,radius,events,conflicts:[]};
  }
  function stateAt(scene,t){if(scene.mode!=='rolling')return ballisticStateAt(scene,t);const time=Math.max(0,t);return {x:scene.speed*time,y:0,vx:scene.speed,vy:0,angularVelocity:scene.speed/scene.radius};}
`;
s=s.slice(0,p)+code+s.slice(p);s=s.replace('const api={plan,stateAt,detect}', 'const api={plan,planBallistic,stateAt,detect}');fs.writeFileSync(f,s);
