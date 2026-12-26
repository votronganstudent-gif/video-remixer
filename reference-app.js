(function(){
  const $=id=>document.getElementById(id),files=$('reference-files'),button=$('reference-analyze'),status=$('reference-status'),results=$('reference-results'),download=$('reference-download');
  let reportUrl=null;
  files.onchange=()=>{button.disabled=!files.files.length;status.textContent=files.files.length>3?'Chọn tối đa ba video.':'Sẵn sàng phân tích.';};
  function once(target,success,errors=['error']){return new Promise((resolve,reject)=>{let timeout;const cleanup=()=>{clearTimeout(timeout);target.removeEventListener(success,ok);for(const e of errors)target.removeEventListener(e,fail);},ok=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(Error('Không đọc được video.'));};target.addEventListener(success,ok,{once:true});for(const e of errors)target.addEventListener(e,fail,{once:true});timeout=setTimeout(()=>{cleanup();reject(Error('Hết thời gian đọc video.'));},30000);});}
  async function analyze(file,index,total,range){
    const url=URL.createObjectURL(file),video=document.createElement('video');video.preload='auto';video.muted=true;video.playsInline=true;const pending=once(video,'loadedmetadata');video.src=url;
    try{await pending;if(!Number.isFinite(video.duration)||video.duration<=0)throw Error('Không đọc được thời lượng video.');
      const row=document.createElement('section'),title=document.createElement('h2'),meta=document.createElement('p'),grid=document.createElement('div');title.textContent=file.name;meta.textContent=`${video.videoWidth} × ${video.videoHeight} · ${video.duration.toFixed(2)} giây`;grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px';row.append(title,meta,grid);results.append(row);
      const canvas=document.createElement('canvas');canvas.width=180;canvas.height=Math.max(1,Math.round(180*video.videoHeight/video.videoWidth));const ctx=canvas.getContext('2d'),frames=[];
      if(range&&range.end>video.duration)throw Error('Đoạn được chọn vượt quá thời lượng video.');
      const requests=range?Array.from({length:Math.floor((range.end-range.start)/range.step+1e-8)+1},(_,i)=>Math.min(video.duration-.001,range.start+i*range.step)):[.1,.3,.5,.7,.9].map(f=>Math.min(video.duration-.001,video.duration*f));
      for(let i=0;i<requests.length;i++){const requested=requests[i];status.textContent=`Video ${index}/${total}: đang trích khung ${i+1}/${requests.length}…`;const seek=once(video,'seeked');video.currentTime=requested;await seek;ctx.drawImage(video,0,0,canvas.width,canvas.height);const image=document.createElement('img'),figure=document.createElement('figure'),caption=document.createElement('figcaption');image.src=canvas.toDataURL('image/jpeg',.85);image.alt=`Khung khoảng ${requested.toFixed(2)} giây`;image.style.cssText='display:block;width:100%;height:auto';caption.textContent=`Khoảng ${requested.toFixed(2)} s`;figure.style.margin='0';figure.append(image,caption);grid.append(figure);frames.push({requestedSeconds:requested,seekedSeconds:video.currentTime});}
      const measured=[];for(let i=0;i<30;i++){const requested=Math.min(video.duration-.001,video.duration*(i+.5)/30);status.textContent=`Video ${index}/${total}: đang đo bố cục ${i+1}/30…`;const seek=once(video,'seeked');video.currentTime=requested;await seek;ctx.drawImage(video,0,0,canvas.width,canvas.height);measured.push(ReferenceProfile.frame(ctx.getImageData(0,0,canvas.width,canvas.height)));}const profile=ReferenceProfile.profile(measured);profile.source=file.name;profile.aspectRatio=video.videoWidth/video.videoHeight;const info=document.createElement('p');info.textContent=`Đo 30 khung: màu nền ước lượng ${profile.background?.join(', ')||'không rõ'}; ${profile.ball?'ứng viên bóng xuất hiện trong '+Math.round(profile.ball.support*100)+'% khung':'chưa xác định được bóng đủ tin cậy'}.`;row.append(info);const apply=document.createElement('button');apply.type='button';apply.textContent='Dùng đặc điểm hình ảnh từ video này';apply.onclick=()=>{localStorage.setItem('video-remixer-reference-profile',JSON.stringify(profile));status.textContent='Đã chọn đặc điểm hình ảnh từ '+file.name+'. Trở lại dựng cảnh để áp dụng.';};row.append(apply);const report={name:file.name,durationSeconds:video.duration,width:video.videoWidth,height:video.videoHeight,frames,profile,detectedAudioOnsets:null,audioStatus:''};
      if(file.size>300*1024*1024){report.audioStatus='Bỏ qua âm thanh: tệp lớn hơn 300 MiB.';}else if(video.duration>180){report.audioStatus='Bỏ qua âm thanh: video dài hơn 3 phút.';}else{let ac;try{status.textContent=`Video ${index}/${total}: đang dò điểm âm…`;ac=new AudioContext();const audio=await ac.decodeAudioData(await file.arrayBuffer()),mono=new Float32Array(audio.length);for(let ch=0;ch<audio.numberOfChannels;ch++){const data=audio.getChannelData(ch);for(let i=0;i<data.length;i++)mono[i]+=data[i]/audio.numberOfChannels;}report.detectedAudioOnsets=SceneEngine.detect(mono,audio.sampleRate);report.audioStatus=`${report.detectedAudioOnsets.length} điểm âm nổi bật; chưa xác định giai điệu.`;}catch(e){report.audioStatus='Không giải mã được âm thanh từ video: '+e.message;}finally{if(ac)await ac.close();}}
      if(Math.abs(profile.aspectRatio-9/16)<.04&&video.duration>1){
        const samples=[];
        canvas.height=320;
        const intro=document.getElementById('reference-intro').checked;
        const count=intro?Math.min(240,Math.floor(video.duration*30)):32;
        const windows=intro?[0]:[.06,.43,.79];
        for(const fraction of windows){
          const length=Math.min(2.4,video.duration*.2);
          for(let j=0;j<count;j++){
            const t=intro?(j+.5)/30:video.duration*fraction+j*length/count;
            status.textContent='Đang theo dõi bóng '+index+'/'+total+' · '+(samples.length+1)+'/'+(count*windows.length);
            const pending=once(video,'seeked');video.currentTime=t;await pending;
            ctx.drawImage(video,0,0,180,320);
            samples.push(ReferenceProfile.track(ctx.getImageData(0,0,180,320),t));
          }
        }
        const rules=ReferenceProfile.infer(samples,report.detectedAudioOnsets||[]);
        report.track=samples;report.trackingMode=intro?'intro-30hz':'three-windows';
        if(rules){
          profile.rules=rules;profile.ball=rules.ball;
          info.textContent='Theo dõi được '+Math.round(rules.coverage*100)+'% trong '+samples.length+' khung. Có '+rules.contacts.length+' điểm chạm ước lượng. Dùng hướng chuyển động, độ rộng phím và khoảng nghỉ để dựng 3D.';
        }else info.textContent+=' Chưa đủ dữ liệu để suy ra chuyển động.';
      }
      const audioText=document.createElement('p');audioText.textContent=report.audioStatus;row.append(audioText);return report;
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
  }
  button.onclick=async()=>{if(!files.files.length||files.files.length>3){status.textContent='Chọn từ một đến ba video.';return;}const raw=['reference-start','reference-end','reference-step'].map(id=>$(id).value);let range=null;if(raw.some(x=>x!=='')){const [start,end,step]=raw.map(Number);if(raw.some(x=>x==='')||![start,end,step].every(Number.isFinite)||start<0||end<=start||step<.02||Math.floor((end-start)/step+1e-8)+1>120){status.textContent='Nhập đủ khoảng hợp lệ, bước ít nhất 0,02 giây và tối đa 120 khung.';return;}range={start,end,step};}button.disabled=true;files.disabled=true;results.replaceChildren();download.replaceChildren();if(reportUrl){URL.revokeObjectURL(reportUrl);reportUrl=null;}const reports=[];try{for(let i=0;i<files.files.length;i++){try{reports.push(await analyze(files.files[i],i+1,files.files.length,range));}catch(e){reports.push({name:files.files[i].name,error:e.message});const p=document.createElement('p');p.textContent=files.files[i].name+': '+e.message;results.append(p);}}const first=reports.find(r=>r.profile);if(first)localStorage.setItem('video-remixer-reference-profile',JSON.stringify(first.profile));reportUrl=URL.createObjectURL(new Blob([JSON.stringify({version:2,limitations:'Screen-space colour and candidate measurements; estimated screen motion and contacts only.',videos:reports},null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=reportUrl;link.download='phan-tich-video-mau.json';link.textContent='Tải kết quả phân tích sơ bộ (JSON)';download.append(link);status.textContent=`Đã xử lý ${reports.length} video. Đặc điểm hình ảnh của video đầu tiên được chọn; có thể chọn video khác bên dưới.`;}finally{button.disabled=false;files.disabled=false;}};
})();
