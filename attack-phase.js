(function(root){
  // Phase is measured against absolute sample time so sustained sinusoids do
  // not appear to restart just because analysis windows start at different times.
  function compare(samples,sampleRate,time,pitch){
    if(!samples||![sampleRate,time,pitch].every(Number.isFinite)||sampleRate<=0||time<0||pitch<0||pitch>127)throw Error('Dữ liệu phân tích nốt không hợp lệ.');
    const length=Math.round(sampleRate*.08),omega=2*Math.PI*440*2**((pitch-69)/12)/sampleRate;
    function coefficient(startTime){const start=Math.round(startTime*sampleRate);if(start<0||start+length>samples.length)return null;let re=0,im=0;for(let i=0;i<length;i++){const weight=.5-.5*Math.cos(2*Math.PI*i/(length-1)),a=omega*(start+i),v=samples[start+i]*weight;re+=v*Math.cos(a);im-=v*Math.sin(a);}return {re:re/(length/2),im:im/(length/2)};}
    const before=coefficient(time-.105),after=coefficient(time+.015);if(!before||!after)return null;const b=Math.hypot(before.re,before.im),a=Math.hypot(after.re,after.im),difference=Math.hypot(after.re-before.re,after.im-before.im);return {before:b,after:a,complexChange:difference/(a+b+.001),phaseChange:Math.atan2(after.im*before.re-after.re*before.im,after.re*before.re+after.im*before.im)};
  }
  const api={compare};if(typeof module!=='undefined')module.exports=api;else root.AttackPhase=api;
})(globalThis);
