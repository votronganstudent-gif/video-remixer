// Reproducible audit of the saved song's existing event selection.
const fs=require('node:fs');
const E=require('../scene-engine');
const selected=JSON.parse(fs.readFileSync('analysis/ai-song-output.json','utf8'));
const notes=selected.times.split(/[\s,;]+/).filter(Boolean).map(Number);
const sourceDuration=54.508854166666666,first=notes[0];
const scene=E.planNaturalAuto(notes.map(t=>t-first+.6),{endTime:.6+sourceDuration-first});
const rows=scene.events.map((e,i)=>({index:i+1,sourceTime:notes[i],speedBefore:Math.hypot(e.preVx,e.preVy),speedAfter:Math.hypot(e.postVx,e.vy),restitution:e.restitution}));
const csv=['note,source_seconds,speed_before_m_per_s,speed_after_m_per_s,restitution',...rows.map(r=>[r.index,r.sourceTime.toFixed(3),r.speedBefore.toFixed(4),r.speedAfter.toFixed(4),r.restitution.toFixed(4)].join(','))].join('\n');
fs.writeFileSync('analysis/physical-audit.csv',csv+'\n');
const largest=rows.reduce((a,b)=>a.speedBefore>b.speedBefore?a:b);
console.log(JSON.stringify({events:rows.length,conflicts:scene.conflicts.length,initialSpeed:scene.speed,largest},null,2));
