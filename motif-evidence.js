(function(root){
  const Phase=typeof module!=='undefined'?require('./attack-phase'):root.AttackPhase;
  // Suggest only; repeated harmonics or accompaniment can match a motif too.
  function suggest(notes,samples,sampleRate,options={}){
    if(!Array.isArray(notes)||!samples||!Number.isFinite(sampleRate)||sampleRate<=0||!Phase)throw Error('Dữ liệu so sánh câu nhạc không hợp lệ.');
    const length=6,minimum=options.minPitch??0,cache=new Map(),found=new Map();if(!Number.isFinite(minimum)||minimum<0||minimum>127)throw Error('Giới hạn cao độ không hợp lệ.');function phase(index,pitch){const key=index+':'+pitch;if(!cache.has(key))cache.set(key,Phase.compare(samples,sampleRate,notes[index].time,pitch));return cache.get(key);}
    for(let i=0;i+length<=notes.length;i++)for(let j=0;j+length<=notes.length;j++){
      if(Math.abs(i-j)<length)continue;let same=0,ok=true;for(let k=0;k<length;k++){if(Math.abs((notes[i+k].time-notes[i].time)-(notes[j+k].time-notes[j].time))>.025){ok=false;break;}if(notes[i+k].pitch===notes[j+k].pitch)same++;}if(!ok||same<4||same===length)continue;
      for(let k=0;k<length;k++){const index=i+k,pitch=notes[j+k].pitch;if(pitch===notes[index].pitch||pitch<minimum||pitch>127)continue;const a=phase(index,pitch),ref=phase(j+k,pitch);if(!a||!ref||a.after<.02||a.after/(a.before+.001)<2||ref.after<.01)continue;const key=index+':'+pitch,selected=phase(index,notes[index].pitch),octave=Math.abs(pitch-notes[index].pitch)%12===0,harmonicAmbiguity=octave&&!!selected&&selected.after>.02&&selected.after/(selected.before+.001)>2;if(!found.has(key))found.set(key,{index,time:notes[index].time,selectedPitch:notes[index].pitch,candidatePitch:pitch,candidateAmplitude:a.after,references:[],frequencyRatio:a.after/(a.before+.001),complexChange:a.complexChange,harmonicAmbiguity});const v=found.get(key);if(!v.references.some(x=>x.index===j+k))v.references.push({index:j+k,time:notes[j+k].time});}
    }
    return [...found.values()].filter(x=>x.references.length>=2).sort((a,b)=>a.index-b.index||b.references.length-a.references.length);
  }
  function applyConservative(notes,suggestions){
    if(!Array.isArray(notes)||!Array.isArray(suggestions))throw Error('Dữ liệu hiệu chỉnh không hợp lệ.');const result=notes.map(n=>({...n})),corrections=[];
    for(const candidate of suggestions){const current=result[candidate.index],competitors=suggestions.filter(x=>x.index===candidate.index&&x.candidatePitch!==candidate.candidatePitch&&x.references.length>=3&&x.frequencyRatio>=3&&!x.harmonicAmbiguity);if(!current||current.pitch!==candidate.selectedPitch||candidate.references.length<3||candidate.frequencyRatio<3||candidate.harmonicAmbiguity||competitors.length)continue;result[candidate.index]={...current,pitch:candidate.candidatePitch,amplitude:candidate.candidateAmplitude,inferred:true,source:'motif_inferred'};corrections.push({index:candidate.index,time:candidate.time,from:candidate.selectedPitch,to:candidate.candidatePitch,references:candidate.references,frequencyRatio:candidate.frequencyRatio});}
    return {notes:result,corrections};
  }
  const api={suggest,applyConservative};if(typeof module!=='undefined')module.exports=api;else root.MotifEvidence=api;
})(globalThis);
