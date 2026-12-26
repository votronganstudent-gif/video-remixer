(function (root) {
  function peaks(values, step, minGap, sensitivity = 1.4) {
    const candidates = [];
    for (let i = 2; i < values.length - 2; i++) {
      const neighborhood = values.slice(Math.max(0,i-12), Math.min(values.length,i+13));
      const mean = neighborhood.reduce((a,b)=>a+b,0) / neighborhood.length;
      if (values[i] > mean * sensitivity && values[i] > 0.00001 && values[i] >= values[i-1] && values[i] > values[i+1]) candidates.push({time:i*step, strength:values[i]});
    }
    candidates.sort((a,b)=>b.strength-a.strength);
    const selected=[];
    for (const c of candidates) if (selected.every(x=>Math.abs(x.time-c.time)>=minGap)) selected.push(c);
    return selected.sort((a,b)=>a.time-b.time);
  }
  function makeMap(events, beats, videoDuration, audioDuration) {
    const usable = events.filter(e=>e.time>0.1 && e.time<videoDuration-0.1);
    const available = beats.filter(b=>b.time>0.1 && b.time<audioDuration-0.1);
    const anchors=[{source:0,target:0}];
    let last=0;
    for (const e of usable) {
      // Choose a nearby beat while preserving temporal order and avoiding extreme speed changes.
      const options=available.filter(b=>b.time>last+0.15 && b.time/videoDuration<2 && b.time<Math.min(audioDuration,videoDuration*1.5));
      options.sort((a,b)=>Math.abs(a.time-e.time)-Math.abs(b.time-e.time));
      const b=options.find(b=>{const rate=(e.time-anchors[anchors.length-1].source)/(b.time-last);return rate>=0.5 && rate<=2;});
      if(b){anchors.push({source:e.time,target:b.time});last=b.time;}
    }
    const remaining=videoDuration-anchors[anchors.length-1].source;
    const end=Math.min(audioDuration,last+remaining);
    if(end>last+0.01) anchors.push({source:anchors[anchors.length-1].source+(end-last),target:end});
    return anchors;
  }
  function sourceAt(anchors,t) {
    for(let i=1;i<anchors.length;i++) if(t<=anchors[i].target){const a=anchors[i-1],b=anchors[i]; return a.source+(b.source-a.source)*(t-a.target)/(b.target-a.target);}
    return anchors[anchors.length-1].source;
  }
  const api={peaks,makeMap,sourceAt};
  if(typeof module!=='undefined') module.exports=api; else root.RemixCore=api;
})(globalThis);
