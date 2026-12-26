(function(root){
  const Phase=typeof module!=='undefined'?require('./attack-phase'):root.AttackPhase;
  function suggest(notes,samples,sampleRate,options={}){
    if(!Array.isArray(notes)||!samples||!Number.isFinite(sampleRate)||sampleRate<=0||!Phase)throw Error('Dữ liệu đối chiếu giai điệu không hợp lệ.');
    const minimum=options.minPitch??60,out=[];
    for(let i=1;i<notes.length-1;i++){const n=notes[i],next=notes[i+1];if(!Number.isFinite(n.time)||!Number.isFinite(n.pitch)||!Number.isFinite(next.pitch))continue;const current=Phase.compare(samples,sampleRate,n.time,n.pitch);if(!current||current.complexChange>=.2||current.after/(current.before+.001)>=1.35)continue;const choices=[];
      for(let pitch=Math.max(minimum,n.pitch-5);pitch<=Math.min(95,n.pitch+5);pitch++){if(pitch===n.pitch)continue;const p=Phase.compare(samples,sampleRate,n.time,pitch);if(!p)continue;const ratio=p.after/(p.before+.001);if(p.after<.02||ratio<3||p.complexChange<.75)continue;choices.push({pitch,amplitude:p.after,ratio,complexChange:p.complexChange,rank:p.complexChange+.5*Math.log(ratio)-.2*Math.abs(pitch-next.pitch)});}
      choices.sort((a,b)=>b.rank-a.rank);if(choices.length)out.push({index:i,time:n.time,selectedPitch:n.pitch,selectedChange:current.complexChange,alternatives:choices.slice(0,4)});
    }
    return out;
  }
  const api={suggest};if(typeof module!=='undefined')module.exports=api;else root.MelodyEvidence=api;
})(globalThis);
