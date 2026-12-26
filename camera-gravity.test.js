const {test}=require('node:test'),assert=require('node:assert/strict'),{projectVector}=require('./webgl-renderer');
test('world gravity projects straight down the screen',()=>{const gravity=projectVector({x:0,y:9.81,z:0});assert.equal(gravity.x,0);assert.ok(gravity.y>0);});
