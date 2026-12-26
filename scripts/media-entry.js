import {Output,Mp4OutputFormat,MP4,WebMOutputFormat,BufferTarget,CanvasSource,AudioBufferSource,Quality,canEncodeVideo,canEncodeAudio,Input,BlobSource,WEBM,EncodedPacketSink} from 'mediabunny';
async function encode({canvas,render,audio,sourceOffset,firstImpact,duration,fps=60,format="webm",frameTimes=null,onProgress=()=>{},isCancelled=()=>false}){
  if(!window.VideoEncoder||!window.AudioEncoder)throw Error('Trình duyệt không hỗ trợ WebCodecs.');
  const mp4=format==='mp4',bitrate=canvas.width>800?14000000:6000000;
  const vopts={width:canvas.width,height:canvas.height,bitrate,frameRate:fps};
  const videoCodec=mp4?(await canEncodeVideo('avc',vopts)?'avc':null):await canEncodeVideo('vp9',vopts)?'vp9':await canEncodeVideo('vp8',vopts)?'vp8':null;
  const audioCodec=mp4?'aac':'opus';
  if(!videoCodec||!await canEncodeAudio(audioCodec,{sampleRate:audio.sampleRate,numberOfChannels:audio.numberOfChannels,bitrate:160000}))throw Error(mp4?'Máy này thiếu bộ mã H.264 hoặc AAC. Chọn WebM để xuất.':'Trình duyệt không hỗ trợ mã hóa VP8/VP9 và Opus.');
  const target=new BufferTarget(),output=new Output({format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target}),video=new CanvasSource(canvas,{codec:videoCodec,quality:new Quality({bitrate})}),sound=new AudioBufferSource({codec:audioCodec,quality:new Quality({bitrate:160000})});
  output.addVideoTrack(video);output.addAudioTrack(sound);const timestamps=frameTimes||Array.from({length:Math.ceil(duration*fps)},(_,i)=>i/fps),frames=timestamps.length,totalDuration=frameTimes?duration:frames/fps,sr=audio.sampleRate;if(!frames||timestamps[0]!==0||timestamps.some((t,i)=>!Number.isFinite(t)||t<0||t>=totalDuration||(i>0&&t<=timestamps[i-1])))throw Error('Lịch khung hình không hợp lệ.');
  const copy=new AudioBuffer({numberOfChannels:audio.numberOfChannels,length:Math.ceil(totalDuration*sr),sampleRate:sr});const srcStart=Math.round(sourceOffset*sr),destStart=Math.round(firstImpact*sr);
  for(let c=0;c<audio.numberOfChannels;c++){const src=audio.getChannelData(c),dst=copy.getChannelData(c),end=Math.min(src.length,srcStart+dst.length-destStart);if(end>srcStart)dst.set(src.subarray(srcStart,end),destStart);}
  let audioTask,audioFailure=null;try{
    await output.start();audioTask=(async()=>{await sound.add(copy);sound.close();})();audioTask.catch(err=>{audioFailure=err;});
    for(let i=0;i<frames;i++){if(audioFailure)throw audioFailure;if(isCancelled())throw Error('Đã hủy xuất.');const timestamp=timestamps[i],next=i+1<frames?timestamps[i+1]:totalDuration;render(timestamp);await video.add(timestamp,next-timestamp);if(i%30===0){onProgress(i/frames);await new Promise(r=>setTimeout(r,0));}}
    video.close();await audioTask;if(isCancelled())throw Error('Đã hủy xuất.');onProgress(1);await output.finalize();
  }catch(err){try{await output.cancel();}catch{}if(audioTask)await audioTask.catch(()=>{});throw err;}
  return {blob:new Blob([target.buffer],{type:mp4?'video/mp4':'video/webm'}),frames,fps,firstImpact,sourceOffset,totalDuration};
}
async function inspect(blob,eventTimes){
  const input=new Input({source:new BlobSource(blob),formats:[WEBM,MP4]});try{const track=await input.getPrimaryVideoTrack();if(!track)throw Error('Tệp không có video.');const packets=[];for await(const p of new EncodedPacketSink(track).packets(undefined,undefined,{metadataOnly:true}))packets.push(p.timestamp);packets.sort((a,b)=>a-b);if(!packets.length)throw Error('Không đọc được khung video.');let maxGap=0;for(let i=1;i<packets.length;i++)maxGap=Math.max(maxGap,packets[i]-packets[i-1]);const rows=eventTimes.map((time,index)=>{let lo=0,hi=packets.length;while(lo<hi){let m=(lo+hi)>>1;if(packets[m]<time)lo=m+1;else hi=m;}let a=packets[Math.max(0,lo-1)],b=packets[Math.min(packets.length-1,lo)],nearest=Math.abs(a-time)<=Math.abs(b-time)?a:b;return {index,time,frameTime:nearest,delta:nearest-time};});return {frameCount:packets.length,maxGap,rows,maxAbsDelta:rows.length?Math.max(...rows.map(r=>Math.abs(r.delta))):0};}finally{input.dispose();}
}
window.OfflineMedia={encode,inspect};

