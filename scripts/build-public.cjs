// Đóng gói toàn bộ ứng dụng thành tệp tĩnh để deploy lên hosting free.
// Chạy: npm run build:public  (cần đã chạy npm run build trước)
const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');
const out=path.join(root,'public');

// index.html là trang cũ (nguyên mẫu 2D). Trên web, "/" phải là app hiện tại.
const files=[
  'app.js','style.css','core.js',
  'demo.html','demo.js','demo-physics.js','physics.js',
  'scene.html','scene-app.js','free3d-scene.js','scene-engine.js','webgl-renderer.js','world-basis.js',
  'reference.html','reference-app.js','reference-profile.js',
  'guided-rail.js','sliding-rail.js','rail-clearance.js',
  'hybrid-motion.js','hybrid-planner.js','prism-collision-3d.js','obb-sweep-3d.js','rigid-sphere-3d.js','scene-audit-3d.js',
  'attack-phase.js','melody-evidence.js','motif-evidence.js','melody-select.js',
  'rail-demo.html','rail-demo.js',
  'concert-space.js','concert.js','concert-view.bundle.js',
  'basic-pitch.worker.js','offline-media.bundle.js'
];
const models={
  'model/model.json':'node_modules/@spotify/basic-pitch/model/model.json',
  'model/group1-shard1of1.bin':'node_modules/@spotify/basic-pitch/model/group1-shard1of1.bin'
};
const assets={'assets/winter-village.png':'assets/winter-village.png','assets/nursery.png':'assets/nursery.png'};

fs.rmSync(out,{recursive:true,force:true});
let copied=0;const missing=[];
function copy(rel,src){
  const from=path.join(root,src),to=path.join(out,rel);
  if(!fs.existsSync(from)){missing.push(src);return;}
  fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.copyFileSync(from,to);copied++;
}
for(const f of files)copy(f,f);
for(const [rel,src] of Object.entries(models))copy(rel,src);
for(const [rel,src] of Object.entries(assets))copy(rel,src);

if(missing.length){
  console.error('Thiếu tệp (hãy chạy "npm run build" trước rồi chạy lại):\n- '+missing.join('\n- '));
  process.exit(1);
}
// "/" và "/index.html" phải là Scene Studio; index.html cũ vẫn ở /legacy.html nếu cần
fs.copyFileSync(path.join(out,'scene.html'),path.join(out,'index.html'));
fs.copyFileSync(path.join(root,'index.html'),path.join(out,'legacy.html'));
// Netlify/Cloudflare Pages đọc _headers: cho phép tải worker/model và cache bundle
const headers=['/*','  Access-Control-Allow-Origin: *','','/basic-pitch.worker.js','  Cache-Control: public, max-age=31536000, immutable','','/concert-view.bundle.js','  Cache-Control: public, max-age=31536000, immutable',''].join('\n');
fs.writeFileSync(path.join(out,'_headers'),headers);
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\n');

console.log(`Đã đóng gói ${copied} tệp vào ${out}`);
console.log('Deploy: kéo thả thư mục public/ lên Netlify Drop, hoặc Cloudflare Pages với thư mục xuất = public.');
