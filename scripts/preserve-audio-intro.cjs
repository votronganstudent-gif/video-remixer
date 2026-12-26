const fs=require('node:fs'),path='scene-app.js';let app=fs.readFileSync(path,'utf8');function replace(oldText,newText){if(!app.includes(oldText))throw Error('Không tìm thấy đoạn timeline: '+oldText);app=app.replace(oldText,newText);}
replace('startOffset=0,ending=0,busy=false','startOffset=0,ending=0,preRoll=0,busy=false');
replace('startOffset=offsets[0];let times=','startOffset=offsets[0];preRoll=Math.max(0,startOffset-(lead+.6));let times=');
replace('ending=lead+.6+audio.duration-startOffset;','ending=preRoll+lead+.6+audio.duration-startOffset;');
replace('const cut=Math.max(0,startOffset-lead-scene.events[0].time);','const cut=Math.max(0,startOffset-preRoll-lead-scene.events[0].time);');
replace("ctx.fillRect(0,0,w,h);if(!scene)return;\n  let worldTime=","ctx.fillRect(0,0,w,h);if(!scene||t<preRoll)return;t-=preRoll;\n  let worldTime=");
replace('SceneEngine.frameAudit(scene.events,lead),firstScene=lead+scene.events[0].time','SceneEngine.frameAudit(scene.events,lead+preRoll),firstScene=lead+preRoll+scene.events[0].time');
replace('start-recordEpoch+lead+scene.events[0].time+delta','start-recordEpoch+lead+preRoll+scene.events[0].time+delta');
replace('const firstImpact=lead+scene.events[0].time,schedule=SceneEngine.frameSchedule(ending,scene.events.map(e=>lead+e.time),60)','const firstImpact=lead+preRoll+scene.events[0].time,schedule=SceneEngine.frameSchedule(ending,scene.events.map(e=>lead+preRoll+e.time),60)');
replace('OfflineMedia.inspect(result.blob,scene.events.map(e=>lead+e.time))','OfflineMedia.inspect(result.blob,scene.events.map(e=>lead+preRoll+e.time))');
fs.writeFileSync(path,app);
