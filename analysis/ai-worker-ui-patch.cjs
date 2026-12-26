const fs=require('fs');let f='scene-app.js',s=fs.readFileSync(f,'utf8'),a=s.indexOf('let basicPitchModel=null;'),b=s.indexOf('const oldFileChange=',a);if(a<0||b<0)throw Error('AI markers');let code=`let pitchWorker=null,cancelPitch=null;
$('cancel-ai').onclick=()=>{if(cancelPitch)cancelPitch();};
$('analyze-ai').onclick=async()=>{
  if(!audio||busy)return;busy=true;disable();$('analyze-ai').disabled=true;$('analyze').disabled=true;$('example').disabled=true;$('file').disabled=true;$('mark-start').disabled=true;$('build').disabled=true;$('cancel-ai').disabled=false;
  try{
    setStatus('Đang chuẩn bị âm thanh đơn kênh 22.050 Hz…');
    const offline=new OfflineAudioContext(1,Math.ceil(audio.duration*22050),22050),source=offline.createBufferSource();source.buffer=audio;source.connect(offline.destination);source.start();const mono=await offline.startRendering();
    if(!busy)throw Error('Đã hủy phân tích.');
    const samples=mono.getChannelData(0).slice(),attacks=SceneEngine.detect(samples,22050);
    pitchWorker=new Worker('/basic-pitch.worker.js');
    const notes=await new Promise((resolve,reject)=>{cancelPitch=()=>reject(Error('Đã hủy phân tích.'));pitchWorker.onmessage=e=>{const m=e.data;if(m.type==='progress')setStatus('AI đang phân tích nốt: '+Math.round(m.progress*100)+'%…');else if(m.type==='error')reject(Error(m.message));else if(m.type==='result')resolve(m.notes);};pitchWorker.onerror=e=>reject(Error(e.message||'Lỗi luồng phân tích.'));pitchWorker.postMessage({samples:samples.buffer},[samples.buffer]);});
    const line=MelodySelect.selectMelody(notes),selected=[];for(const t of attacks){const near=line.filter(n=>Math.abs(n.startTimeSeconds-t)<=.1);if(near.length)selected.push(t);}
    if(!selected.length)throw Error('Không tìm thấy nốt đủ rõ. Hãy dùng bộ dò khác hoặc đánh dấu thủ công.');
    if(selected.length>300)throw Error('Tìm thấy hơn 300 mốc; bản dựng hiện hỗ trợ tối đa 300 mốc.');
    $('times').value=fmt(selected);$('build').disabled=false;
    setStatus('AI tìm thấy '+notes.length+' nốt đa âm và đề xuất '+selected.length+' mốc trùng điểm khởi âm. Đường giai điệu là ước lượng và có thể nhầm nhạc đệm.');
  }catch(err){setStatus('Không phân tích được bằng AI: '+err.message);}finally{if(pitchWorker)pitchWorker.terminate();pitchWorker=null;cancelPitch=null;busy=false;$('cancel-ai').disabled=true;$('analyze-ai').disabled=!audio;$('analyze').disabled=!$('file').files.length;$('example').disabled=false;$('file').disabled=false;$('mark-start').disabled=!audio;$('build').disabled=!audio;}
};
`;
s=s.slice(0,a)+code+s.slice(b);fs.writeFileSync(f,s);
