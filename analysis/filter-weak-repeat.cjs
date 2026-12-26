const fs=require('fs'),f='melody-select.js';let s=fs.readFileSync(f,'utf8');const marker='  const recovered=[];for(const t of attacks)';const prefix=`  // A weak, decaying same-pitch fragment immediately after a note is often
  // a transcription split, not a new melody attack. Keep ambiguous cases.
  const filtered=[];for(const item of selected){const prev=filtered.at(-1);if(prev&&prev.pitch===item.pitch&&item.time-prev.time<.35&&item.time>=.1&&item.time+.15<samples.length/sampleRate){const before=amplitude(item.time-.1,item.pitch),after=Math.max(...[.015,.04,.07].map(d=>amplitude(item.time+d,item.pitch)));if(before>.01&&after/(before+.001)<.5)continue;}filtered.push(item);}selected=filtered;
`;
if(!s.includes(marker))throw Error('marker');s=s.replace(marker,prefix+marker);fs.writeFileSync(f,s);
