(function(root){
// A heuristic top-line selection from a polyphonic transcription, not source separation.
function selectMelody(notes,options={}){
  const gap=options.groupWindow??.065,minDuration=options.minDuration??.08,minAmp=options.minAmplitude??.2;
  const sorted=notes.filter(n=>Number.isFinite(n.startTimeSeconds)&&n.startTimeSeconds>=0&&Number.isFinite(n.pitchMidi)&&Number.isFinite(n.durationSeconds)&&n.durationSeconds>=minDuration&&Number.isFinite(n.amplitude)&&n.amplitude>=minAmp).sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds||b.pitchMidi-a.pitchMidi);
  const groups=[];for(const n of sorted){const last=groups.at(-1);if(last&&n.startTimeSeconds-last[0].startTimeSeconds<gap)last.push(n);else groups.push([n]);}
  if(!groups.length)return [];
  // Prefer a continuous upper line while retaining strong notes, but do not claim certainty.
  const cost=[],back=[];for(let i=0;i<groups.length;i++){cost[i]=[];back[i]=[];for(let j=0;j<groups[i].length;j++){let n=groups[i][j],quality=n.amplitude*2+(n.pitchMidi-60)*.035,prev=-Infinity,prevIndex=-1;if(i===0)prev=0;else for(let k=0;k<groups[i-1].length;k++){let jump=Math.abs(n.pitchMidi-groups[i-1][k].pitchMidi),candidate=cost[i-1][k]-.06*jump;if(candidate>prev){prev=candidate;prevIndex=k;}}cost[i][j]=quality+prev;back[i][j]=prevIndex;}}
  let best=0,last=cost.length-1;for(let i=1;i<cost[last].length;i++)if(cost[last][i]>cost[last][best])best=i;
  const result=[];for(let i=last;i>=0;i--){result.push(groups[i][best]);best=back[i][best];}const chosen=result.reverse(),spaced=[];for(const n of chosen){const previous=spaced.at(-1);if(previous&&n.startTimeSeconds-previous.startTimeSeconds<.08){if(n.amplitude>previous.amplitude)spaced[spaced.length-1]=n;}else spaced.push(n);}return spaced;
}
﻿// Track a single sustained note through the polyphonic transcription. An
// accompaniment onset is discarded when the selected lead note continues.
// This remains a heuristic: transcribed notes do not identify instruments.
function selectMelodyTrack(notes,attacks,options={}){
  const onsetTolerance=options.onsetTolerance??.10,minDuration=options.minDuration??.06,minAmp=options.minAmplitude??.2,minPitch=options.minPitch??55;
  const candidates=notes.map((n,id)=>({...n,id})).filter(n=>Number.isFinite(n.startTimeSeconds)&&Number.isFinite(n.durationSeconds)&&Number.isFinite(n.pitchMidi)&&Number.isFinite(n.amplitude)&&n.startTimeSeconds>=0&&n.durationSeconds>=minDuration&&n.amplitude>=minAmp&&n.pitchMidi>=minPitch&&n.pitchMidi<=95);
  const steps=[];for(const t of attacks){if(!Number.isFinite(t)||t<0)continue;const active=candidates.filter(n=>n.startTimeSeconds<=t+onsetTolerance&&n.startTimeSeconds+n.durationSeconds>t+.01);if(active.length)steps.push({time:t,active});}
  if(!steps.length)return [];
  const costs=[],backs=[];
  for(let i=0;i<steps.length;i++){costs[i]=[];backs[i]=[];const group=steps[i].active;for(let j=0;j<group.length;j++){
    const n=group[j],onset=Math.abs(n.startTimeSeconds-steps[i].time)<=onsetTolerance,emission=2*n.amplitude+.035*(n.pitchMidi-60)+(onset?.30:0);let best=-Infinity,bestIndex=-1;
    if(i===0){best=0;}else for(let k=0;k<steps[i-1].active.length;k++){const prev=steps[i-1].active[k],same=n.id===prev.id;if(!same&&!onset)continue;let transition=same?.12:-.04*Math.abs(n.pitchMidi-prev.pitchMidi);if(!same&&n.pitchMidi===prev.pitchMidi)transition+=.12;const score=costs[i-1][k]+transition;if(score>best){best=score;bestIndex=k;}}
    // An otherwise unreachable state starts a new phrase, with a penalty.
    if(!Number.isFinite(best)){best=i?Math.max(...costs[i-1])-.8:0;if(i)bestIndex=costs[i-1].indexOf(Math.max(...costs[i-1]));}
    costs[i][j]=best+emission;backs[i][j]=bestIndex;
  }}
  let idx=costs.at(-1).indexOf(Math.max(...costs.at(-1))),path=[];for(let i=steps.length-1;i>=0;i--){path.push({time:steps[i].time,note:steps[i].active[idx]});idx=backs[i][idx];}path.reverse();
  const output=[];let previousId=null;for(const p of path){if(p.note.id!==previousId&&Math.abs(p.note.startTimeSeconds-p.time)<=onsetTolerance){const last=output.at(-1),isRepeated=last&&last.pitch===p.note.pitchMidi;if((!last||p.time-last.time>=.08)&&(!isRepeated||Math.abs(p.note.startTimeSeconds-p.time)<=.055))output.push({time:p.time,pitch:p.note.pitchMidi,amplitude:p.note.amplitude,duration:p.note.durationSeconds});}previousId=p.note.id;}
  return output;
}

﻿// Recover possible repeated lead notes missed by the transcription model.
// An onset is added only when the next selected pitch has a strong new
// frequency-specific attack; this is still evidence, not instrument separation.
function recoverRepeatedOnsets(selected,attacks,samples,sampleRate,options={}){
  if(!samples||!Number.isFinite(sampleRate)||sampleRate<=0)return selected;
  const window=Math.max(32,Math.round(sampleRate*.08)),maxGap=options.maxGap??.8,threshold=options.ratio??2.5;
  function amplitude(time,pitch){let start=Math.round(time*sampleRate);if(start<0||start+window>samples.length)return 0;let frequency=440*Math.pow(2,(pitch-69)/12),omega=2*Math.PI*frequency/sampleRate,coeff=2*Math.cos(omega),q1=0,q2=0;for(let i=0;i<window;i++){let w=.5-.5*Math.cos(2*Math.PI*i/(window-1)),q=(samples[start+i]||0)*w+coeff*q1-q2;q2=q1;q1=q;}return Math.sqrt(Math.max(0,q1*q1+q2*q2-coeff*q1*q2))/(window/2);}
  // A weak, decaying same-pitch fragment immediately after a note is often
  // a transcription split, not a new melody attack. Keep ambiguous cases.
  const filtered=[];for(const item of selected){const prev=filtered.at(-1);if(prev&&prev.pitch===item.pitch&&item.time-prev.time<.35&&item.time>=.1&&item.time+.15<samples.length/sampleRate){const before=amplitude(item.time-.1,item.pitch),after=Math.max(...[.015,.04,.07].map(d=>amplitude(item.time+d,item.pitch)));if(before>.01&&after/(before+.001)<.5)continue;}filtered.push(item);}selected=filtered;
  const recovered=[];for(const t of attacks){if(!Number.isFinite(t)||selected.some(n=>Math.abs(n.time-t)<.08))continue;const previous=[...selected].reverse().find(n=>n.time<t),next=selected.find(n=>n.time>t);if(!previous||!next||t-previous.time<.08)continue;const pitches=[];if(previous.duration&&t<=previous.time+previous.duration+.05)pitches.push(previous.pitch);if(next.time-t<=maxGap&&!pitches.includes(next.pitch))pitches.push(next.pitch);for(const note of options.notes??[]){if(Math.abs(note.startTimeSeconds-t)<=.06&&note.durationSeconds>=.06&&note.amplitude>=.2&&note.pitchMidi>=(options.minPitch??0)&&note.pitchMidi>=Math.min(previous.pitch,next.pitch)-2&&note.pitchMidi<=Math.max(previous.pitch,next.pitch)+2&&!pitches.includes(note.pitchMidi))pitches.push(note.pitchMidi);}let best=null;for(const pitch of pitches){const before=amplitude(t-.1,pitch),after=amplitude(t+.015,pitch),ratio=after/(before+.001);if(after>.015&&ratio>=threshold&&(!best||ratio>best.ratio))best={pitch,amplitude:after,ratio};}if(best)recovered.push({time:t,pitch:best.pitch,amplitude:best.amplitude,duration:.12,inferred:true});}
  const result=[...selected,...recovered].sort((a,b)=>a.time-b.time);
  for(let i=1;i<result.length-1;i++){const item=result[i],previous=result[i-1],next=result[i+1],lower=item.pitch-12;if(item.pitch-previous.pitch<9||item.pitch-next.pitch<9||lower<(options.minPitch??0)||Math.abs(lower-previous.pitch)>4||Math.abs(lower-next.pitch)>4)continue;const before=amplitude(item.time-.1,lower),after=amplitude(item.time+.015,lower);if(after>.02&&after/(before+.001)>=threshold)result[i]={...item,pitch:lower,amplitude:after,inferred:true,source:'octave_correction'};}
  return result;
}

if(typeof module!=='undefined')module.exports={selectMelody,selectMelodyTrack,recoverRepeatedOnsets};else root.MelodySelect={selectMelody,selectMelodyTrack,recoverRepeatedOnsets};
})(globalThis);


