const $ = id => document.getElementById(id);
const video=$('video'), music=$('music'), canvas=$('output'), ctx=canvas.getContext('2d');
let videoURL, audioURL, anchors, audioContext, audioSource, audioDestination, busy=false;
function status(s){$('status').textContent=s;}
function ready(){ $('analyze').disabled=!(videoURL&&audioURL)||busy; }
function invalidate(){anchors=null;$('preview').disabled=true;$('export').disabled=true;$('download').replaceChildren();}
$('videoFile').onchange=()=>{if(videoURL)URL.revokeObjectURL(videoURL);videoURL=$('videoFile').files[0] ? URL.createObjectURL($('videoFile').files[0]) : null;video.src=videoURL||'';invalidate();ready();};
$('audioFile').onchange=()=>{if(audioURL)URL.revokeObjectURL(audioURL);audioURL=$('audioFile').files[0] ? URL.createObjectURL($('audioFile').files[0]) : null;music.src=audioURL||'';invalidate();ready();};
function metadata(el){return new Promise((resolve,reject)=>{if(el.readyState>=1&&Number.isFinite(el.duration))return resolve();const ok=()=>{cleanup();resolve();}, fail=()=>{cleanup();reject(new Error('Không đọc được tệp media. Hãy thử định dạng khác.'));}, cleanup=()=>{el.removeEventListener('loadedmetadata',ok);el.removeEventListener('error',fail);};el.addEventListener('loadedmetadata',ok);el.addEventListener('error',fail);});}
function seek(el,t){return new Promise((resolve,reject)=>{if(Math.abs(el.currentTime-t)<0.001&&el.readyState>=2)return resolve();const timeout=setTimeout(()=>{cleanup();reject(new Error('Không thể đọc khung hình video.'));},10000);const done=()=>{cleanup();resolve();};function cleanup(){clearTimeout(timeout);el.removeEventListener('seeked',done);}el.addEventListener('seeked',done);el.currentTime=t;});}
async function analyzeAudio(){
  const buffer=await $('audioFile').files[0].arrayBuffer();
  const ac=new AudioContext(); let decoded;
  try{decoded=await ac.decodeAudioData(buffer);}finally{await ac.close();}
  const size=1024, hop=512, data=decoded.getChannelData(0), values=[];let previous=0;
  for(let i=0;i+size<data.length;i+=hop){let sum=0;for(let j=0;j<size;j++)sum+=data[i+j]*data[i+j];const rms=Math.sqrt(sum/size);values.push(Math.max(0,rms-previous));previous=rms;}
  return RemixCore.peaks(values,hop/decoded.sampleRate,0.25,1.8);
}
async function analyzeVideo(){
  const sample=document.createElement('canvas');sample.width=96;sample.height=54;const c=sample.getContext('2d',{willReadFrequently:true});
  const step=Math.max(0.1,video.duration/1200), values=[];let previous;
  video.pause();
  for(let t=0;t<video.duration;t+=step){
    await seek(video,Math.min(t,video.duration-0.001));c.drawImage(video,0,0,sample.width,sample.height);const pixels=c.getImageData(0,0,sample.width,sample.height).data;
    let change=0;if(previous){for(let i=0;i<pixels.length;i+=4)change+=Math.abs(pixels[i]-previous[i])+Math.abs(pixels[i+1]-previous[i+1])+Math.abs(pixels[i+2]-previous[i+2]);}
    values.push(change/(sample.width*sample.height*3*255));previous=pixels;
    $('progress').value=20+70*t/video.duration;
  }
  return RemixCore.peaks(values,step,0.35,1.3);
}
$('analyze').onclick=async()=>{
  busy=true;ready();invalidate();$('progress').value=0;
  try{
    status('Đang đọc tệp và phân tích nhạc…');await Promise.all([metadata(video),metadata(music)]);
    const beats=await analyzeAudio();$('progress').value=20;status('Đang phân tích chuyển động trong video…');
    const events=await analyzeVideo();anchors=RemixCore.makeMap(events,beats,video.duration,music.duration);
    $('progress').value=100;const matched=anchors.length-2;
    $('report').textContent=`Nhịp nổi bật: ${beats.length}\nĐiểm chuyển động ước lượng: ${events.length}\nĐiểm được căn nhịp: ${Math.max(0,matched)}\nThời lượng đầu ra: ${anchors.at(-1).target.toFixed(2)} giây${anchors.at(-1).source<video.duration-0.05?' (đã cắt theo độ dài nhạc)':''}`;
    status(matched>0?'Đã tạo bản dựng. Hãy xem thử trước khi xuất.':'Không tìm được điểm phù hợp; bản dựng sẽ phát theo tốc độ gốc.');$('preview').disabled=false;$('export').disabled=!window.MediaRecorder||!canvas.captureStream;await seek(video,0);
  }catch(e){status('Lỗi: '+e.message);console.error(e);}finally{busy=false;ready();}
};
async function run(record){
  if(!anchors||busy)return;busy=true;ready();$('preview').disabled=true;$('export').disabled=true;$('download').replaceChildren();
  let recorder, stream, chunks=[];
  try{
    video.pause();music.pause();await Promise.all([seek(video,0),seek(music,0)]);
    if(!audioContext){audioContext=new AudioContext();audioSource=audioContext.createMediaElementSource(music);audioDestination=audioContext.createMediaStreamDestination();audioSource.connect(audioDestination);audioSource.connect(audioContext.destination);}
    await audioContext.resume();
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    if(record){
      const videoStream=canvas.captureStream(30);stream=new MediaStream([...videoStream.getVideoTracks(),...audioDestination.stream.getAudioTracks()]);
      const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
      if(!mime)throw new Error('Trình duyệt không hỗ trợ xuất WebM. Hãy thử Chrome hoặc Edge.');
      recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.start();
    }
    status(record?'Đang xuất theo thời gian thực. Vui lòng giữ tab mở…':'Đang xem thử…');
    const end=anchors.at(-1).target;await Promise.all([video.play(),music.play()]);
    await new Promise((resolve,reject)=>{
      let lastBeat=performance.now(),lastTime=music.currentTime;
      function frame(){
        if(music.error||video.error)return reject(new Error('Phát media bị gián đoạn.'));
        if(music.currentTime!==lastTime){lastTime=music.currentTime;lastBeat=performance.now();}
        if(performance.now()-lastBeat>5000)return reject(new Error('Phát nhạc bị gián đoạn.'));
        const t=music.currentTime;ctx.drawImage(video,0,0,canvas.width,canvas.height);$('progress').value=Math.min(100,t/end*100);
        if(t>=end||music.ended||video.ended){resolve();return;}
        let i=1;while(i<anchors.length-1&&t>anchors[i].target)i++;
        const a=anchors[i-1],b=anchors[i];video.playbackRate=(b.source-a.source)/(b.target-a.target);
        const desired=RemixCore.sourceAt(anchors,t);if(Math.abs(video.currentTime-desired)>0.15&&!video.seeking)video.currentTime=desired;
        requestAnimationFrame(frame);
      }frame();
    });
    video.pause();music.pause();video.playbackRate=1;
    if(record){await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop();});const url=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));const a=document.createElement('a');a.href=url;a.download='video-remix.webm';a.textContent='Tải video đã xuất';$('download').append(a);status('Đã xuất xong.');}else status('Đã xem xong.');
  }catch(e){status('Lỗi: '+e.message);console.error(e);if(recorder&&recorder.state!=='inactive')recorder.stop();}
  finally{video.pause();music.pause();video.playbackRate=1;if(stream)stream.getVideoTracks().forEach(t=>t.stop());busy=false;ready();$('preview').disabled=false;$('export').disabled=!window.MediaRecorder||!canvas.captureStream;}
}
$('preview').onclick=()=>run(false);$('export').onclick=()=>run(true);
