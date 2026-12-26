const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d');let audio,scene,offsets=[],startOffset=0,ending=0,preRoll=0,busy=false,audioCtx;let lead=.6,concertView;
const eventLimit=()=>$('motion').value==='concert'?Concert.maxEvents:300;
let renderer3d=null;try{renderer3d=WebGLScene.makeRenderer(canvas.width,canvas.height);}catch(err){console.warn('WebGL unavailable:',err);}if(!renderer3d){$('motion').value='hybrid';$('camera').value='oblique';$('camera').querySelector('[value=3d]').disabled=true;}
let referenceProfile=null;try{const p=JSON.parse(localStorage.getItem('video-remixer-reference-profile')||'null');const color=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&n>=0&&n<=255);if(p&&color(p.background)){if(p.ball&&(!color(p.ball.color)||!Number.isFinite(p.ball.x)||!Number.isFinite(p.ball.y)))p.ball=null;referenceProfile=p;if(p.rules&&renderer3d){$('motion').value='concert';$('camera').disabled=true;}if(p.ball)$('ball').value='#'+p.ball.color.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');$('reference-profile-status').textContent='Đã nạp màu nền'+(p.ball?' và ứng viên bóng':'')+' từ '+String(p.source||'video mẫu')+'. Đây là ước lượng hình ảnh.';$('clear-reference').hidden=false;}}catch(err){console.warn('Không đọc được hồ sơ video mẫu',err);}
$('clear-reference').onclick=()=>{localStorage.removeItem('video-remixer-reference-profile');referenceProfile=null;disable();$('clear-reference').hidden=true;$('reference-profile-status').textContent='Đã bỏ đặc điểm mẫu; màu bóng hiện tại vẫn có thể chỉnh.';draw(0);};
const setStatus=s=>$('status').textContent=s;
function fmt(a){return a.map(x=>x.toFixed(3)).join(', ')}
function clearDownloads(){
  const list=$('download');
  for(const a of list.querySelectorAll('a[href^="blob:"]'))URL.revokeObjectURL(a.href);
  list.replaceChildren();
}
function disable(){scene=null;$('play').disabled=true;$('export').disabled=true;$('export-live').disabled=true;clearDownloads();$('audit').textContent='';$('audio-audit').textContent='';}
$('file').onchange=()=>{if(marking)stopMarking();$('analyze').disabled=!$('file').files.length;audio=null;$('times').value='';$('build').disabled=true;$('mark-start').disabled=true;$('mark-hit').disabled=true;$('mark-stop').disabled=true;$('mark-status').textContent='Chọn và phân tích nhạc để đánh dấu giai điệu.';disable();draw(0);setStatus($('file').files.length?'Đã chọn nhạc. Bấm Phân tích điểm khởi âm để nạp tệp.':'Chọn nhạc hoặc dùng nhạc thử.');};
$('times').oninput=disable;$('motion').onchange=()=>{disable();$('size').disabled=$('motion').value!=='concert';const free=['free3d','concert'].includes($('motion').value);$('camera').disabled=free;if(free&&renderer3d)$('camera').value='3d';setStatus($('motion').value==='concert'?'Concert dùng ray đôi và camera phối cảnh.':free?'3D tự do dùng WebGL, ma sát và ray ngang. Hãy tạo cảnh.':'Đã đổi chế độ; hãy tạo lại cảnh.');};$('camera').onchange=()=>draw(0);$('palette').onchange=()=>draw(0);$('trail').onchange=()=>draw(0);$('ball').oninput=()=>draw(0);$('key').oninput=()=>draw(0);
async function getContext(){if(!audioCtx)audioCtx=new AudioContext();return audioCtx;}
$('analyze').onclick=async()=>{if(busy)return;busy=true;$('file').disabled=true;$('analyze').disabled=true;$('example').disabled=true;try{disable();setStatus('Đang giải mã và dò điểm khởi âm…');const ac=await getContext(),file=$('file').files[0];audio=await ac.decodeAudioData(await file.arrayBuffer());if(audio.duration>180)throw Error('Bản thử hỗ trợ nhạc tối đa 3 phút.');const mono=new Float32Array(audio.length);for(let ch=0;ch<audio.numberOfChannels;ch++){const data=audio.getChannelData(ch);for(let i=0;i<data.length;i++)mono[i]+=data[i]/audio.numberOfChannels;}
studio.music(file.name,mono,audio.sampleRate);const found=SceneEngine.detect(mono,audio.sampleRate);$('times').value=fmt(found);$('build').disabled=!found.length;setStatus(found.length?`Tìm thấy ${found.length} điểm âm nổi bật trong toàn bản phối, chưa xác định giai điệu chính. Hãy kiểm tra hoặc tự đánh dấu nốt giai điệu.`:'Không tìm thấy mốc; bạn có thể nhập thủ công.');$('build').disabled=false;
}catch(e){audio=null;$('build').disabled=true;setStatus('Lỗi: '+e.message);}finally{busy=false;$('file').disabled=false;$('analyze').disabled=!$('file').files.length;$('example').disabled=false;}};
$('example').onclick=async()=>{try{disable();const ac=await getContext();const sampleRate=ac.sampleRate;audio=ac.createBuffer(1,Math.ceil(sampleRate*4),sampleRate);const d=audio.getChannelData(0);const notes=[0,.23,.46,.73,.97,1.25,1.52,1.82,2.13,2.44,2.72,3.02,3.36],pitches=[60,64,67,69,67,64,62,64,67,72,71,67,64];for(let i=0;i<notes.length;i++){let n=Math.round(notes[i]*sampleRate),end=Math.min(d.length,n+Math.round(.3*sampleRate)),frequency=440*2**((pitches[i]-69)/12);for(let j=n;j<end;j++){let t=(j-n)/sampleRate;d[j]+=.3*Math.sin(2*Math.PI*frequency*t)*Math.exp(-t*13);}}$('times').value=fmt(notes);$('build').disabled=false;setStatus('Đã tạo nhạc tổng hợp để kiểm thử; đây không phải nhạc trích từ video mẫu.');}catch(e){setStatus('Lỗi: '+e.message);}};
$('build').onclick=()=>{try{disable();if(!audio)throw Error('Hãy chọn nhạc.');offsets=$('times').value.split(/[\s,;]+/).filter(Boolean).map(Number);if(!offsets.length||offsets.some(x=>!Number.isFinite(x)||x<0||x>=audio.duration))throw Error('Mốc phải là số nằm trong thời lượng nhạc.');if(offsets.length>eventLimit())throw Error('Chế độ này hỗ trợ tối đa '+eventLimit()+' mốc. Đã nhận '+offsets.length+' mốc.');startOffset=offsets[0];const concert=$('motion').value==='concert',intro=concert?Math.max(.2,Math.min(.45,startOffset)):.6;lead=concert?0:.6;preRoll=Math.max(0,startOffset-(lead+intro));let times=offsets.map(t=>t-startOffset+intro);if($('motion').value==='free3d'&&!renderer3d)throw Error('Chế độ 3D tự do cần WebGL.');scene=concert?Concert.build(times,{notes:aiNotes.length===offsets.length&&aiNotes.every((n,i)=>Math.abs(n.time-offsets[i])<.002)?aiNotes:[],rules:referenceProfile?.rules||{},endTime:intro+audio.duration-startOffset}):$('motion').value==='free3d'?Free3DScene.build(times,{rules:referenceProfile?.rules,endTime:.6+audio.duration-startOffset}):$('motion').value==='hybrid'?HybridPlanner.plan(times,{endTime:.6+audio.duration-startOffset}):$('motion').value==='bouncing'?SceneEngine.planNaturalAuto(times,{endTime:.6+audio.duration-startOffset}):SceneEngine.plan(times);if(scene.conflicts.length){const count=scene.conflicts.length,first=scene.conflicts[0],index=first.segment??first.flight??first.after??first.key;scene=null;throw Error('Phát hiện '+count+' xung đột hoặc tiếp xúc nghi ngờ; loại đầu: '+(first.kind||'phím')+(Number.isInteger(index)?', gần mốc '+(index+1):'')+'. Hãy điều chỉnh mốc hoặc chọn chế độ khác.');}ending=preRoll+lead+intro+audio.duration-startOffset;if(scene.mode==='free3d')$('camera').value='3d';draw(0);$('play').disabled=false;$('export').disabled=!window.VideoEncoder||!window.AudioEncoder;$('export-live').disabled=!canvas.captureStream||!window.MediaRecorder;const cut=Math.max(0,startOffset-preRoll-lead-scene.events[0].time);if(scene.mode==='free3d')scene.audit3d={model:'free_3d_ballistic',rules:scene.rules,rails:scene.rails,events:scene.events,sweeps:scene.sweeps,impacts:scene.events.length,findings:scene.findings,limitations:scene.limitations,maxSpeed:scene.maxSpeed,variant:scene.variant};if(concert){scene.audit3d={model:'concert',geometry:scene.geometry,changes:scene.changes,events:scene.events,rails:scene.rails.map(f=>({t:f.t,d:f.d,initial:f.guide.initial,path:f.path,rods:f.rods})),checks:scene.checks};setStatus('Concert · '+times.length+' phím · '+scene.rails.length+' đoạn ray · '+ending.toFixed(2)+' giây · '+scene.geometry.rods+' chi tiết gá đỡ · '+(scene.geometry.depth?'quỹ đạo 3D':'quỹ đạo phẳng')+'.');return;}setStatus(`Đã tạo ${offsets.length} sự kiện. Phần đầu bị cắt: ${cut.toFixed(3)} giây; thời lượng cảnh: ${ending.toFixed(2)} giây.${scene.mode==='free3d'?' Quét '+scene.sweeps+' cặp; vận tốc chạm lớn nhất '+scene.maxSpeed.toFixed(2)+' m/s. Có '+scene.rails.length+' ray. '+(scene.rules?'Đã áp dụng quy tắc từ mẫu.':'Dùng quy tắc mặc định.')+'':''}${scene.mode==='bouncing'?' Vận tốc phóng: '+scene.speed.toFixed(2)+' m/s; hệ số đàn hồi phím từ '+Math.min(...scene.events.map(e=>e.restitution)).toFixed(2)+' đến '+Math.max(...scene.events.map(e=>e.restitution)).toFixed(2)+'.':''}`);}catch(e){disable();setStatus('Không tạo được cảnh: '+e.message);}};
const basicBuild=$('build').onclick;$('build').onclick=()=>{basicBuild();if(scene&&scene.hybrid){try{const report=SceneAudit3D.audit(scene);if(report.findings.length){const count=report.findings.length;disable();setStatus(`Không tạo được cảnh: phép quét 3D phát hiện ${count} va chạm nghi ngờ.`);return;}scene.audit3d=report;setStatus($('status').textContent+` ${scene.replanned?'Đã tự điều chỉnh góc phím và giữ nguyên các mốc nhạc. ':''}Có ${scene.guides.length} ray; ${scene.railFailures.length} khoảng không đặt được ray. Hai bộ giải đã đối chiếu ${report.full3dSweeps} cặp bóng–vật thể và ${report.impacts} va chạm 3D; các pha trên ray dùng cận 2D thận trọng.`);}catch(err){disable();setStatus('Không tạo được cảnh: không kiểm tra được vật thể 3D: '+err.message);}}};
function keyColor(i){return $('palette').value==='multi'?['#53e7ff','#fa5fca','#ffcf4a','#85ef91','#b397ff'][i%5]:$('key').value;}
function polygon(points){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();}
function draw(t){const w=canvas.width,h=canvas.height;ctx.fillStyle='#171820';ctx.fillRect(0,0,w,h);const bg=ctx.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,h*.8);bg.addColorStop(0,referenceProfile?'rgb('+referenceProfile.background.join(',')+')':'#74504a');bg.addColorStop(1,'#171821');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);if(!scene||t<preRoll)return;t-=preRoll;if(scene.mode==='concert'){concertView??=ConcertView.make(w,h);concertView.draw(scene,t,ctx,studio.look,$('ball').value,$('palette').value==='single'?$('key').value:null,$('trail').value==='on');return;}if(scene.mode==='free3d'){const anchor=referenceProfile?.ball?[Math.max(.2,Math.min(.8,referenceProfile.ball.x)),Math.max(.2,Math.min(.75,referenceProfile.ball.y))]:[.5,.45];ctx.drawImage(renderer3d.drawFree3D(scene,t,lead,$('ball').value,keyColor,anchor,$('trail').value==='on'),0,0);return;}
  let worldTime=Math.max(0,t-lead)+(t>=lead?1e-9:0),b=scene.mode==='bouncing'?(t<lead?SceneEngine.launchRailState(scene,t-lead):SceneEngine.stateAt(scene,worldTime)):(t<lead?{x:scene.speed*(t-lead),y:0}:SceneEngine.stateAt(scene,worldTime)),scale=130,camX=b.x,camY=b.y,anchor=referenceProfile?.ball?[Math.max(.2,Math.min(.8,referenceProfile.ball.x)),Math.max(.2,Math.min(.75,referenceProfile.ball.y))]:[.5,.45],w0=w*(referenceProfile?.ball?anchor[0]:.35),h0=h*(referenceProfile?.ball?anchor[1]:.52);
  if($('camera').value==='3d'&&renderer3d){ctx.save();ctx.globalCompositeOperation='screen';for(const e of scene.events){const age=worldTime-e.time;if(t<lead||age<0||age>1)continue;const dx=e.surfaceX-b.x,dy=e.surfaceY-b.y;if(Math.abs(dx)>5||Math.abs(dy)>7)continue;const projected=WebGLScene.projectVector({x:dx,y:dy,z:0}),sx=w*anchor[0]+WebGLScene.viewScale*projected.x,sy=h*anchor[1]+WebGLScene.viewScale*projected.y,color=keyColor(e.index),glow=ctx.createRadialGradient(sx,sy,0,sx,sy,75);glow.addColorStop(0,color);glow.addColorStop(1,color+'00');ctx.globalAlpha=.22*Math.exp(-age*3);ctx.fillStyle=glow;ctx.fillRect(sx-75,sy-75,150,150);}ctx.restore();ctx.drawImage(renderer3d.draw(scene,t,lead,$('ball').value,keyColor,$('trail').value==='on',anchor),0,0);return;}
  ctx.save();if($('camera').value==='oblique'){ctx.translate(w0,h0);ctx.transform(.92,0,0,.9,0,0);ctx.translate(-w0,-h0);}
  if(scene.mode==='rolling'){
    const trackY=h0+scene.radius*scale;ctx.strokeStyle='#aab9cb';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,trackY);ctx.lineTo(w,trackY);ctx.stroke();
    for(const e of scene.events){let x=w0+(e.x-camX)*scale,width=e.width*scale;if(x+width< -30||x>w+30)continue;let active=worldTime>=e.time&&t>=lead,flash=active?Math.exp(-(worldTime-e.time)*3):0;ctx.save();ctx.fillStyle=active?keyColor(e.index):'#424b59';if(flash>.03){ctx.shadowColor=keyColor(e.index);ctx.shadowBlur=24*flash;}ctx.fillRect(x,trackY,width,12);ctx.restore();}
  }else{
    ctx.strokeStyle='#aab9cb';ctx.lineWidth=3;ctx.beginPath();
    for(let i=0;i<=30;i++){const point=SceneEngine.launchRailState(scene,-lead+lead*i/30),normalX=-point.ty,normalY=point.tx,railX=w0+(point.x+normalX*point.contactRadius-camX)*scale,railY=h0+(point.y+normalY*point.contactRadius-camY)*scale;if(i===0)ctx.moveTo(railX,railY);else ctx.lineTo(railX,railY);}ctx.stroke();
    for(const guide of scene.guides||[]){ctx.strokeStyle='#aab9cb';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<guide.points.length;i++){const p=guide.points[i],side=guide.initial.side,contact=guide.initial.contactRadius??scene.radius,x=w0+(p.x-side*Math.sin(p.theta)*contact-camX)*scale,y=h0+(p.y+side*Math.cos(p.theta)*contact-camY)*scale;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();}
    for(const e of scene.events){let x=w0+(e.surfaceX-camX)*scale,y=h0+(e.surfaceY-camY)*scale;if(x< -100||x>w+100||y< -100||y>h+100)continue;let active=worldTime>=e.time&&t>=lead,flash=active?Math.exp(-(worldTime-e.time)*3):0;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(e.nx,-e.ny));ctx.fillStyle=active?keyColor(e.index):'#424b59';if(flash>.03){ctx.shadowColor=keyColor(e.index);ctx.shadowBlur=24*flash;}ctx.fillRect(-e.halfLength*scale,-10,e.halfLength*2*scale,10);ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.32)';ctx.fillRect(-e.halfLength*scale,-10,e.halfLength*2*scale,2);ctx.fillStyle='#242733';ctx.beginPath();ctx.arc(-e.halfLength*scale+5,-4,2,0,Math.PI*2);ctx.arc(e.halfLength*scale-5,-4,2,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  if($('trail').value==='on')for(let i=1;i<=12;i++){const past=t-i*.045;if(past<0)break;const p=scene.mode==='bouncing'?(past<lead?SceneEngine.launchRailState(scene,past-lead):SceneEngine.stateAt(scene,past-lead)):(past<lead?{x:scene.speed*(past-lead),y:0}:SceneEngine.stateAt(scene,past-lead));ctx.fillStyle=`rgba(255,210,80,${(1-i/14)*.8})`;ctx.beginPath();ctx.arc(w0+(p.x-camX+Math.sin(i*12.9898)*.035)*scale,h0+(p.y-camY+Math.cos(i*8.137)*.035)*scale,1.5+(1-i/14)*1.5,0,Math.PI*2);ctx.fill();}
  let r=scene.radius*scale;ctx.save();ctx.shadowColor=$('ball').value;ctx.shadowBlur=18;const ballGradient=ctx.createRadialGradient(w0-r*.32,h0-r*.35,r*.04,w0,h0,r);ballGradient.addColorStop(0,'#ffffff');ballGradient.addColorStop(.25,$('ball').value);ballGradient.addColorStop(1,'#605126');ctx.fillStyle=ballGradient;ctx.beginPath();ctx.arc(w0,h0,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.save();ctx.translate(w0,h0);ctx.rotate(scene.mode==='bouncing'?(t<lead?b.distance/SceneEngine.railContactRadius(scene.radius):(b.angle??scene.speed*(t-lead)/SceneEngine.railContactRadius(scene.radius))):scene.speed*t/scene.radius);ctx.strokeStyle='rgba(80,50,10,.65)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.stroke();ctx.restore();ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(w0-r*.3,h0-r*.35,r*.19,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.restore();
  
}
async function run(record){if(busy||!scene||studio.pending)return;if(melodyPreview)stopMelodyPreview();busy=true;$('play').disabled=true;$('export').disabled=true;$('export-live').disabled=true;clearDownloads();let recorder,stream,sources=[],recordEpoch=0;const controlIds=['studio','preview-five','auto','clear-reference','theme','file','analyze','analyze-ai','example','mark-start','preview-ai','build','motion','times','melody-min-pitch','ball','key','palette','trail','camera','preview-start','preview-end','preview-speed'];const savedControls=controlIds.map(id=>[id,$(id).disabled]);for(const id of controlIds)$(id).disabled=true;
  try{const ac=await getContext();await ac.resume();const destination=ac.createMediaStreamDestination();const gain=ac.createGain();gain.gain.value=1;gain.connect(ac.destination);gain.connect(destination);draw(0);
    if(record){const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('Trình duyệt không hỗ trợ xuất WebM.');stream=canvas.captureStream(60);stream.addTrack(destination.stream.getAudioTracks()[0]);recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000});}
    let chunks=[];if(recorder){recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.start();recordEpoch=ac.currentTime;}
    const rate=record?1:Number($('preview-speed').value),from=record?0:Number($('preview-start').value||0),rawEnd=$('preview-end').value,to=record||rawEnd===''?audio.duration:Number(rawEnd);
    if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||from>=to||to>audio.duration||![.25,.5,1].includes(rate))throw Error('Khoảng xem không hợp lệ hoặc vượt quá thời lượng nhạc.');
    const audit=SceneEngine.frameAudit(scene.events,lead+preRoll),firstScene=lead+preRoll+scene.events[0].time,sourceStart=Math.max(0,startOffset-firstScene),sourceSceneStart=firstScene-startOffset+sourceStart,viewStart=record||from<=sourceStart?0:sourceSceneStart+from-sourceStart,viewEnd=record?ending:firstScene+to-startOffset,start=ac.currentTime+.25;
    if(viewEnd<=viewStart)throw Error('Khoảng xem nằm trước nốt đầu tiên đã chọn.');
    {const segmentStart=Math.max(sourceStart,from),sceneWhen=firstScene+segmentStart-startOffset;if(to>segmentStart&&sceneWhen>=viewStart-1e-7){const source=ac.createBufferSource();source.buffer=audio;source.playbackRate.value=rate;source.connect(gain);source.start(start+(sceneWhen-viewStart)/rate,segmentStart,to-segmentStart);sources.push(source);}}
    setStatus(record?'Đang xuất theo thời gian thực. Giữ tab hoạt động…':'Đang xem từ '+from.toFixed(2)+' đến '+to.toFixed(2)+' giây ở tốc độ '+rate+'×…');
    await new Promise((resolve,reject)=>{let last=performance.now(),lastTime=ac.currentTime;function tick(){if(ac.state==='closed')return reject(Error('Âm thanh bị đóng.'));if(ac.currentTime!==lastTime){last=performance.now();lastTime=ac.currentTime;}if(performance.now()-last>5000)return reject(Error('Âm thanh bị gián đoạn.'));let t=viewStart+(ac.currentTime-start)*rate;draw(Math.max(0,t));if(t>=viewStart)audit.observe(t);if(t>=viewEnd+.1)return resolve();requestAnimationFrame(tick);}tick();});
    const measured=audit.result(viewStart,viewEnd),worst=measured.maxAbsDelta*1000,gap=measured.largestGap*1000;
    $('audit').textContent=measured.rows.length?'Đã đối chiếu '+measured.rows.length+' mốc với '+measured.frames+' khung hình canvas. Sai lệch khung gần nhất lớn nhất: '+worst.toFixed(1)+' ms; khoảng cách khung lớn nhất: '+gap.toFixed(1)+' ms. Đây là thời gian vẽ, chưa đo âm thanh hay frame sau khi mã hóa.':'Không có sự kiện nào trong đoạn xem.';
    if(record&&measured.rows.length){const csv=['note,audio_seconds,collision_scene_seconds,nearest_canvas_seconds,delta_milliseconds,restitution',...measured.rows.map(r=>[r.index+1,offsets[r.index].toFixed(6),r.time.toFixed(6),r.frameTime===null?'':r.frameTime.toFixed(6),r.delta===null?'':(r.delta*1000).toFixed(3),scene.mode==='bouncing'?scene.events[r.index].restitution.toFixed(4):''].join(','))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='bao-cao-khung-hinh.csv';link.textContent='Tải báo cáo khung hình';$('download').append(link,document.createElement('br'));}
    if(recorder){await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop()});const blob=new Blob(chunks,{type:recorder.mimeType}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='music-ball.webm';a.textContent='Tải video WebM';$('download').append(a);setStatus('Đã xuất xong; đang đối chiếu âm thanh trong tệp…');
      try{const encoded=await ac.decodeAudioData(await blob.arrayBuffer()),referenceStart=Math.min(audio.duration-.12,startOffset+.05),delta=referenceStart-startOffset,expected=start-recordEpoch+lead+preRoll+scene.events[0].time+delta,comparison=SceneEngine.compareAudio(audio.getChannelData(0),audio.sampleRate,encoded.getChannelData(0),encoded.sampleRate,referenceStart,expected);
        if(comparison.correlation<.45)$('audio-audit').textContent='Đã giải mã âm thanh WebM nhưng chưa tìm được tương quan đủ tin cậy với nhạc gốc; không thể kết luận độ lệch.';
        else $('audio-audit').textContent='Âm thanh WebM: lệch '+(comparison.offset*1000).toFixed(1)+' ms so với lịch ghi dự kiến tại đoạn đầu (tương quan '+comparison.correlation.toFixed(2)+'). Đây là đo một đoạn âm thanh, chưa xác minh từng nốt hay frame video.';
      }catch(err){$('audio-audit').textContent='Không kiểm chứng được âm thanh WebM: '+err.message;}
      setStatus('Đã xuất xong.');}else setStatus('Đã xem xong.');gain.disconnect();
  }catch(e){if(recorder&&recorder.state!=='inactive')recorder.stop();setStatus('Lỗi: '+e.message);}finally{sources.forEach(s=>{try{s.stop()}catch{}});if(stream)stream.getVideoTracks().forEach(t=>t.stop());for(const [id,wasDisabled] of savedControls)$(id).disabled=wasDisabled;busy=false;$('play').disabled=false;$('export').disabled=!window.VideoEncoder||!window.AudioEncoder;$('export-live').disabled=!canvas.captureStream||!window.MediaRecorder;}}
$('play').onclick=()=>run(false);$('export-live').onclick=()=>run(true);draw(0);



let marking=null;
function markUI(isMarking){$('file').disabled=isMarking;$('analyze').disabled=isMarking||!$('file').files.length;$('example').disabled=isMarking;$('mark-start').disabled=isMarking||!audio;$('analyze-ai').disabled=isMarking||!audio;$('preview-ai').disabled=isMarking||!aiNotes.length;$('mark-hit').disabled=!isMarking;$('mark-stop').disabled=!isMarking;}
$('mark-start').onclick=async()=>{if(!audio||marking)return;if(melodyPreview)stopMelodyPreview();try{const ac=await getContext();await ac.resume();const source=ac.createBufferSource();source.buffer=audio;source.connect(ac.destination);const when=ac.currentTime+.2;marking={source,when,times:[]};source.onended=()=>{if(marking&&marking.source===source)stopMarking();};source.start(when);disable();markUI(true);$('mark-status').textContent='Đang phát. Nhấn Space hoặc Chạm nốt theo giai điệu chính.';}catch(e){$('mark-status').textContent='Không phát được nhạc: '+e.message;}};
function addMark(){if(!marking)return;const t=audioCtx.currentTime-marking.when;if(t<0||t>=audio.duration)return;const last=marking.times.at(-1);if(last!==undefined&&t-last<.08)return;marking.times.push(+t.toFixed(3));$('mark-status').textContent=`Đã đánh dấu ${marking.times.length} nốt; gần nhất ${t.toFixed(3)} giây.`;}
function stopMarking(){if(!marking)return;const session=marking;marking=null;session.source.onended=null;try{session.source.stop()}catch{}if(session.times.length){invalidateAiNotes();$('times').value=fmt(session.times);$('build').disabled=false;$('mark-status').textContent=`Đã lưu ${session.times.length} mốc. Có thể sửa trực tiếp trong danh sách trước khi tạo cảnh.`;}else $('mark-status').textContent='Không có mốc nào được ghi; danh sách cũ được giữ lại.';markUI(false);}
$('mark-hit').onclick=addMark;$('mark-stop').onclick=stopMarking;document.addEventListener('keydown',e=>{if(marking&&e.code==='Space'&&!e.repeat){e.preventDefault();addMark();}});
const previousAnalyze=$('analyze').onclick;$('analyze').onclick=async()=>{await previousAnalyze();markUI(false);};
const previousExample=$('example').onclick;$('example').onclick=async()=>{await previousExample();markUI(false);};


let pitchWorker=null,cancelPitch=null,aiCancelled=false,aiCsvUrl=null,aiEvidenceUrl=null,aiEvidence=[],aiCorrections=[],aiNotes=[],melodyPreview=null;
// The editor makes the AI proposal reviewable; applying edits changes both
// the impact timeline and the notes used by the synthesized preview.
const noteEditor=document.createElement('details');noteEditor.hidden=true;noteEditor.innerHTML='<summary>Kiểm tra và chỉnh nốt giai điệu</summary><p class="small">Chỉnh giây hoặc MIDI, xóa nốt không thuộc giai điệu, rồi bấm Áp dụng. Nhạc gốc không thay đổi.</p><div class="note-editor-rows" style="max-height:320px;overflow:auto"></div><p><button type="button" class="note-add">Thêm nốt</button> <button type="button" class="note-apply">Áp dụng chỉnh sửa</button></p><p class="note-editor-status small" role="status"></p>';$('ai-download').after(noteEditor);
function invalidateAiNotes(){if(melodyPreview)stopMelodyPreview();aiNotes=[];aiEvidence=[];aiCorrections=[];$('preview-ai').disabled=true;$('ai-download').replaceChildren();if(aiCsvUrl){URL.revokeObjectURL(aiCsvUrl);aiCsvUrl=null;}if(aiEvidenceUrl){URL.revokeObjectURL(aiEvidenceUrl);aiEvidenceUrl=null;}noteEditor.hidden=true;noteEditor.querySelector('.note-editor-rows').replaceChildren();}
function writeAiCsv(){if(aiCsvUrl)URL.revokeObjectURL(aiCsvUrl);if(aiEvidenceUrl){URL.revokeObjectURL(aiEvidenceUrl);aiEvidenceUrl=null;}const csv=['time_seconds,pitch_midi,strength,source',...aiNotes.map(n=>[n.time.toFixed(4),n.pitch,(n.amplitude||0).toFixed(4),n.source||(n.inferred?'spectral_recovery':'model')].join(','))].join('\n');aiCsvUrl=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=aiCsvUrl;link.download='not-nhac-ai.csv';link.textContent='Tải danh sách nốt giai điệu';$('ai-download').replaceChildren(link);if(aiEvidence.length||aiCorrections.length){aiEvidenceUrl=URL.createObjectURL(new Blob([JSON.stringify({warning:'Heuristic corrections and alternatives; not verified melody or instrument separation.',corrections:aiCorrections,suggestions:aiEvidence},null,2)],{type:'application/json'}));const extra=document.createElement('a');extra.href=aiEvidenceUrl;extra.download='goi-y-not-chua-ro.json';extra.textContent='Tải bằng chứng và ứng viên nốt';$('ai-download').append(document.createTextNode(' · '),extra);}}
function addNoteEditorRow(note,index=-1){const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;align-items:center;margin:5px 0';const time=document.createElement('input'),pitch=document.createElement('input'),remove=document.createElement('button');time.type='number';time.min='0';time.step='.001';time.value=note.time.toFixed(3);time.setAttribute('aria-label','Thời điểm nốt theo giây');pitch.type='number';pitch.min='0';pitch.max='127';pitch.step='1';pitch.value=note.pitch;pitch.setAttribute('aria-label','Cao độ MIDI');remove.type='button';remove.textContent='Xóa';remove.onclick=()=>row.remove();row.append(time,pitch,remove);const evidence=aiEvidence.find(e=>e.index===index);if(evidence){const hint=document.createElement('span');hint.className='small';hint.textContent='Ứng viên MIDI '+evidence.alternatives.map(x=>x.pitch+(x.harmonicAmbiguity?' (có thể là họa âm)':'')).join(', ')+' — chưa xác minh';row.append(hint);}else if(note.source==='motif_inferred'){const hint=document.createElement('span');hint.className='small';hint.textContent='Cao độ suy luận từ câu lặp — chưa xác minh';row.append(hint);}row._note=note;noteEditor.querySelector('.note-editor-rows').append(row);}
function renderNoteEditor(){noteEditor.hidden=!aiNotes.length;noteEditor.querySelector('.note-editor-rows').replaceChildren();for(let i=0;i<aiNotes.length;i++)addNoteEditorRow(aiNotes[i],i);noteEditor.querySelector('.note-editor-status').textContent='';}
noteEditor.querySelector('.note-add').onclick=()=>{const rows=noteEditor.querySelectorAll('.note-editor-rows > div'),last=rows.length?Number(rows[rows.length-1].querySelector('input').value):0;addNoteEditorRow({time:Math.max(0,Math.min(audio.duration-.001,last+.2)),pitch:60,amplitude:0,duration:.12,source:'manual'});};
noteEditor.querySelector('.note-apply').onclick=()=>{if(!audio||busy)return;const rows=[...noteEditor.querySelectorAll('.note-editor-rows > div')],items=rows.map(row=>{const [time,pitch]=row.querySelectorAll('input'),old=row._note,t=Number(time.value),p=Number(pitch.value),empty=time.value===''||pitch.value==='',changed=Math.abs(t-old.time)>.0005||p!==old.pitch;return {...old,time:t,pitch:p,amplitude:changed?0:old.amplitude,source:changed?'manual':old.source,empty};});if(!items.length||items.length>eventLimit()||items.some((n,i)=>n.empty||!Number.isFinite(n.time)||n.time<0||n.time>=audio.duration||!Number.isInteger(n.pitch)||n.pitch<0||n.pitch>127||(i>0&&n.time-items[i-1].time<.08-1e-9))){noteEditor.querySelector('.note-editor-status').textContent='Cần 1–'+eventLimit()+' nốt theo thứ tự, cách nhau ít nhất 0,08 giây, trong bài nhạc; MIDI phải từ 0 đến 127.';return;}if(melodyPreview)stopMelodyPreview();aiNotes=items;aiEvidence=[];aiCorrections=[];$('times').value=fmt(items.map(n=>n.time));disable();$('build').disabled=false;$('preview-ai').disabled=false;writeAiCsv();renderNoteEditor();noteEditor.querySelector('.note-editor-status').textContent=`Đã áp dụng ${items.length} nốt. Hãy tạo lại cảnh.`;};
$('times').addEventListener('input',()=>{if(aiNotes.length)invalidateAiNotes();});
$('cancel-ai').onclick=()=>{aiCancelled=true;setStatus('Đang hủy phân tích AI…');if(cancelPitch)cancelPitch();};
$('analyze-ai').onclick=async()=>{
  if(!audio||busy)return;aiCancelled=false;busy=true;disable();$('analyze-ai').disabled=true;$('analyze').disabled=true;$('example').disabled=true;$('file').disabled=true;$('mark-start').disabled=true;$('build').disabled=true;$('melody-min-pitch').disabled=true;$('cancel-ai').disabled=false;
  try{
    setStatus('Đang chuẩn bị âm thanh đơn kênh 22.050 Hz…');
    const offline=new OfflineAudioContext(1,Math.ceil(audio.duration*22050),22050),source=offline.createBufferSource();source.buffer=audio;source.connect(offline.destination);source.start();const mono=await offline.startRendering();
    if(aiCancelled)throw Error('Đã hủy phân tích.');
    const samples=mono.getChannelData(0).slice(),attacks=SceneEngine.detect(samples,22050);let openingPower=0;for(let i=0;i<Math.min(512,samples.length);i++)openingPower+=samples[i]*samples[i];openingPower=Math.sqrt(openingPower/Math.min(512,samples.length));if(openingPower>.005&&(!attacks.length||attacks[0]>.12))attacks.unshift(0);
    pitchWorker=new Worker('/basic-pitch.worker.js');
    const notes=await new Promise((resolve,reject)=>{cancelPitch=(err)=>reject(err||Error('Đã hủy phân tích.'));pitchWorker.onmessage=e=>{const m=e.data;if(m.type==='progress')setStatus('AI đang phân tích nốt: '+Math.round(m.progress*100)+'%…');else if(m.type==='error')reject(Error(m.message));else if(m.type==='result')resolve(m.notes);};pitchWorker.onerror=e=>reject(Error(e.message||'Lỗi luồng phân tích.'));pitchWorker.postMessage({samples:samples.buffer},[samples.buffer]);});
    let selected=MelodySelect.recoverRepeatedOnsets(MelodySelect.selectMelodyTrack(notes,attacks,{minPitch:Number($('melody-min-pitch').value)}),attacks,mono.getChannelData(0),22050,{notes,minPitch:Number($('melody-min-pitch').value)});
    if(!selected.length)throw Error('Không tìm thấy nốt đủ rõ. Hãy dùng bộ dò khác hoặc đánh dấu thủ công.');
    if(selected.length>eventLimit())throw Error('Tìm thấy '+selected.length+' mốc. Chế độ này hỗ trợ tối đa '+eventLimit()+' mốc.');
    const proposed=MotifEvidence.suggest(selected,mono.getChannelData(0),22050,{minPitch:Number($('melody-min-pitch').value)}),refined=MotifEvidence.applyConservative(selected,proposed);selected=refined.notes;aiCorrections=refined.corrections;$('times').value=fmt(selected.map(n=>n.time));$('build').disabled=false;aiNotes=selected;aiEvidence=MelodyEvidence.suggest(selected,mono.getChannelData(0),22050,{minPitch:Number($('melody-min-pitch').value)});for(const m of MotifEvidence.suggest(selected,mono.getChannelData(0),22050,{minPitch:Number($('melody-min-pitch').value)})){let item=aiEvidence.find(e=>e.index===m.index);if(!item){item={index:m.index,time:m.time,selectedPitch:m.selectedPitch,alternatives:[]};aiEvidence.push(item);}let alternative=item.alternatives.find(a=>a.pitch===m.candidatePitch);if(!alternative){alternative={pitch:m.candidatePitch};item.alternatives.push(alternative);}alternative.motifReferences=m.references;alternative.harmonicAmbiguity=m.harmonicAmbiguity;}aiEvidence.sort((a,b)=>a.index-b.index);$('preview-ai').disabled=false;
    writeAiCsv();renderNoteEditor();
    setStatus('AI tìm thấy '+notes.length+' nốt đa âm và đề xuất '+selected.length+' mốc; '+aiCorrections.length+' cao độ được suy luận lại từ câu lặp, '+aiEvidence.length+' mốc còn ứng viên cần kiểm tra. Giai điệu vẫn là ước lượng.');
  }catch(err){setStatus('Không phân tích được bằng AI: '+err.message);}finally{if(pitchWorker)pitchWorker.terminate();pitchWorker=null;cancelPitch=null;busy=false;$('cancel-ai').disabled=true;$('analyze-ai').disabled=!audio;$('analyze').disabled=!$('file').files.length;$('example').disabled=false;$('file').disabled=false;$('mark-start').disabled=!audio;$('build').disabled=!audio;$('melody-min-pitch').disabled=false;}
};
const oldFileChange=$('file').onchange;$('file').onchange=()=>{oldFileChange();$('analyze-ai').disabled=true;invalidateAiNotes();};
const aiAfterAnalyze=$('analyze').onclick;$('analyze').onclick=async()=>{invalidateAiNotes();await aiAfterAnalyze();$('analyze-ai').disabled=!audio;};
const aiAfterExample=$('example').onclick;$('example').onclick=async()=>{invalidateAiNotes();await aiAfterExample();$('analyze-ai').disabled=!audio;};


function stopMelodyPreview(){if(!melodyPreview)return;clearTimeout(melodyPreview.timer);for(const osc of melodyPreview.nodes){try{osc.stop();}catch{}}melodyPreview=null;$('preview-ai').textContent='Nghe riêng giai điệu dự đoán';}
$('preview-ai').onclick=async()=>{if(melodyPreview){stopMelodyPreview();return;}if(!aiNotes.length||busy)return;try{const ac=await getContext();await ac.resume();const base=ac.currentTime+.15,first=aiNotes[0].time,nodes=[];for(let i=0;i<aiNotes.length;i++){const n=aiNotes[i],next=aiNotes[i+1],duration=Math.max(.05,Math.min(n.duration||.18,next?next.time-n.time-.015:.5,1)),when=base+n.time-first,osc=ac.createOscillator(),gain=ac.createGain();osc.type='triangle';osc.frequency.value=440*Math.pow(2,(n.pitch-69)/12);gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(.15,when+.008);gain.gain.setValueAtTime(.15,when+Math.max(.01,duration-.04));gain.gain.linearRampToValueAtTime(0,when+duration);osc.connect(gain).connect(ac.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(when);osc.stop(when+duration+.02);nodes.push(osc);}const length=aiNotes.at(-1).time-first+1;melodyPreview={nodes,timer:setTimeout(stopMelodyPreview,length*1000)};$('preview-ai').textContent='Dừng nghe giai điệu';setStatus('Đang nghe nốt tổng hợp từ dự đoán AI; đây không phải phần âm thanh gốc.');}catch(err){setStatus('Không nghe được giai điệu: '+err.message);}};
let offlineCancelled=false;
$('cancel-export').onclick=()=>{offlineCancelled=true;setStatus('Đang hủy xuất…');};
$('export').onclick=async()=>{
  if(busy||!scene||studio.pending)return;if(melodyPreview)stopMelodyPreview();busy=true;offlineCancelled=false;
  const ids=['studio','preview-five','size','format','theme','auto','clear-reference','file','analyze','analyze-ai','example','mark-start','preview-ai','build','motion','times','melody-min-pitch','ball','key','palette','trail','camera','preview-start','preview-end','preview-speed','play','export','export-live'];const saved=ids.map(id=>[id,$(id).disabled]);for(const id of ids)$(id).disabled=true;$('cancel-export').disabled=false;clearDownloads();$('audit').textContent='';$('audio-audit').textContent='';
  try{
    const firstImpact=lead+preRoll+scene.events[0].time,schedule=SceneEngine.frameSchedule(ending,scene.events.map(e=>lead+preRoll+e.time),60);setStatus('Đang chuẩn bị xuất theo timeline cố định…');
    const sourceStart=Math.max(0,startOffset-firstImpact),audioStart=firstImpact-startOffset+sourceStart;
    const format=$('format').value;
    if(scene.mode==='concert'&&$('size').value==='1080'){canvas.width=1080;canvas.height=1920;}
    const encodeStart=performance.now();
    function showProgress(p){
      const elapsed=(performance.now()-encodeStart)/1000;
      const left=p>0?Math.ceil(elapsed*(1-p)/p):0;
      const eta=p>=.03&&left>1?' · còn khoảng '+Math.floor(left/60)+' phút '+(left%60)+' giây':'';
      setStatus('Đang mã hóa từng khung: '+Math.floor(p*100)+'%'+eta);
    }
    const result=await OfflineMedia.encode({canvas,format,render:draw,audio,sourceOffset:sourceStart,firstImpact:audioStart,duration:schedule.duration,fps:60,frameTimes:schedule.times,isCancelled:()=>offlineCancelled,onProgress:showProgress});
    const url=URL.createObjectURL(result.blob),a=document.createElement('a');a.href=url;a.download='music-ball.'+format;a.textContent='Tải video '+format.toUpperCase();$('download').append(a,document.createElement('br'));
    let warning=false;
    try{setStatus('Đang kiểm tra timestamp trong video…');const report=await OfflineMedia.inspect(result.blob,scene.events.map(e=>lead+preRoll+e.time));warning=report.frameCount!==result.frames||report.maxGap>.018||report.maxAbsDelta>.001;
      $('audit').textContent='video có '+report.frameCount+'/'+result.frames+' khung; khoảng timestamp lớn nhất '+(report.maxGap*1000).toFixed(1)+' ms; khung gần điểm chạm nhất lệch tối đa '+(report.maxAbsDelta*1000).toFixed(1)+' ms.'+(warning?' Cảnh báo: thiếu khung, khoảng khung lớn hoặc lệch thời điểm chạm.':'');
      const csv=['note,audio_seconds,collision_seconds,encoded_frame_seconds,delta_milliseconds,restitution,speed_before_m_per_s,speed_after_m_per_s,normal_x,normal_y,normal_z',...report.rows.map(r=>{const e=scene.events[r.index],bounce=scene.mode==='bouncing'||scene.mode==='concert';return [r.index+1,offsets[r.index].toFixed(6),r.time.toFixed(6),r.frameTime.toFixed(6),(r.delta*1000).toFixed(3),(bounce||scene.mode==='free3d')?(e.spatial?.restitution??e.restitution).toFixed(4):'',scene.mode==='free3d'?Math.hypot(...e.preVelocity).toFixed(4):bounce?Math.hypot(e.preVx,e.preVy).toFixed(4):scene.speed.toFixed(4),scene.mode==='free3d'?Math.hypot(...e.postVelocity).toFixed(4):bounce?Math.hypot(e.postVx,e.vy).toFixed(4):scene.speed.toFixed(4),scene.mode==='free3d'?e.normal[0].toFixed(4):bounce?(e.spatial?.normal[0]??e.nx).toFixed(4):'',scene.mode==='free3d'?e.normal[1].toFixed(4):bounce?(e.spatial?.normal[1]??e.ny).toFixed(4):'',scene.mode==='free3d'?e.normal[2].toFixed(4):e.spatial?.normal[2].toFixed(4)??''].join(',');})].join('\n');const csvUrl=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=csvUrl;link.download='bao-cao-khung-hinh.csv';link.textContent='Tải báo cáo timestamp và vận tốc';$('download').append(link);
    }catch(err){warning=true;$('audit').textContent='Không kiểm tra được timestamp video: '+err.message;}
    if(scene.audit3d){const data={...scene.audit3d,note:scene.mode==='concert'?'World-space impulses in spatial, Y down. Continuous box sweeps for hardware. Sampled clearance for paired rails.':scene.mode==='free3d'?'3D impacts with friction and rolling on straight supports.':'Ballistic sweeps use two methods in a tilted vertical route plane with 3D static oriented prisms; key impacts use a 3D frictionless impulse. Guided phases use planar conservative checks. Event join tolerance is 2 ms.'},url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='bao-cao-hinh-hoc-3d.json';link.textContent='Tải báo cáo hình học 3D';$('download').append(document.createElement('br'),link);}
    try{const ac=await getContext(),decoded=await ac.decodeAudioData(await result.blob.arrayBuffer()),referenceStart=Math.min(audio.duration-.12,startOffset+.05),expected=firstImpact+referenceStart-startOffset,comparison=SceneEngine.compareAudio(audio.getChannelData(0),audio.sampleRate,decoded.getChannelData(0),decoded.sampleRate,referenceStart,expected);if(comparison.correlation<.45){warning=true;$('audio-audit').textContent='Chưa đối chiếu được âm thanh video với nguồn đủ tin cậy.';}else $('audio-audit').textContent='Một đoạn âm thanh video lệch '+(comparison.offset*1000).toFixed(1)+' ms so với timeline dự kiến (tương quan '+comparison.correlation.toFixed(2)+').';
      const checks=SceneEngine.compareAudioEvents(audio.getChannelData(0),audio.sampleRate,decoded.getChannelData(0),decoded.sampleRate,offsets,firstImpact-startOffset),reliable=checks.filter(r=>r.correlation>=.8&&!r.ambiguous),max=reliable.length?Math.max(...reliable.map(r=>Math.abs(r.offset))):null;if(reliable.length<checks.length)warning=true;$('audio-audit').textContent+=` Đối chiếu sóng âm quanh ${reliable.length}/${checks.length} mốc có tương quan từ 0,8 và độ lệch không mơ hồ; lệch lớn nhất ${max===null?'không xác định':(max*1000).toFixed(1)+' ms'}. Kết quả không xác nhận AI chọn đúng giai điệu.`;
      const csv=['note,source_seconds,expected_seconds,decoded_seconds,offset_milliseconds,correlation,status',...checks.map(r=>[r.index+1,r.time.toFixed(6),r.expectedTime?.toFixed(6)??'',r.actualTime?.toFixed(6)??'',r.offset===undefined?'':(r.offset*1000).toFixed(3),r.correlation?.toFixed(4)??'',r.error||(r.ambiguous?'ambiguous':r.correlation>=.8?'matched':'low_correlation')].join(','))].join('\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='doi-chieu-am-thanh.csv';link.textContent='Tải đối chiếu âm thanh theo mốc';$('download').append(document.createElement('br'),link);
    }catch(err){warning=true;$('audio-audit').textContent='Không kiểm chứng được âm thanh video: '+err.message;}
    setStatus(warning?'Đã xuất; kiểm tra cảnh báo trong báo cáo.':'Đã xuất và kiểm tra timestamp video.');
  }catch(err){setStatus('Không xuất được: '+err.message);}finally{if(canvas.width!==576){canvas.width=576;canvas.height=1024;draw(0);}for(const [id,wasDisabled] of saved)$(id).disabled=wasDisabled;$('cancel-export').disabled=true;busy=false;}
};

$('camera').disabled=['concert','free3d'].includes($('motion').value);
$('theme').onchange=()=>{
  if(busy)return;const theme=$('theme').value;
  $('trail').value=theme==='stars'?'on':'off';
  $('ball').value=theme==='stars'?'#ffd900':theme==='mosaic'?'#f2ffff':'#dc1706';
  selectConcert();studio.select();
};
function selectConcert(){
  if($('motion').value!=='concert'){$('motion').value='concert';$('motion').onchange()}
}
const studio=ConcertView.mountStudio({
  busy:()=>busy,selectConcert,
  preview(look){
    if(!scene&&audio)$('build').onclick();
    if(!scene||scene.mode!=='concert')throw Error('Phân tích nhạc hoặc dùng nhạc thử trước khi so sánh.');
    const image=document.createElement('canvas');image.width=216;image.height=384;
    concertView.draw(scene,Math.min(1.72,scene.endTime),image.getContext('2d'),look,$('ball').value,$('palette').value==='single'?$('key').value:null,$('trail').value==='on');
    return image;
  },
  update:()=>{if(scene?.mode==='concert'&&!busy){clearDownloads();$('audit').textContent='';$('audio-audit').textContent='';draw(Math.min(ending,preRoll+1.72));setStatus('Đã cập nhật hình ảnh. Bấm xuất để lưu phiên bản mới.');}}
});
$('preview-five').onclick=async()=>{
  if(busy||studio.pending)return;
  await studio.ready;
  if(!audio&&$('file').files.length)await $('analyze').onclick();
  if(!audio){setStatus('Chọn nhạc trước khi xem thử.');return}
  if(!scene)$('build').onclick();
  if(!scene)return;
  const controls=[$('preview-start'),$('preview-end'),$('preview-speed')],old=controls.map(c=>c.value);
  controls[0].value=0;controls[1].value=Math.min(5,audio.duration);controls[2].value=1;
  try{await run(false)}finally{controls.forEach((c,i)=>c.value=old[i])}
};
if(referenceProfile?.source?.match(/^Sample[23]\.mp4$/i)){
  $('theme').value=referenceProfile.source[6]==='2'?'mosaic':'stars';
  $('theme').onchange();
}
$('file').addEventListener('change',()=>{studio.music($('file').files[0]?.name||'');$('auto').disabled=!$('file').files.length;$('auto-note').textContent='';});
async function generateOne(){
  if(busy||!$('file').files.length||studio.pending)return;
  $('auto').disabled=true;studio.freeze(true);
  try{
    await studio.ready;
    await $('analyze').onclick();
    if(!audio)return;
    const raw=$('times').value;
    $('auto-note').textContent='Đang chọn giai điệu. Nếu AI quá thời gian, ứng dụng sẽ dùng điểm khởi âm.';
    const timer=setTimeout(()=>cancelPitch?.(Error('AI quá thời gian')),150000);
    try{await $('analyze-ai').onclick()}finally{clearTimeout(timer)}
    if(aiCancelled){$('auto-note').textContent='Đã dừng.';return}
    const useAI=aiNotes.length>0&&aiNotes.length<=eventLimit();
    if(!useAI)$('times').value=raw;
    $('auto-note').textContent=useAI?'Dùng mốc giai điệu AI.':'AI không khả dụng hoặc quá nhiều nốt. Dùng mốc khởi âm.';
    $('build').onclick();
    if(scene&&!$('export').disabled)await $('export').onclick();
  }finally{studio.freeze(false);$('auto').disabled=!$('file').files.length}
};


let batchRunning=false,stopBatch=false;
$('stop-batch').onclick=()=>{stopBatch=true;$('stop-batch').disabled=true};
$('free-batch').onclick=()=>{
  for(const a of $('batch-files').querySelectorAll('a'))URL.revokeObjectURL(a.href);
  $('batch-files').replaceChildren();$('batch').hidden=true;
};
$('auto').onclick=async()=>{
  if(busy||batchRunning||studio.pending)return;
  const files=Array.from($('file').files);
  if(files.length<2)return generateOne();
  batchRunning=true;stopBatch=false;
  $('stop-batch').disabled=false;$('stop-batch').hidden=false;$('free-batch').hidden=true;$('batch').hidden=false;
  let complete=0;
  try{
    for(const [i,file] of files.entries()){
      $('batch-status').textContent='Đang xử lý '+(i+1)+'/'+files.length+' · '+file.name;
      const transfer=new DataTransfer();transfer.items.add(file);$('file').files=transfer.files;
      $('file').dispatchEvent(new Event('change'));
      clearDownloads();
      aiCancelled=false;offlineCancelled=false;
      await generateOne();
      const link=$('download').querySelector('a[download^="music-ball."]'),row=document.createElement('p');
      if(link){
        const ext=link.download.split('.').pop();
        link.download=file.name.replace(/\.[^.]+$/,'')+'.'+ext;link.textContent='Tải '+link.download;
        row.append(link);complete++;
      }else row.textContent=file.name+' · '+$('status').textContent;
      $('batch-files').append(row);
      if(stopBatch||aiCancelled||offlineCancelled)break;
    }
  }finally{
    $('batch-status').textContent='Đã xuất '+complete+'/'+files.length+' bài. Liên kết tải sẽ mất khi đóng trang.';
    $('stop-batch').hidden=true;$('free-batch').hidden=false;batchRunning=false;
  }
};
