// Screen-space reference measurements. These do not reconstruct depth or forces.
(function(root){
  const median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2;};
  function frame(image){
    const {data,width:w,height:h}=image;if(!data||w<4||h<4||data.length!==w*h*4)throw Error('Khung hình không hợp lệ.');
    const bins=new Map(),mask=new Uint8Array(w*h),seen=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=4*i,r=data[j],g=data[j+1],b=data[j+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(x>w*.06&&x<w*.94&&y>h*.08&&y<h*.9&&hi>115&&hi-lo>65)mask[i]=1;if(hi<220&&hi-lo<85){const key=[r,g,b].map(v=>Math.min(7,v>>5)).join(',');const k=bins.get(key)||{n:0,r:0,g:0,b:0};k.n++;k.r+=r;k.g+=g;k.b+=b;bins.set(key,k);}}
    let background=null,top=0;for(const v of bins.values())if(v.n>top){top=v.n;background=[v.r/v.n,v.g/v.n,v.b/v.n].map(Math.round);}
    const candidates=[],queue=new Int32Array(w*h);
    for(let i=0;i<mask.length;i++)if(mask[i]&&!seen[i]){let head=0,tail=0;queue[tail++]=i;seen[i]=1;let minX=w,maxX=0,minY=h,maxY=0,sx=0,sy=0,sr=0,sg=0,sb=0;while(head<tail){const q=queue[head++],x=q%w,y=Math.floor(q/w),j=q*4;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);sx+=x;sy+=y;sr+=data[j];sg+=data[j+1];sb+=data[j+2];for(const v of [x>0?q-1:-1,x+1<w?q+1:-1,y>0?q-w:-1,y+1<h?q+w:-1])if(v>=0&&mask[v]&&!seen[v]){seen[v]=1;queue[tail++]=v;}}const bw=maxX-minX+1,bh=maxY-minY+1,aspect=bw/bh,fill=tail/(bw*bh);if(tail>=Math.max(12,Math.PI*(w*.018)**2)&&tail<w*h*.025&&aspect>.62&&aspect<1.6&&fill>.45&&bw>=3&&bh>=3)candidates.push({x:sx/tail/w,y:sy/tail/h,radius:Math.sqrt(tail/Math.PI)/w,color:[sr/tail,sg/tail,sb/tail].map(Math.round),score:fill*Math.min(aspect,1/aspect),pixels:tail});}
    candidates.sort((a,b)=>b.score-a.score);return {background,backgroundFraction:top/(w*h),candidates:candidates.slice(0,8)};
  }
  function profile(frames){
    if(!Array.isArray(frames)||!frames.length)throw Error('Không có khung để phân tích.');const valid=frames.filter(f=>f.background),bg=valid.length?[0,1,2].map(i=>Math.round(median(valid.map(f=>f.background[i])))):null;
    // Candidate consensus is deliberately conservative; bright keys and text can resemble a ball.
    const candidates=frames.flatMap((f,index)=>(f.candidates||[]).map(c=>({...c,frame:index}))),clusters=candidates.map(c=>{const byFrame=new Map();for(const x of candidates)if(Math.hypot(x.color[0]-c.color[0],x.color[1]-c.color[1],x.color[2]-c.color[2])<50&&Math.abs(x.radius-c.radius)<Math.max(.003,c.radius*.35)){const old=byFrame.get(x.frame);if(!old||x.score>old.score)byFrame.set(x.frame,x);}return {c,matches:[...byFrame.values()]};}).sort((a,b)=>b.matches.length-a.matches.length);const best=clusters[0],matches=best?.matches||[],support=matches.length/frames.length;const reliable=matches.length>=4&&support>=.6;return {frames:frames.length,background:bg,backgroundConfidence:valid.length/frames.length,ball:reliable?{x:median(matches.map(m=>m.x)),y:median(matches.map(m=>m.y)),color:[0,1,2].map(i=>Math.round(median(matches.map(m=>m.color[i])))),radius:median(matches.map(m=>m.radius)),support:Math.min(1,support),screenSpread:{x:median(matches.map(m=>Math.abs(m.x-median(matches.map(n=>n.x))))),y:median(matches.map(m=>Math.abs(m.y-median(matches.map(n=>n.y)))))},screenDisplacementPerSample:median(matches.slice(1).map((m,i)=>Math.hypot(m.x-matches[i].x,m.y-matches[i].y)/(m.frame-matches[i].frame)))}:null,warning:'Phép đo trong ảnh; điểm chạm là ước lượng, chiều sâu và vật liệu do bộ dựng chọn.'};
  }
  // Look for circular boundaries with a consistent contrast around the rim.
  function track({width:w,height:h,data},time){
    const rgb=(x,y)=>{const j=4*(Math.round(y)*w+Math.round(x));return [data[j],data[j+1],data[j+2]]};
    const rim=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
    let best=0,ball=null;
    for(let y=Math.floor(h*.28);y<h*.68;y+=2)for(let x=18;x<w-18;x+=2){
      const center=rgb(x,y);
      if(Math.max(...center)<100)continue;
      for(const r of [7,9,11,13]){
        let score=0,good=0;
        for(const [a,b] of rim){
          const u=rgb(x+a*r*.72,y+b*r*.72),v=rgb(x+a*r*1.22,y+b*r*1.22);
          const edge=Math.abs(u[0]-v[0])+Math.abs(u[1]-v[1])+Math.abs(u[2]-v[2]);
          score+=Math.min(200,edge);if(edge>95)good++;
        }
        score*=good;
        if(good>=11&&score>best){
          best=score;ball={time,x,y,r,color:center,good};
        }
      }
    }
    if(!ball)return null;
    // Measure nearby luminous objects outside the ball and estimate their extent.
    let peak=0;
    for(const [a,b] of rim){
      let light=0,width=0;
      for(let j=0;j<20;j++){
        const x=ball.x+a*(ball.r+3+j),y=ball.y+b*(ball.r+3+j);
        if(x<0||x>=w-1)break;
        const c=rgb(x,y);
        if(Math.max(...c)>185&&Math.max(...c)-Math.min(...c)>40){light++;width=j+1}
      }
      if(light>peak){peak=light;ball.extent=width;ball.side=Math.sign(a)}
    }
    return {...ball,peak};
  }
  function infer(samples,onsets=[]){
    const valid=samples.filter(Boolean);
    if(valid.length<12||valid.length<samples.length*.4)return null;
    const radius=median(valid.map(p=>p.r));
    const contacts=[],steps=[];
    for(let i=1;i<samples.length-1;i++){
      const a=samples[i-1],b=samples[i],c=samples[i+1];
      if(!a||!b||!c||c.time-a.time>.24)continue;
      const dx=b.x-a.x,dy=b.y-a.y,u=c.x-b.x,v=c.y-b.y;
      if(Math.max(Math.hypot(dx,dy),Math.hypot(u,v))>radius*4)continue;
      steps.push({dx,dy});
      const turn=dx*u+dy*v<0&&Math.hypot(dx-u,dy-v)>4;
      const flash=b.peak>=4&&b.peak-a.peak>=3;
      const onset=onsets.some(t=>Math.abs(t-b.time)<.09);
      if((turn&&flash||onset&&(flash||turn))&&b.time-(contacts.at(-1)?.time??-1)>.105)
        contacts.push({time:b.time,turn,flash,onset,side:Math.sign(u-dx)||b.side||1,extent:b.extent});
    }
    if(steps.length<6)return null;
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    const x=median(valid.map(p=>p.x)),spread=median(valid.map(p=>Math.abs(p.x-x)));
    const lateral=median(steps.map(p=>Math.abs(p.dx))),vertical=median(steps.map(p=>Math.abs(p.dy)));
    const ext=contacts.filter(p=>p.flash).map(p=>p.extent);
    const gaps=contacts.slice(1).map((p,i)=>p.time-contacts[i].time).filter(x=>x<1);
    return {coverage:valid.length/samples.length,contacts,steps:steps.length,
      turns:contacts.map(p=>p.side),side:Math.sign(steps.find(p=>Math.abs(p.dx)>2)?.dx)||1,
      drop:clamp(.12+.11*vertical/(lateral+1),.12,.32),
      half:ext.length?clamp(.12*(1+median(ext)/radius*.45),.14,.23):.18,
      railGap:gaps.length?clamp(2.2*median(gaps),.64,.95):.7,
      spread:clamp(spread/180,.025,.16),zoom:clamp(radius/180*576/.12,150,255),
      ball:{x:x/180,y:median(valid.map(p=>p.y))/320,radius:radius/180,color:[0,1,2].map(i=>median(valid.map(p=>p.color[i]))),support:valid.length/samples.length}};
  }

  const api={frame,profile,track,infer};if(typeof module!=='undefined')module.exports=api;else root.ReferenceProfile=api;
})(globalThis);
