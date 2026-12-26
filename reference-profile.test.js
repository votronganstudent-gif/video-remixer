const test=require('node:test'),assert=require('node:assert/strict'),P=require('./reference-profile');
function image(ball){const width=100,height=100,data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){let i=(y*width+x)*4,inside=ball&&(x-40)**2+(y-50)**2<25;data[i]=inside?240:90;data[i+1]=inside?180:90;data[i+2]=inside?10:90;data[i+3]=255;}return {width,height,data};}
test('measures a repeated circular candidate and neutral background',()=>{const f=P.frame(image(true)),p=P.profile(Array.from({length:10},()=>f));assert.deepEqual(p.background,[90,90,90]);assert.ok(p.ball);assert.ok(Math.abs(p.ball.x-.4)<.02);assert.ok(Math.abs(p.ball.y-.5)<.02);});
test('does not infer a ball from one frame or count multiple candidates in one frame as corroboration',()=>{const f=P.frame(image(true)),empty=P.frame(image(false));const p=P.profile([f,{...empty,candidates:[...f.candidates,...f.candidates,...f.candidates]},empty,empty,empty,empty,empty,empty,empty,empty]);assert.equal(p.ball,null);});
test('rejects invalid pixel buffers',()=>assert.throws(()=>P.frame({width:10,height:10,data:[]})));

test('requires corroboration for turns and rejects sparse observations',()=>{
 const samples=Array.from({length:32},(_,i)=>({time:i*.05,x:i%2?90:84,y:160,r:9,color:[230,180,10],peak:0}));
 assert.equal(P.infer(samples).contacts.length,0);
 const rules=P.infer(samples,[.35,.85]);
 assert.ok(rules.contacts.length>=2);
 assert.equal(P.infer(samples.map((v,i)=>i%4?null:v)),null);
});
