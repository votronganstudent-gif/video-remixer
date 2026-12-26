const fs=require('fs');let f='scene-engine.js',s=fs.readFileSync(f,'utf8');let i=s.indexOf('  // Plan a chain');s=s.slice(0,i)+fs.readFileSync('analysis/sweep.tmp','utf8')+'\n'+s.slice(i);let a=s.indexOf('    // Check face contacts over every flight'),b=s.indexOf("    return {mode:'bouncing'",a);if(a<0||b<0)throw Error('markers');let replacement=`    const scene={gravity,radius,initial,events};const conflicts=[];
    const endTime=opts.endTime??times.at(-1);if(!Number.isFinite(endTime)||endTime<times.at(-1))throw Error('Thời điểm kết thúc không hợp lệ.');
    for(let i=0;i<=events.length;i++){
      const a=i?events[i-1]:{time:0,x:0,y:0,vy:initial.vy,postVx:initial.vx};
      const end=i<events.length?events[i].time:endTime,duration=end-a.time;if(duration<=0)continue;
      for(const p of events){const dt=sweepSegment(scene,a,duration,p);if(dt!==null)conflicts.push({segment:i,obstacle:p.index,time:a.time+dt});}
    }
`;
s=s.slice(0,a)+replacement+s.slice(b);s=s.replace('const api={plan,planBouncing,planBallistic,stateAt,detect}', 'const api={plan,planBouncing,planBallistic,stateAt,detect,sweepSegment}');fs.writeFileSync(f,s);
