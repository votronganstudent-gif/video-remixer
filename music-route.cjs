const F=require('./free3d-scene'),c=require('fs').readFileSync('output/music-ball-melody-inferred.csv','utf8').trim().split('\n').slice(1).map(x=>+x.split(',')[0]);for(const profile of require('./analysis/routes.json')){
 const times=c.map(t=>t-c[0]+.6),s=F.build(times,{rules:profile.rules,endTime:.6+54.508854-c[0]});
 console.log(profile.source,s.variant,s.maxSpeed,s.rails.length,s.findings.length,s.findings.slice(0,2),s.rules.drop,s.rules.half,s.rules.railGap);
 if(s.findings.length||s.rails.length<2)process.exitCode=1;
}