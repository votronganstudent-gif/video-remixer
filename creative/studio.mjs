import {parseBrief,applyBrief,describeBrief,styles} from './brief.mjs';
import {importShape} from './geometry.mjs';
import {library} from './library.mjs';
import {themes,slots,signature,palette,resolve} from './director.mjs';
import {canvas,cover,nursery,village,ready,pattern} from './art.mjs';
const $=id=>document.getElementById(id);
const ids=Object.keys(slots), allowed=['image/png','image/jpeg','image/webp'];
async function readImage(file,key){
  if(!allowed.includes(file.type)||file.size>20*1024*1024)throw Error('Chọn JPG, PNG hoặc WebP tối đa 20 MB.');
  const source=await createImageBitmap(file);
  try{
    if(!source.width||!source.height||source.width*source.height>50000000)throw Error('Ảnh quá lớn. Dùng ảnh dưới 50 megapixel.');
    const k=Math.min(1,(key==='background'?2160:1024)/Math.max(source.width,source.height));
    const image=canvas(Math.max(1,Math.round(source.width*k)),Math.max(1,Math.round(source.height*k)));
    image.getContext('2d').drawImage(source,0,0,image.width,image.height);
    const thumb=canvas(48),g=thumb.getContext('2d');g.drawImage(image,0,0,48,48);
    return {image,colors:palette(g.getImageData(0,0,48,48).data),name:file.name};
  }finally{source.close()}
}
const validTheme=id=>Object.hasOwn(themes,id);
function validateLock(v){
  return v&&validTheme(v.family)&&Number.isSafeInteger(v.seed)&&Array.isArray(v.colors)&&v.colors.length===6&&v.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c));
}
export function mountStudio({update,busy,selectConcert,preview}){
  const field=$('studio'),theme=$('theme'),seed=$('seed'),notice=$('studio-status');
  let shapes={},brief=null,source='';
  function setBrief(text){
    source=text;$('prompt').value=text;brief=text?parseBrief(text):null;
  }
  function compose(num,choices){
    return applyBrief(resolve(theme.value,music,num,choices,locks,assets.inspiration?.colors),brief,choices,locks);
  }
  let music=signature(''),assets={},locks={},variants={},look,pending=false;
  function describe(message){notice.textContent=message}
  function drawCard(k){
    const node=$('thumb-'+k),g=node.getContext('2d'),img=assets[k]?.image;
    g.clearRect(0,0,180,100);
    if(img)cover(g,img,180,100);
    else if(k==='inspiration'){
      look.keys.colors.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*30,0,30,100)});
    }else{
      const part=look[k],p=part.colors;
      const bg=g.createLinearGradient(0,0,180,100);bg.addColorStop(0,p[4]);bg.addColorStop(1,p[5]);g.fillStyle=bg;g.fillRect(0,0,180,100);
      if(k==='background'&&part.style!=='solid'&&part.family==='christmas'&&village.naturalWidth)g.drawImage(village,0,village.height*.56,village.width,village.height*.44,0,0,180,100);
      if(k==='background'&&part.style!=='solid'&&part.family==='nursery'&&nursery.naturalWidth)g.drawImage(nursery,0,nursery.height*.59,nursery.width,nursery.height*.41,0,0,180,100);
      if(k==='rail'){
        for(let i=0;i<2;i++){g.beginPath();g.moveTo(12,35+i*14);g.quadraticCurveTo(97,125+i*14,167,11+i*14);g.lineWidth=6;g.strokeStyle=part.style==='wafer'?g.createPattern(pattern(part,k),'repeat'):p[1];g.stroke()}
      }
      if(k==='keys'||k==='ball'){
        const legacy=['mosaic','neon','stars'].includes(part.family);
        g.save();g.translate(90,50);g.rotate(-.24);g.beginPath();
        if(k==='ball')g.arc(0,0,39,0,Math.PI*2);else g.roundRect(-53,-26,106,52,6);
        g.clip();g.fillStyle=p[0];g.fillRect(-60,-50,120,100);
        if(!legacy)g.drawImage(pattern(part,k),-58,-43,116,86);
        const shine=g.createRadialGradient(-15,-20,0,0,0,48);
        shine.addColorStop(0,'#ffffffba');shine.addColorStop(.35,'#ffffff00');shine.addColorStop(1,'#0407158a');
        g.fillStyle=shine;g.fillRect(-60,-50,120,100);g.restore();
      }
    }
    $('label-'+k).textContent=assets[k]?.name||(k==='inspiration'?'Bảng màu tự động':(look[k].style==='solid'?look[k].colors[k==='background'?4:k==='rail'?1:0]:styles[look[k].style])||themes[look[k].family][0]);
    $('remove-'+k).hidden=!assets[k];
    if(k!=='inspiration'){
      $('lock-'+k).textContent=locks[k]?'Mở khóa':'Khóa';
      $('lock-'+k).setAttribute('aria-pressed',String(!!locks[k]));
      $('mix-'+k).disabled=!!(locks[k]||assets[k]);
    }
  }
  function refresh(redraw=true){
    $('alt-grid').replaceChildren();
    const n=Number(seed.value)>>>0;
    look=compose(n,variants);
    $('brief-result').textContent=brief?describeBrief(brief,locks,assets):'';
    look.inspired=!!assets.inspiration;
    look.shapes=shapes;
    $('shape-names').textContent=Object.keys(shapes).map(k=>slots[k]+' · '+shapes[k].name).join(' / ');
    $('clear-shape').hidden=!Object.keys(shapes).length;
    look.images=Object.fromEntries(Object.entries(assets).map(([k,a])=>[k,a.image]));
    $('selection').textContent=themes[look.id][0]+(theme.value==='auto'?' · '+music.reason:' · đã chọn');
    for(const k of ids)drawCard(k);
    if(redraw)update();
  }
  async function transact(fn){
    if(busy()||pending)return;
    pending=true;field.disabled=true;
    try{await fn();refresh()}catch(e){describe('Không áp dụng được. '+e.message)}
    finally{pending=false;field.disabled=false}
  }
  for(const k of ids){
    const card=document.createElement('div');card.className='object-card';
    card.innerHTML='<label>'+slots[k]+'<canvas width="180" height="100" id="thumb-'+k+'"></canvas><span id="label-'+k+'"></span><input id="image-'+k+'" type="file" accept="image/jpeg,image/png,image/webp"><b>Chọn ảnh</b></label><div class="actions">'+
      (k==='inspiration'?'':'<button id="lock-'+k+'">Khóa</button><button id="mix-'+k+'">Đổi</button>')+
      '<button id="remove-'+k+'" hidden>Xóa ảnh</button></div>';
    $('objects').append(card);
    const apply=file=>transact(async()=>{
      const data=await readImage(file,k);
      assets[k]=data;
      selectConcert();
      describe(k==='inspiration'?'Đã lấy bảng màu từ ảnh chủ đề.':'Đã dùng ảnh cho '+slots[k].toLowerCase()+'. Ảnh tải lên được giữ khi đổi mẫu.');
    });
    $('image-'+k).onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)return apply(file)};
    card.ondragover=e=>e.preventDefault();
    card.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])apply(e.dataTransfer.files[0])};
    $('remove-'+k).onclick=()=>{delete assets[k];refresh();describe('Đã bỏ ảnh '+slots[k].toLowerCase()+'.')};
    if(k==='inspiration')continue;
    $('lock-'+k).onclick=()=>{if(locks[k])delete locks[k];else locks[k]=look[k];refresh(false)};
    $('mix-'+k).onclick=()=>{
      let v=variants[k]||0;
      do{variants[k]=++v}while(resolve(theme.value,music,look.seed,variants)[k].family===look[k].family);
      refresh();
    };
  }
  function setShapes(next){
    for(const k of Object.keys(shapes))if(next[k]!==shapes[k])shapes[k].geometry.dispose();
    shapes=next;
  }
  for(const k of ['ball','keys']){
    $('shape-'+k).onchange=e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      return transact(async()=>{
        if(file.size>8388608)throw Error('Mô hình tối đa 8 MB.');
        const bytes=await file.arrayBuffer(),geometry=await importShape(bytes,k);
        const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(file)});
        setShapes({...shapes,[k]:{geometry,name:file.name,url}});
        selectConcert();describe('Đã nạp lưới 3D cho '+slots[k].toLowerCase()+'.');
      });
    };
  }
  $('clear-shape').onclick=()=>{setShapes({});refresh()};
  seed.onchange=()=>{seed.value=String(Number(seed.value)>>>0);refresh()};
  $('shuffle').onclick=()=>{
    seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);
    for(const k of ids.slice(0,4))if(!locks[k]&&!assets[k])variants[k]=(variants[k]||0)+1;
    refresh();describe('Đã phối lại các đối tượng chưa khóa.');
  };
  $('reset-look').onclick=()=>{setBrief('');variants={};locks={};assets={};setShapes({});theme.value='auto';seed.value='24';$('trail').value='off';$('ball').value='#dc1706';$('palette').value='multi';selectConcert();refresh();describe('Đã quay lại chế độ tự động.')};
  function pack(){
    const data={version:1,description:source,theme:theme.value,seed:look.seed,variants,locks,assets:{},shapes:{},controls:Object.fromEntries(["trail","ball","key","palette"].map(k=>[k,$(k).value]))};
    for(const [k,{url,name}] of Object.entries(shapes))data.shapes[k]={url,name};
    for(const [key,a] of Object.entries(assets))data.assets[key]={name:a.name,url:a.image.toDataURL('image/png')};
    return data;
  }
  $('save-look').onclick=()=>{
    const data=pack();
    const a=document.createElement('a');a.download='music-ball-'+look.id+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    describe('Tệp JSON chứa cả ảnh tùy chỉnh. Chế độ tự động chọn lại chủ đề theo bài nhạc.');
  };
  $('open-look').onchange=e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    return transact(()=>restore(file));
  };
  async function restore(file){
      if(file.size>80000000)throw Error('Tệp chủ đề quá lớn.');
      const data=JSON.parse(await file.text()),next={},nextLocks={},nextVariants={};
      if(data.version!==1||!(data.theme==='auto'||validTheme(data.theme))||!Number.isSafeInteger(data.seed))throw Error('Sai định dạng chủ đề.');
      for(const k of ids){
        const a=data.assets?.[k],v=data.variants?.[k],lock=data.locks?.[k];
        if(lock){if(!validateLock(lock))throw Error('Dữ liệu khóa không hợp lệ.');nextLocks[k]=lock}
        if(Number.isInteger(v))nextVariants[k]=v>>>0;
        if(!a)continue;
        if(typeof a.url!=='string'||!/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(a.url))throw Error('Chỉ nhận ảnh PNG nhúng.');
        const bytes=Uint8Array.from(atob(a.url.split(',')[1]),c=>c.charCodeAt(0));
        next[k]=await readImage(new File([bytes],String(a.name),{type:'image/png'}),k);
      }
      const models={};
      for(const k of ['ball','keys']){
        if(!data.shapes?.[k])continue;
        const {url,name}=data.shapes[k],bytes=Uint8Array.from(atob(url),c=>c.charCodeAt(0));
        models[k]={name:String(name),url,geometry:await importShape(bytes.buffer,k)};
      }
      for(const k of ['ball','key','trail','palette']){
        const value=data.controls?.[k];
        if(!value)continue;
        if(k==='ball'||k==='key'){if(/^#[a-f0-9]{6}$/i.test(value))$(k).value=value}
        else if(Array.from($(k).options).some(o=>o.value===value))$(k).value=value;
      }
      setShapes(models);setBrief(typeof data.description==='string'?data.description.slice(0,1500):'');
      assets=next;variants=nextVariants;locks=nextLocks;theme.value=data.theme;seed.value=String(data.seed>>>0);
      selectConcert();describe('Đã mở cấu hình và ảnh.');
  }
  async function list(){
    const keys=await library('list');
    $('library-list').replaceChildren(...keys.map(k=>new Option(k,k)));
    $('load-local').disabled=$('delete-local').disabled=!keys.length;
  }
  list().catch(()=>describe('Trình duyệt chặn thư viện. Bạn vẫn có thể lưu tệp JSON.'));
  $('store-local').onclick=()=>transact(async()=>{
    const name=$('library-name').value.trim();
    if(!name)throw Error('Hãy nhập tên bộ ảnh.');
    if(await library('get',name))throw Error('Tên đã tồn tại. Chọn tên khác để giữ bản cũ.');
    await library('put',name,new Blob([JSON.stringify(pack())]));
    await list();$('library-list').value=name;describe('Đã lưu trong trình duyệt này.');
  });
  $('load-local').onclick=()=>transact(async()=>restore(await library('get',$('library-list').value)));
  $('delete-local').onclick=()=>transact(async()=>{
    const name=$('library-list').value;
    if(confirm('Xóa bộ '+name+' trong thư viện trình duyệt?')){await library('delete',name);await list();describe('Đã xóa bộ ảnh đã chọn.')}
  });
  $('apply-prompt').onclick=()=>{
    const text=$('prompt').value.trim(),p=parseBrief(text);
    const summary=describeBrief(p,locks,assets);
    if(text&&!p.theme&&!p.lighting&&!Object.keys(p.parts).length){
      $('brief-result').textContent=summary;describe(summary);return;
    }
    if(p.theme)theme.value=p.theme;
    setBrief(text);variants={};selectConcert();refresh();
    describe(text?summary:'Đã bỏ mô tả.');
  };
  $('alternates').onclick=async()=>{
    if(busy()||pending)return;
    try{
      selectConcert();
      await ready;
      const box=$('alt-grid');box.replaceChildren();
      const options=[look.seed,(look.seed+1)>>>0,(look.seed+2)>>>0];
      for(const [i,num] of options.entries()){
        const choices=i?{...variants,ball:i,keys:i+1,rail:i+2}:variants;
        const candidate={...look,...compose(num,choices)};
        const image=preview(candidate);
        const button=document.createElement('button');
        button.append(image,document.createTextNode(i?'Phối '+(i+1):'Hiện tại'));
        button.onclick=()=>{variants={...choices};seed.value=String(num);refresh()};
        box.append(button);
      }
      describe('Chọn một khung để áp dụng. Các ảnh tải lên và đối tượng khóa được giữ nguyên.');
    }catch(e){describe(e.message)}
  };
  refresh(false);ready.then(()=>{if(!busy())refresh()});
  return {
    ready,get look(){return look},get pending(){return pending},
    music(name,mono,sr){music=signature(name,mono,sr);refresh(false)},
    select(){setBrief('');variants={};refresh()},
    freeze(value){field.disabled=value||pending}
  };
}
