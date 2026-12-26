// Continuous collision between a ballistic sphere and an oriented static box.
// The box axes form an orthonormal basis; gravity can point in any direction.
(function(root){
  const finite=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function quadratic(a,b,c){if(Math.abs(a)<1e-14)return Math.abs(b)<1e-14?[]:[-c/b];const d=b*b-4*a*c;if(d<0)return [];const q=Math.sqrt(Math.max(0,d));return [(-b-q)/(2*a),(-b+q)/(2*a)];}
  function sweep(body,gravity,box,duration){
    if(!body||!finite(body.position)||!finite(body.velocity)||!Number.isFinite(body.radius)||body.radius<=0||!finite(gravity)||!box||!finite(box.center)||!finite(box.half)||box.half.some(x=>x<=0)||!Array.isArray(box.axes)||box.axes.length!==3||box.axes.some(a=>!finite(a))||!Number.isFinite(duration)||duration<=0)throw Error('Invalid 3D collision data.');
    for(let i=0;i<3;i++){if(Math.abs(dot(box.axes[i],box.axes[i])-1)>1e-6)throw Error('Trục hộp không chuẩn hóa.');for(let j=0;j<i;j++)if(Math.abs(dot(box.axes[i],box.axes[j]))>1e-6)throw Error('Trục hộp không vuông góc.');}
    const rel=body.position.map((x,i)=>x-box.center[i]),p=box.axes.map(a=>dot(rel,a)),v=box.axes.map(a=>dot(body.velocity,a)),g=box.axes.map(a=>dot(gravity,a)*.5),cuts=[0,duration];
    for(let i=0;i<3;i++)for(const side of [-1,1])for(const t of quadratic(g[i],v[i],p[i]-side*box.half[i]))if(t>1e-10&&t<duration-1e-10)cuts.push(t);cuts.sort((a,b)=>a-b);
    const unique=cuts.filter((x,i)=>!i||x-cuts[i-1]>1e-10),r2=body.radius**2,tolerance=1e-11;
    function trueDistance(t){let sum=0;for(let i=0;i<3;i++){const x=p[i]+v[i]*t+g[i]*t*t,d=Math.max(0,Math.abs(x)-box.half[i]);sum+=d*d;}return sum;}
    function contact(time){const local=p.map((x,i)=>x+v[i]*time+g[i]*time*time),nearest=local.map((x,i)=>Math.max(-box.half[i],Math.min(box.half[i],x))),delta=local.map((x,i)=>x-nearest[i]),magnitude=Math.hypot(...delta);if(magnitude<1e-12)return {time,overlap:true};const normal=[0,0,0],point=[...box.center];for(let i=0;i<3;i++)for(let j=0;j<3;j++){normal[j]+=box.axes[i][j]*delta[i]/magnitude;point[j]+=box.axes[i][j]*nearest[i];}return {time,overlap:false,normal,point};}
    if(trueDistance(0)<r2-tolerance)return {time:0,overlap:true};
    for(let k=1;k<unique.length;k++){
      const L=unique[k-1],H=unique[k],mid=(L+H)/2,c=[-r2,0,0,0,0];
      for(let i=0;i<3;i++){const x=p[i]+v[i]*mid+g[i]*mid*mid;if(Math.abs(x)<=box.half[i])continue;const a=p[i]-Math.sign(x)*box.half[i],b=v[i],d=g[i];c[0]+=a*a;c[1]+=2*a*b;c[2]+=b*b+2*a*d;c[3]+=2*b*d;c[4]+=d*d;}
      const f=t=>((((c[4]*t+c[3])*t+c[2])*t+c[1])*t+c[0]),df=t=>((4*c[4]*t+3*c[3])*t+2*c[2])*t+c[1],partitions=[L,...quadratic(12*c[4],6*c[3],2*c[2]).filter(t=>t>L+1e-10&&t<H-1e-10).sort((a,b)=>a-b),H],stationary=[];
      for(let i=1;i<partitions.length;i++){let lo=partitions[i-1],hi=partitions[i],a=df(lo),b=df(hi);if(Math.abs(a)<1e-11)stationary.push(lo);if(a*b<0){for(let j=0;j<55;j++){const m=(lo+hi)/2,z=df(m);if(a*z<=0){hi=m;b=z;}else{lo=m;a=z;}}stationary.push((lo+hi)/2);}}
      const from=Math.max(L,1e-8),points=[from,...stationary.filter(t=>t>from+1e-10&&t<H-1e-10),H];if(from>=H)continue;
      for(let i=1;i<points.length;i++){let lo=points[i-1],hi=points[i],a=f(lo),b=f(hi);if(a<=tolerance&&lo>1e-8)return contact(lo);if(a>tolerance&&b<=tolerance){if(b>0)return contact(hi);for(let j=0;j<55;j++){const m=(lo+hi)/2,z=f(m);if(z>0)lo=m;else hi=m;}return contact((lo+hi)/2);}}
    }
    return null;
  }
  const api={sweep};if(typeof module!=='undefined')module.exports=api;else root.ObbSweep3D=api;
})(globalThis);
