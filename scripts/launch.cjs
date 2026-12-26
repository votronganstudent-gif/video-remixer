const {spawn}=require('node:child_process');
const url='http://127.0.0.1:3000/';
async function status(){
  try{
    const res=await fetch(url,{signal:AbortSignal.timeout(1400)});
    return res.ok&&(await res.text()).includes('concert-view.bundle.js')?'ready':'occupied';
  }catch(err){return err.cause?.code==='ECONNREFUSED'?'offline':'occupied'}
}
async function open(){
  let state=await status();
  if(state==='offline'){
    require('../server.js');
    state=await status();
    console.log('Giữ cửa sổ này mở. Bấm Ctrl+C để dừng Music Ball.');
  }
  if(state!=='ready')throw Error('Cổng 3000 đang bận hoặc không phản hồi. Không mở dịch vụ khác.');
  console.log('Music Ball · '+url);
  if(!process.argv.includes('--no-browser')){
    const browser=spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'});
    browser.on('error',()=>console.log('Mở đường dẫn trên trong trình duyệt.'));
    browser.unref();
  }
}
open().catch(err=>{console.error(err.message);process.exit(1)});
