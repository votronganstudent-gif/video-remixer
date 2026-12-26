import {test} from 'node:test';
import assert from 'node:assert/strict';
import {signature,random,resolve,palette,themes} from './director.mjs';
import {importShape} from './geometry.mjs';
const christmas=signature('We Wish You A Merry Christmas.mp3');
test('Music tags are resolved locally, independent of accents and separators',()=>{
  assert.equal(christmas.theme,'christmas');
  for(const [name,id] of [['Giáng_sinh.mp3','christmas'],['Happy Birthday','candy'],['NHẠC ĐIỆN TỬ','pulse'],['Băng tuyết','ice'],['Rừng','forest'],['piano','amber']])assert.equal(signature(name).theme,id);
});
test('Unnamed tracks use audio, explicit choice has priority',()=>{
  assert.notEqual(signature('a',new Float32Array(400),400).theme,signature('a',new Float32Array(400).fill(.5),400).theme);
  assert.equal(resolve('forest',christmas,7).id,'forest');
});
test('Changing a single object keeps the other slots and the music intact',()=>{
  const a=resolve('auto',christmas,24),b=resolve('auto',christmas,24,{rail:2});
  assert.deepEqual(a.ball,b.ball);assert.deepEqual(a.keys,b.keys);
  assert.deepEqual(a.background,b.background);assert.notDeepEqual(a.rail,b.rail);
  assert.deepEqual(resolve('pulse',christmas,49,{}, {keys:a.keys}).keys,a.keys);
});
test('Seed replay reproduces texture and snow choices',()=>{
  const a=random(1707),b=random(1707);for(let i=0;i<400;i++)assert.equal(a(),b());
  for(const d of Object.keys(themes))assert.equal(resolve(d,christmas,43).ball.colors.length,6);
});
test('Image palette ignores transparent pixels and supplies all six colors',()=>{
  const c=palette(new Uint8ClampedArray([0,0,255,0,210,0,0,255]));
  assert.equal(c.length,6);assert.equal(c[0].slice(3,5),c[0].slice(5,7));
  assert.throws(()=>palette(new Uint8ClampedArray([0,0,0,0])));
});
test('Local model input rejects external buffers before calling the loader',async()=>{
  const file={asset:{version:'2.0'},meshes:[{}],buffers:[{uri:'other.bin'}]};
  await assert.rejects(importShape(new TextEncoder().encode(JSON.stringify(file)).buffer,'ball'),/nhúng/);
});

import {parseBrief,applyBrief} from './brief.mjs';
test('A mixed Vietnamese and English brief controls separate materials and lighting',()=>{
  const p=parseBrief('Tạo video chủ đề baby room. Quả bóng là viên kẹo đủ sắc màu, phím nhạc giống đồ dùng sơ sinh, ray bằng que bánh ngọt, ánh sáng ấm áp.');
  assert.deepEqual(p.missed,[]);
  const look=applyBrief(resolve(p.theme,christmas,24),p,{},{});
  assert.deepEqual([look.background.family,look.ball.style,look.keys.style,look.rail.style,look.lighting],['nursery','rainbow','toys','wafer','warm']);
});
test('Parts work without a named theme, respect locks and report unknown clauses',()=>{
  const p=parseBrief('Bóng màu tím, ray màu vàng, phím đồ chơi lạ, ánh sáng lạnh');
  assert.equal(p.theme,undefined);
  assert.equal(p.missed.length,1);
  const locks={ball:resolve('ice',christmas,24).ball};
  const look=applyBrief(resolve('auto',christmas,24,{},locks),p,{},locks);
  assert.equal(look.ball.colors[0],themes.ice[1]);
  assert.equal(look.rail.colors[1],'#ffce42');
  assert.equal(look.lighting,'cool');
});
