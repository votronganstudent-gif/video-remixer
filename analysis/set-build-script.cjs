const fs=require('fs');let p=JSON.parse(fs.readFileSync('package.json','utf8'));p.scripts.build='node scripts/build-audio.cjs';fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n');
