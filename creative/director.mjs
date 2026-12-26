export const themes={
  nursery:['Phòng em bé','#ff789c','#ffd071','#56dad6','#fff5db','#7ea39f','#2d424f'],
  christmas:['Giáng sinh','#dc122e','#ffda79','#008e68','#fff2d5','#083a40','#031321'],
  ice:['Băng tuyết','#58beff','#acfaff','#8072ff','#eaffff','#245883','#0d1535'],
  candy:['Kẹo ngọt','#fa4382','#ffe19c','#41e6cb','#f3b8ff','#703366','#291433'],
  pulse:['Điện tử','#98f3ff','#ff467e','#675aff','#16fce3','#162962','#070824'],
  forest:['Rừng ngọc','#4bf4b2','#ffd382','#269da2','#cbff85','#124e48','#061a23'],
  amber:['Hổ phách','#ff8c37','#ffd783','#bd6275','#fff7be','#653241','#180f23'],
  neon:['Neon cơ khí','#dc1706','#ff5eda','#43feea','#eaff47','#664944','#190f15'],
  stars:['Sao vàng','#ffd900','#83dff0','#baff50','#ffab42','#927861','#364e56'],
  mosaic:['Khảm màu','#f2ffff','#68ccfa','#e456d6','#adff3b','#393241','#0d0b12']
};
export const slots={ball:'Quả bóng',keys:'Phím nhạc',rail:'Ray đôi',background:'Phông nền',inspiration:'Ảnh chủ đề'};
export function random(seed){
  let a=seed>>>0;
  return ()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296};
}
export function signature(name,samples,rate){
  const title=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[_-]+/g,' ');
  let sum=0,changes=0,previous=0,n=0;
  if(samples)for(let i=0;i<samples.length;i+=Math.max(1,Math.floor(rate/8000))){
    const x=samples[i];sum+=x*x;changes+=Math.abs(x-previous);previous=x;n++;
  }
  const energy=n?Math.sqrt(sum/n):0,brightness=n?changes/n/Math.max(.001,energy):0;
  for(const [theme,pattern] of [
    ['christmas',/christmas|xmas|x mas|noel|giang sinh|jingle bells|santa claus|silent night/],
    ['ice',/winter|snow|tuyet|frozen/],['candy',/keo ngot|candy|birthday|sinh nhat|kids/],
    ['forest',/rung|forest|nature|zen|relax|thien/],['pulse',/dien tu|edm|techno|dance|remix/],['amber',/ho phach|piano|jazz|acoustic/]
  ])if(pattern.test(title))return {theme,energy,brightness,reason:'theo tên bản nhạc'};
  return {theme:energy>.19?'pulse':brightness>.42?'candy':energy>.09?'amber':'forest',energy,brightness,reason:n?'theo năng lượng và độ biến thiên âm thanh':'tạm chọn trước khi phân tích'};
}
export function resolve(theme,music,seed,variants={},locks={},colors){
  const id=theme==='auto'?music.theme:theme;
  const result={id,seed,energy:music.energy};
  for(const [i,k] of ['ball','keys','rail','background'].entries()){
    const v=variants[k]||0;
    const family=v?['christmas','ice','candy','pulse','forest','amber'][(v+seed+i)%6]:id;
    result[k]=locks[k]||{family,seed:(seed+v*101+i*701)>>>0,colors:colors||themes[family].slice(1)};
  }
  return result;
}
export function palette(pixels){
  const bins=new Map();
  for(let i=0;i<pixels.length;i+=4){
    const [r,g,b,a]=pixels.slice(i,i+4);if(a<100)continue;
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const v=bins.get(key)||[0,0,0,0];v[0]+=r;v[1]+=g;v[2]+=b;v[3]++;bins.set(key,v);
  }
  const sorted=[...bins.values()].sort((a,b)=>b[3]-a[3]).map(c=>c.slice(0,3).map(x=>Math.round(x/c[3])));
  if(!sorted.length)throw Error('Ảnh chủ đề hoàn toàn trong suốt.');
  const distinct=[];
  for(const c of sorted)if(distinct.every(d=>Math.hypot(...d.map((x,i)=>x-c[i]))>64))distinct.push(c);
  const tone=(c,mix,scale=1)=>'#'+c.map(x=>Math.round((x*(1-mix)+255*mix)*scale).toString(16).padStart(2,'0')).join('');
  return [0,1,2,3].map(i=>tone(distinct[i%distinct.length],[.14,.35,.08,.5][i])).concat(tone(sorted[0],.08,.47),tone(sorted[0],.02,.13));
}
