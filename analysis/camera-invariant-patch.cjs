const fs=require('fs');let f='webgl-renderer.js',s=fs.readFileSync(f,'utf8');s=s.replace('(function(root){\nfunction makeRenderer',`(function(root){
const VIEW_X=[.866,0,.5],VIEW_Y=[-.25,.866,.433];
function projectVector(v){return {x:VIEW_X[0]*v.x+VIEW_X[1]*v.y+VIEW_X[2]*v.z,y:VIEW_Y[0]*v.x+VIEW_Y[1]*v.y+VIEW_Y[2]*v.z};}
function makeRenderer`);
s=s.replace('float px=size.x*.50+130.0*(q.x*.866+q.z*.5);float py=size.y*.45+130.0*(-q.x*.25+q.y*.866+q.z*.433);', 'float px=size.x*.50+130.0*(q.x*${VIEW_X[0]}+q.y*${VIEW_X[1]}.0+q.z*${VIEW_X[2]});float py=size.y*.45+130.0*(q.x*${VIEW_Y[0]}+q.y*${VIEW_Y[1]}+q.z*${VIEW_Y[2]});');s=s.replace('root.WebGLScene={makeRenderer};',"root.WebGLScene={makeRenderer,projectVector};if(typeof module!=='undefined')module.exports={projectVector};");fs.writeFileSync(f,s);
