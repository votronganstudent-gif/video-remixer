import {themes,slots} from './director.mjs';

const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[-_]+/g,' ');
const families={
  nursery:'baby room|nursery|phong (?:cua |cho )?(?:em be|be|tre so sinh|tre em)|baby|so sinh|binh sua|luc lac|gau bong|teddy|baby bottle',
  christmas:'giang sinh|noel|christmas|xmas|santa',
  ice:'bang tuyet|tuyet|bang gia|mua dong|winter|ice|snow|frozen',
  candy:'keo|candy|banh|birthday|sinh nhat|wafer|rainbow|cau vong|sac mau|nhieu mau|multicolor',
  forest:'rung|forest|nature|thien nhien|zen',pulse:'edm|techno|dien tu|dance|remix',
  amber:'piano|jazz|acoustic|ho phach|amber',neon:'neon',stars:'sao vang|stars',mosaic:'kham mau|mosaic'
};
const fields={ball:'qua bong|vien bi|ball|marble|bong',keys:'phim nhac|phim cham|phim|keys?|pads?',rail:'duong ray|ray|rails?|tracks?',background:'phong nen|background|nen',lighting:'anh sang|lighting|den chieu'};
const colors={'xanh duong':'#379bff','xanh la':'#49df87',hong:'#ff70ae',do:'#ef2440',vang:'#ffce42',tim:'#ab6dff',cam:'#ff812e',trang:'#ffffff',den:'#19152a',red:'#ef2440',blue:'#379bff',green:'#49df87',pink:'#ff70ae',gold:'#ffd350'};
function match(s,choices){
  return Object.keys(choices).find(k=>new RegExp('\\b(?:'+choices[k]+')\\b').test(s));
}
export function parseBrief(text){
  const plan={parts:{},missed:[]};
  const marker=new RegExp('\\b(?:'+Object.values(fields).join('|')+')\\b','g');
  for(const clause of text.split(/[,.;!\n]+/)){
    const line=fold(clause.trim().replace(/đồ/gi,'vat')).replace(/gau bong/g,'teddy').replace(/do dung/g,'vat dung');
    if(!line)continue;
    const marks=[...line.matchAll(marker)];
    for(let i=-1;i<marks.length;i++){
      const label=marks[i]?.[0],key=label&&match(label,fields);
      const s=line.slice(label?marks[i].index+label.length:0,marks[i+1]?.index).trim();
      if(!s||/^(va|and|voi|with)$/.test(s))continue;
      const family=match(s,families);
      const lighting=/\b(am ap|am|warm|hoang hon)\b/.test(s)?'warm':/\b(lanh|cool|cold)\b/.test(s)?'cool':null;
      if(lighting)plan.lighting=lighting;
      if(!key){
        if(family)plan.theme=family;
        else if(!lighting)plan.missed.push(clause.trim());
      }else if(key==='lighting'){
        if(!lighting)plan.missed.push(label+' '+s);
      }else{
        const color=s.match(/#[a-f0-9]{6}\b/)?.[0]||colors[Object.keys(colors).find(k=>new RegExp('\\b'+k+'\\b').test(s))];
        const style=key==='ball'&&/keo|rainbow|candy|sac mau|nhieu mau|cau vong|multicolor/.test(s)?'rainbow':
          key==='keys'&&family==='nursery'?'toys':key==='rail'&&/banh|wafer|biscuit|cookie/.test(s)?'wafer':null;
        if(style||family||color)plan.parts[key]={family,style,color};
        else plan.missed.push(label+' '+s);
      }
    }
  }
  return plan;
}
export const styles={rainbow:'Kẹo cầu vồng',toys:'Bình sữa, gấu và lục lạc',wafer:'Que bánh quế'};
export function applyBrief(look,plan,variants,locks){
  if(!plan)return look;
  look.lighting=plan.lighting;
  for(const [key,{family,style,color}] of Object.entries(plan.parts)){
    if(locks[key]||variants[key])continue;
    const part=look[key];
    if(family){part.family=family;part.colors=themes[family].slice(1)}
    if(style)part.style=style;
    if(color){
      part.colors=part.colors.slice();
      part.colors[key==='rail'?1:key==='background'?4:0]=color;
      if(!style){
        part.style='solid';
        if(key!=='background'&&['neon','stars','mosaic'].includes(part.family))part.family='candy';
      }
    }
  }
  return look;
}
export function describeBrief(plan,locks,assets){
  const labels=plan.theme?[themes[plan.theme][0]]:[];
  for(const [k,p] of Object.entries(plan.parts)){
    labels.push(slots[k]+' · '+(assets[k]?'giữ ảnh':locks[k]?'giữ khóa':styles[p.style]||p.color||themes[p.family]?.[0]));
  }
  if(plan.lighting)labels.push(plan.lighting==='warm'?'Ánh sáng ấm':'Ánh sáng lạnh');
  return (labels.length?labels.join(' / '):'Chưa áp dụng thay đổi')+
    (plan.missed.length?' — Chưa hiểu “'+plan.missed.join('”, “')+'”.':'');
}
