/* Underground works for the same Verve street. The north inspection pit
 * exposes a transverse cut through the installed mains. No second scene.
 * Pipe stations and slopes use the city-services survey, not target-photo
 * proportions. All masses are game estimates for stationary components. */
globalThis.VerveSection=(()=>{
 const P=globalThis.VerveWorksPlan,{mains,branches}=P.utilities;
 const buried=new Set(['pipe','water','duct','storm','flange','gasket','nut','inside']);
 const tau=2*Math.PI,segments=32,range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const lerp=(x,y,t)=>x+(y-x)*t;
 const ns=p=>p.a[0]===p.b[0];
 function axisY(p,t){
  const i=ns(p)?2:0;return lerp(p.a[1],p.b[1],(t-p.a[i])/(p.b[i]-p.a[i]));
 }
 const finish={water:'water',storm:'storm',sanitary:'pipe',power:'duct'};
 // The north tie-in stubs are buried behind the cut limit. A port is a
 // surveyed interface, not a second simulation or a claim of city service.
 const ports=mains.map(p=>({
  id:p.from,service:p.service,point:p.a,axisAtLimit:[p.a[0],axisY(p,P.bounds.z0),P.bounds.z0],
  radius:p.radius,wall:p.wall,owner:p.id==='storm'?null:'CITY_SERVICES',flow:p.flow
 }));
 const paint={soil:0x986443,fill:0xb5875e,stone:0x74675a,gravel:0xb29d7d,
  binder:0x4c4743,course:0x373638,concrete:0xb2a99c,sand:0xcbac7c,
  pipe:0x505458,inside:0x272528,water:0x225786,duct:0xb46a2d,storm:0x978c7b,
  flange:0x426287,gasket:0x222123,nut:0xb5aca0,plate:0x89654a,brace:0x675547};
 // Deterministic periodic grain with embedded angular stones and undercuts.
 // The same metric texture follows the cut face and the exposed course.
 let cache;
 function aggregate(size,spacing,wear){
  const data=new Uint8Array(size*size*4);
  let state=17371;
  function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  const pixels=new Float32Array(size*size);
  for(let i=0;i<pixels.length;i++){
   const x=i%size,z=Math.floor(i/size);
   const s=Math.sin(x*tau/size*2+Math.sin(z*tau/size*4));
   pixels[i]=159+22*s+29*Math.sin(z*tau/size*3+s)+wear*(rand()-.5);
  }
  for(let i=0;i<(size/spacing)**2*2;i++){
   const x=Math.floor(rand()*size),z=Math.floor(rand()*size);
   const rx=spacing*(.16+.64*rand()**1.32),rz=rx*(.36+.8*rand()),skew=rand()-.5;
   const value=84+rand()*144,cut=.52+.42*rand(),cant=.27+.47*rand();
   for(let v=-Math.ceil(rz);v<=rz;v++)for(let u=-Math.ceil(2*rx);u<=2*rx;u++){
    const a=(u+v*skew)/rx,c=v/rz;
    const r=Math.max(Math.abs(a)*.89,Math.abs(c),Math.abs(a*cant+c*cut),Math.abs(c*.74-a*.59));
    if(r>1||r+rand()*.19>1.07)continue;
    const k=((z+v+size)%size)*size+(x+u+size)%size;
    const broken=value+v*3+(rand()-.44)*62-85*Math.max(0,r-.65);
    pixels[k]=.28*pixels[k]+.72*broken;
   }
  }
  for(let i=0;i<pixels.length;i++){
   const v=Math.max(0,Math.min(255,pixels[i]));
   const fleck=(rand()-.5)*Math.min(33,v,255-v);
   data.set([v+fleck,v,v-fleck,255],i*4);
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
 }
 function materials(){
  if(cache)return cache;
  const fine=aggregate(256,1.8,90),medium=aggregate(256,5,75),coarse=aggregate(256,11,80);
  cache={};
  for(const [id,hex] of Object.entries(paint)){
   const metal=['nut','brace','plate','flange','pipe','water'].includes(id);
   const map=id==='stone'||id==='soil'?coarse:['gravel','fill','binder','plate'].includes(id)?medium:fine;
   const color=new THREE.Color(hex).convertSRGBToLinear();
   const mat=new THREE.MeshStandardMaterial({color,map,bumpMap:map,
    roughness:P.materials[id]?.roughness??(metal?.64:.91),metalness:metal?.39:0,
    bumpScale:metal?.0013:map===coarse?.018:map===medium?.008:.003,side:THREE.DoubleSide});
   cache[id]=typeof makeWet==='function'&&!buried.has(id)?makeWet(mat,{wet:.71,tint:true}):mat;
  }
  return cache;
 }
 // Only a section or exposed trench needs native-earth detail. Keep the
 // exact survey planes and vary strata continuously across face boundaries.
 // The earth grain is an original material, not a picture of the section.
 let soilFinish;
 function exposedEarth(){
  if(soilFinish)return soilFinish;
  const fallback=materials().soil;
  if(typeof TLD==='undefined'||typeof makeWet!=='function')return fallback;
  const ready={value:0};
  const map=TLD.load('tex/verve/native-earth.png',()=>{ready.value=1;});
  map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;
  map.generateMipmaps=true;map.anisotropy=8;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  const m=makeWet(new THREE.MeshStandardMaterial({
   color:0xffffff,roughness:.974,side:THREE.DoubleSide,
   map:fallback.map,bumpMap:map,bumpScale:.016
  }),{wet:.27});
  m.name='Verve exposed clay';
  const compose=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'verve-cut-earth-v1';
  m.onBeforeCompile=shader=>{
   compose.call(m,shader);
   shader.uniforms.nativeEarth={value:map};
   shader.uniforms.nativeReady=ready;
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform sampler2D nativeEarth;uniform float nativeReady;')
    .replace('#include <map_fragment>',`#include <map_fragment>
    vec2 bedUV=vUv;
    float depth=max(.0,-vWP.y);
    float beddingNoise=vnoise(vWP.xz*vec2(.42,.51)+depth*.37);
    float beddingBand=fbm2(vec2(dot(vWP.xz,vec2(.25,.17)),vWP.y*1.8)+.37*beddingNoise);
    vec3 clayA=texture2D(nativeEarth,bedUV).rgb;
    vec3 clayB=texture2D(nativeEarth,bedUV*vec2(-.61,.83)+vec2(.38,.63)).rgb;
    vec3 clay=mix(clayA,clayB,.14+.48*beddingNoise);
    vec3 faceTint=mix(vec3(1.,.899,.816),vec3(.42,.51,.60),smoothstep(.14,7.14,depth));
    float compaction=.78+.39*beddingNoise+.63*(beddingBand-.50);
    vec3 clayColor=pow(max(clay,vec3(.01)),vec3(2.30))*faceTint*compaction;
    float rubble=smoothstep(.61,.74,beddingBand)*smoothstep(.45,.74,diffuseColor.r);
    clayColor+=vec3(.094,.083,.069)*rubble*(1.-.50*smoothstep(.5,1.8,depth));
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.37,.206,.104),clayColor,nativeReady);`);
  };
  return soilFinish=m;
 }
 function sides(ctx,key,a,b,contact=null){
  // At the exact pipe apex a vertical Cannon ray can fall between two
  // separately extruded facets. Bridge only the innermost 4% of each
  // neighbouring facet with a single chord (max sag 0.185 mm at R=.24).
  const crown=a.length/4;
  const rim=(loop,i,t)=>loop[i].map((v,k)=>lerp(v,loop[i+t][k],.04));
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length,face=[a[i],a[j],b[j],b[i]];
   ctx.draw(key,face);
   if(contact===null||i>=a.length/2)continue;
   if(i===crown)ctx.support([rim(a,i,-1),rim(a,i,1),rim(b,i,1),rim(b,i,-1)],true,contact);
   ctx.support([i===crown?rim(a,i,1):a[i],j===crown?rim(a,j,-1):a[j],
    j===crown?rim(b,j,-1):b[j],i===crown?rim(b,i,1):b[i]],true,contact);
  }
 }
 function ring(p,t,r,n=segments){
  const y=axisY(p,t);
  return range(n,i=>{
   const angle=tau*i/n,a=r*Math.cos(angle),b=r*Math.sin(angle);
   return ns(p)?[p.a[0]+a,y+b,t]:[t,y+b,p.a[2]+a];
  });
 }
 function vertical(ctx,key,x0,l0,h0,x1,l1,h1,z){
  if(h0-l0<1e-8&&h1-l1<1e-8)return;
  const pts=[[x0,l0,z],[x0,h0,z],[x1,h1,z],[x1,l1,z]];
  if(h0-l0<1e-8)pts.shift();
  else if(h1-l1<1e-8)pts.pop();
  ctx.draw(key,pts);
 }
 // At the limit of open works, retain the earth around each pipe stub,
 // rather than drawing an opaque wall across its bore.
 function retain(ctx,a,b,level){
  const north=a[2]===P.bounds.z0&&b[2]===P.bounds.z0;
  const edge=a[0]===b[0]&&(a[0]===P.bounds.x0||a[0]===P.bounds.x1);
  if(!ctx.done('utilities')||ctx.done('backfill')||!(north||edge))return false;
  const i=north?0:2,j=2-i,t=a[j],l=Math.min(a[i],b[i]),r=Math.max(a[i],b[i]);
  const run=(north?mains:branches).find(p=>(north||p.b[0]===t)&&
   l<p.a[i]+p.radius&&r>p.a[i]-p.radius);
  if(!run)return false;
  const y=axisY(run,t),h=ring(run,t,run.radius).slice(0,17).reverse();
  function emit(u,v,bottom,top){
   if(v-u<1e-8)return;
   const point=(q,k)=>north?[q,k,t]:[t,k,q];
   const face=[point(u,bottom(u)),point(u,top(u)),point(v,top(v)),point(v,bottom(v))];
   if(face[1][1]-face[0][1]<1e-7)face.shift();
   if(face.at(-2)[1]-face.at(-1)[1]<1e-7)face.pop();
   if(face.length>=3)ctx.draw('soil',face);
  }
  const low=q=>lerp(a[1],b[1],(q-a[i])/(b[i]-a[i]));
  emit(l,Math.min(r,h[0][i]),low,()=>level);
  emit(Math.max(l,h.at(-1)[i]),r,low,()=>level);
  for(let k=1;k<h.length;k++){
   const u=h[k-1][i],v=h[k][i],left=Math.max(l,u),right=Math.min(r,v);
   const high=q=>lerp(h[k-1][1],h[k][1],(q-u)/(v-u));
   emit(left,right,low,q=>2*y-high(q));emit(left,right,high,()=>level);
  }
  return true;
 }
 function cutFace(ctx){
  const {start:z,done}=ctx,{x0,x1,z0}=P.bounds,y=P.sectionFloor;
  const floor=[[x0,y,z0],[x0,y,z],[x1,y,z],[x1,y,z0]];
  ctx.draw('soil',floor);ctx.support(floor,false,y-.12);
  ctx.part('inspection-floor','soil',(x1-x0)*(z-z0)*.12);
  vertical(ctx,'soil',x0,y,0,x1,y,0,z0);
  for(const x of [x0,x1])ctx.draw('soil',[[x,y,z0],[x,0,z0],[x,0,z],[x,y,z]]);
  const breaks=new Set(P.widths);
  if(done('trench'))for(const p of mains){
   breaks.add(p.a[0]-p.trenchWidth/2);breaks.add(p.a[0]+p.trenchWidth/2);
   if(done('backfill'))for(const pt of ring(p,z,p.radius).slice(0,17))breaks.add(pt[0]);
  }
  const stations=[...breaks].sort((a,b)=>a-b);
  for(let i=1;i<stations.length;i++){
   const l=stations[i-1],r=stations[i],x=(l+r)/2;
   const a=P.column(lerp(l,x,1e-7),z,ctx.stage),b=P.column(lerp(r,x,1e-7),z,ctx.stage);
   const pipe=mains.find(p=>Math.abs(x-p.a[0])<p.radius);
   for(let k=0;k<a.length;k++){
    const A=a[k],B=b[k];
    const key=A.id==='wearing'?'course':A.material;
    if(A.id==='backfill'&&pipe){
     const lift=s=>Math.sqrt(Math.max(0,pipe.radius**2-(s-pipe.a[0])**2));
     const y=axisY(pipe,z);
     vertical(ctx,key,l,A.bottom,y-lift(l),r,B.bottom,y-lift(r),z);
     vertical(ctx,key,l,y+lift(l),A.top,r,y+lift(r),B.top,z);
    }else vertical(ctx,key,l,A.bottom,A.top,r,B.bottom,B.top,z);
   }
  }
 }

 // Matching open ends use the same 32 bearings as the chamber penetrations.
 // The rim is in a world-station plane, including on sloping runs.
 function barrel(ctx,p,l,r,capStart=false,capEnd=false,external=false){
  if(r<=l)return;
  const key=finish[p.service],inside=p.radius-p.wall;
  const a=ring(p,l,p.radius),b=ring(p,r,p.radius);
  const capped=ns(p)&&r===p.b[2];
  const c=ring(p,l,inside),d=ring(p,capped?r-p.wall:r,inside);
  const contact=external||ctx.done('backfill')?null:Math.min(axisY(p,l),axisY(p,r))-.001;
  sides(ctx,key,a,b,contact);sides(ctx,'inside',c,d);
  if(capStart)sides(ctx,key,a,c);
  if(capped){
   ctx.draw('inside',d);ctx.draw(key,b);
  }else if(capEnd)sides(ctx,key,b,d);
 }
 // Hollow saddle. The branch connects on a curved line, obtained from
 // x²+(offset+fall*x)²=mainR² at each azimuth. No disk seals off a tee.
 function tee(ctx,p,branch,sign,z,gap){
  const key=finish[p.service];
  const bottom=axisY(p,z)-.025;
  function skin(type,face){
   ctx.draw(type,face);
   if(type===key&&!ctx.done('backfill')&&face.every(a=>a[1]>=axisY(p,a[2])-.005))
    ctx.support(face,true,bottom);
  }
  if(!branch){
   for(const radius of [p.radius,p.radius-p.wall]){
    const a=ring(p,z-gap,radius),b=ring(p,z+gap,radius);
    for(let i=0;i<segments;i++){
     if(Math.sign(Math.cos(tau*(i+.5)/segments))!==sign)continue;
     const j=(i+1)%segments;
     skin(radius===p.radius?key:'inside',[a[i],a[j],b[j],b[i]]);
    }
   }
   return;
  }
  const end=p.a[0]+sign*(p.radius+.025);
  for(const inner of [false,true]){
   const R=p.radius-(inner?p.wall:0),r=branch.radius-(inner?branch.wall:0);
   const fall=(branch.b[1]-branch.a[1])/Math.abs(branch.b[0]-branch.a[0]);
   const bore=range(segments,k=>{
    const t=tau*k/segments,Z=z+r*Math.cos(t),dy=r*Math.sin(t)+branch.a[1]-axisY(p,Z);
    const d=(Math.sqrt((1+fall*fall)*R*R-dy*dy)-dy*fall)/(1+fall*fall);
    return [p.a[0]+sign*d,branch.a[1]+d*fall+r*Math.sin(t),Z];
   });
   const type=inner?'inside':key;
   const neck=ring(branch,end,r);
   for(let i=0;i<segments;i++){
    const j=(i+1)%segments;
    skin(type,[bore[i],bore[j],neck[j]]);skin(type,[bore[i],neck[j],neck[i]]);
   }
   function perimeter(k){
    const q=((k+4)%32)/8,b=Math.floor(q),f=q-b;
    const shift=b===0?1:b===1?1-2*f:b===2?-1:2*f-1;
    const theta=Math.PI/2*(b===0?2*f-1:b===1?1:b===2?1-2*f:-1);
    return [p.a[0]+sign*R*Math.cos(theta),axisY(p,z+shift*gap)+R*Math.sin(theta),z+shift*gap];
   }
   for(let i=0;i<segments;i++){
    const j=(i+1)%segments,a=perimeter(i),b=perimeter(i+1);
    const mid=perimeter(i+.5);
    skin(type,[bore[i],a,mid]);skin(type,[bore[i],mid,b]);
    skin(type,[bore[i],b,bore[j]]);
   }
  }
 }
 // Raised sockets and flanges. The pressure joint has two annular plates,
 // an inset rubber gasket and six-sided heads seated against drilled faces.
 function collar(ctx,p,z,bolted){
  const R=p.radius,outer=R+(bolted?.058:.028),half=bolted?.038:.061;
  const key=bolted?'flange':finish[p.service];
  const start=z-half,end=z+half,n=bolted?10:0,hole=.009;
  const centers=range(n,i=>[(R+.033)*Math.cos(tau*i/n),(R+.033)*Math.sin(tau*i/n)]);
  function fastener(t,center,r){
   return range(6,i=>[p.a[0]+center[0]+Math.cos(tau*i/6)*r,axisY(p,t)+center[1]+Math.sin(tau*i/6)*r,t]);
  }
  const diameterAt=t=>ring(p,t,outer);
  function face(t){
   const rim=diameterAt(t),inside=ring(p,t,R);
   if(!bolted){sides(ctx,key,rim,inside);return;}
   const flat=a=>a.map(([x,y])=>new THREE.Vector2(x,y));
   const holes=[inside,...centers.map(c=>fastener(t,c,hole))];
   const points=[...rim,...holes.flat()];
   for(const tri of THREE.ShapeUtils.triangulateShape(flat(rim),holes.map(flat)))
    ctx.draw(key,tri.map(i=>points[i]));
  }
  face(start);face(end);
  const support=ctx.done('backfill')?null:axisY(p,z)-.003;
  if(bolted){
   sides(ctx,key,diameterAt(start),diameterAt(z-.003),support);
   sides(ctx,'gasket',diameterAt(z-.003),diameterAt(z+.003),support);
   sides(ctx,key,diameterAt(z+.003),diameterAt(end),support);
   for(const c of centers){
    sides(ctx,'nut',fastener(start,c,hole),fastener(end,c,hole));
    for(const side of [-1,1]){
     const t=z+side*half,head=fastener(t+side*.012,c,.015);
     sides(ctx,'nut',fastener(t,c,.015),head);ctx.draw('nut',head);
    }
   }
  }else sides(ctx,key,diameterAt(start),diameterAt(end),support);
  const volume=Math.PI*(outer**2-R**2)*half*2;
  const bolt=n*2.598076211*hole**2*half*2;
  const id=p.id+'-socket-'+z;
  const gasket=bolted?(volume-bolt)*.006/(half*2):0;
  ctx.part(id,'steel',volume-bolt-gasket,{z,outer,start,end});
  if(gasket)ctx.part(id+'-gasket','gasket',gasket);
  if(bolted)ctx.part(id+'-studs','steel',bolt+2*n*2.598076211*.015**2*.012,{count:n});
  ctx.displaced+=volume;
 }
 const joints=[];
 for(const p of mains)for(const z of [333,339,344,349.1,353,359,364,369]){
  if(p.service==='storm'&&Math.abs(z-367.6)<1)continue;
  const bolts=p.service==='water'&&z===349.1;
  const half=bolts?.038:.061;
  joints.push({p,z,bolts,l:p.a[0]-p.trenchWidth/2,r:p.a[0]+p.trenchWidth/2,
   a:z-half,b:z+half,depth:bolts?.058:.028});
 }
 function services(ctx){
  for(const p of mains){
   const link=branches.filter(b=>b.from===p.id&&b.a[2]>ctx.start);
   const events=[...new Set(link.map(b=>b.a[2]))].map(z=>({z,gap:p.radius+.04}));
   if(p.id==='sanitary')events.push({z:P.cover.z,gap:P.cover.chamber.outerRadius,shaft:true});
   const stop=p.b[2];
   let cursor=ctx.start,opening=true,run=stop-cursor;
   if(!ctx.cut&&p.a[2]<cursor){
    const port=ports.find(q=>q.service===p.service);
    barrel(ctx,p,p.a[2],cursor,true,false,true);
    ctx.part(p.from,p.material,Math.PI*(p.radius**2-(p.radius-p.wall)**2)*(cursor-p.a[2]),
     {port,external:true});
    opening=false;
   }
   for(const {z,gap,shaft} of events.sort((a,b)=>a.z-b.z)){
    barrel(ctx,p,cursor,z-gap,opening,false);
    if(shaft)run-=gap*2;
    else for(const sign of [-1,1]){
     const b=link.find(b=>b.a[2]===z&&Math.sign(b.b[0]-b.a[0])===sign);
     tee(ctx,p,b,sign,z,gap);
    }
    cursor=z+gap;opening=false;
   }
   barrel(ctx,p,cursor,stop,opening,true);
   ctx.part(p.to,p.material,Math.PI*(p.radius-p.wall)**2*p.wall);
   const volume=Math.PI*run;
   ctx.part(p.id,p.material,volume*(p.radius**2-(p.radius-p.wall)**2),{from:p.from,to:p.to,length:run});
   ctx.displaced+=volume*p.radius**2;
   for(const b of link){
    const sign=Math.sign(b.b[0]-b.a[0]);
    const neck=p.a[0]+sign*(p.radius+.025);
    const inlet=P.drains.find(d=>d.id===b.to);
    const end=b.b[0]-sign*(inlet?inlet.sump.width/2:0);
    barrel(ctx,b,Math.min(neck,end),Math.max(neck,end),sign<0&&!inlet,sign>0&&!inlet);
    const length=Math.abs(end-p.a[0])-p.radius;
    ctx.part(b.id,b.material,Math.PI*(b.radius**2-(b.radius-b.wall)**2)*length,{from:b.from,to:b.to,length});
    ctx.displaced+=Math.PI*b.radius**2*length;
   }
  }
  for(const j of joints)if(j.z>=ctx.start)collar(ctx,j.p,j.z,j.bolts);
 }

 // Temporary shields are placed between successive side branches. Separate
 // walers and telescoping spreaders leave the pipe clear below them.
 function shoring(ctx){
  function box(key,l,r,a,b,n,s){
   const foot=[[l,a,n],[l,a,s],[r,a,s],[r,a,n]],top=foot.map(([x,,z])=>[x,b,z]);
   sides(ctx,key,foot,top);ctx.draw(key,top);ctx.draw(key,foot);
   ctx.support(top,true,a);
   return (r-l)*(b-a)*(s-n);
  }
  function strut(l,r,y,z,radius){
   const end=x=>range(12,i=>[x,y+radius*Math.sin(tau*i/12),z+radius*Math.cos(tau*i/12)]);
   sides(ctx,'brace',end(l),end(r),y-radius);
   return Math.PI*radius**2*(r-l);
  }
  for(const p of mains){
   const x=p.a[0],w=p.trenchWidth/2,l=x-w,r=x+w;
   let volume=0;
   for(const [n,s] of [[328.12,331.8],[331.82,335.6],[335.62,340.24],[340.96,345.64],
     [346.36,349.64],[350.36,353.64],[356.7,360],[360.02,363.6],[363.62,367.24],[367.96,369.9]]){
    if(n<ctx.start)continue;
    const floor=Math.max(axisY(p,n),axisY(p,s))-p.radius+.15;
    const top=-.51;
    for(const sign of [-1,1]){
     const edge=x+sign*w;
     const start=edge-(sign===1?.015:0);
     volume+=box('plate',start,start+.015,floor,top,n,s);
    }
    for(const y of [-.89,...(floor< -3.6?[-3.35]:[])]){
     volume+=box('brace',l+.015,l+.072,y-.082,y+.082,n,s);
     volume+=box('brace',r-.072,r-.015,y-.082,y+.082,n,s);
     for(const z of [n+.16,s-.16]){
      volume+=strut(l+.072,x-.06,y,z,.036);
      volume+=strut(x-.06,x+.06,y,z,.051);
      volume+=strut(x+.06,r-.072,y,z,.036);
     }
    }
   }
   if(volume)ctx.part('shoring-'+p.id,'steel',volume,{temporary:true});
  }
 }
 return {cutFace,materials,exposedEarth,services,shoring,buried,joints,ports,retain};
})();
