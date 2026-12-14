/* One serviced road. All coordinates are in the survey datum. Earth and
 * pavement share interfaces: emit one visible boundary per exposed solid,
 * retaining internal contacts as measured volumes, never stacked planes.
 * A preview owns its build for the lifetime of one district document. */
globalThis.VerveRoadbed=(()=>{
 const S=globalThis.VerveWorksPlan,B=S.bounds,EPS=1e-8;
 const cutStation=351.25;
 const sorted=a=>[...new Set(a.map(x=>+x.toFixed(8)))].sort((a,b)=>a-b);
 const pair=(a,f)=>a.slice(1).forEach((v,i)=>f(a[i],v));
 const mean=a=>a.reduce((n,p)=>n+p,0)/a.length;
 const area=poly=>Math.abs(poly.slice(2).reduce((sum,[x,z],i)=>{
  const [a,b]=poly[0],[u,v]=poly[i+1];
  return sum+(u-a)*(z-b)-(v-b)*(x-a);
 },0))*.5;
 // Split a convex face without losing the original transition diagonal.
 function halves(poly,sign){
  const l=[],r=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=sign(...a),v=sign(...b);
   if(u<EPS)l.push(a);
   if(u>-EPS)r.push(a);
   if((u<-EPS&&v>EPS)||(u>EPS&&v<-EPS)){
    const p=a.map((x,j)=>x+(b[j]-x)*u/(u-v));
    l.push(p);r.push(p);
   }
  }
  return [l,r].filter(p=>p.length>=3&&area(p)>EPS);
 }
 const bracket=(axis,x)=>{
  const k=axis.findIndex(v=>x<v);
  return [axis[k-1],axis[k]];
 };
 function cells(xs,zs,visit){
  pair(xs,(l,r)=>pair(zs,(a,b)=>{
   const quad=[[l,a],[l,b],[r,b],[r,a]];
   if(a>=336&&b<=342||a>=362&&b<=368){
    const [x0,x1]=bracket(S.widths,(l+r)/2),[z0,z1]=bracket(S.stations,(a+b)/2);
    for(const poly of halves(quad,(x,z)=>(x-x0)/(x1-x0)-(z-z0)/(z1-z0)))visit(poly);
   }else visit(quad);
  }));
 }
 const {x:cx,z:cz,chamber}=S.cover,R=chamber.outerRadius;
 const circle=Array.from({length:64},(_,k)=>{
  const t=k*Math.PI/32;return [cx+R*Math.cos(t),cz+R*Math.sin(t)];
 });
 // The shaft matches the ironwork polygon, including the four cardinal
 // vertices. Use its bounding square only as a partition, never as a hole.
 function shaftRing(visit){
  for(let i=0;i<64;i++){
   const a=circle[i],b=circle[(i+1)%64];
   function border([x,z]){
    const k=R/Math.max(Math.abs(x-cx),Math.abs(z-cz));
    return [cx+(x-cx)*k,cz+(z-cz)*k];
   }
   const outer=[a,b,border(b),border(a)].filter((p,j,arr)=>
    j<2||Math.hypot(p[0]-arr[3-j][0],p[1]-arr[3-j][1])>EPS);
   visit(outer);
  }
 }
 const inSquare=(x,z)=>Math.abs(x-cx)<R&&Math.abs(z-cz)<R;
 const inside=(x,z,d,r)=>Math.abs(x-d.x)<r.width/2&&Math.abs(z-d.z)<r.length/2;
 const grateAt=(x,z)=>S.drains.find(d=>inside(x,z,d,d.frame));
 const sumpAt=(x,z)=>S.drains.find(d=>inside(x,z,d,d.sump));
 const center=poly=>[mean(poly.map(p=>p[0])),mean(poly.map(p=>p[1]))];
 function partition(detail,apertures,start,visit,slots=false,recess=false,patches=[]){
  const X=[...S.widths],Z=[...S.stations,start];
  for(const q of patches){X.push(q.x0,q.x1);Z.push(q.z0,q.z1);}
  if(detail){
   for(const p of [...S.utilities.mains,...S.utilities.branches]){
    const ns=p.a[0]===p.b[0],h=p.trenchWidth/2;
    if(ns){X.push(p.a[0]-h,p.a[0]+h);Z.push(p.b[2]);}
    else{X.push(p.a[0],p.b[0]);Z.push(p.a[2]-h,p.a[2]+h);}
   }
  }
  if(slots)for(const joint of globalThis.VerveSection.joints)Z.push(joint.a,joint.b);
  if(apertures||detail){
   X.push(cx-R,cx+R);Z.push(cz-R,cz+R);
   for(const d of S.drains)for(const q of detail||recess?[d.sump,d.frame]:[d.frame]){
    X.push(d.x-q.width/2,d.x+q.width/2);Z.push(d.z-q.length/2,d.z+q.length/2);
   }
  }
  cells(sorted(X),sorted(Z.filter(z=>z>=start)),poly=>{
   const [x,z]=center(poly);
   if((apertures||detail)&&inSquare(x,z))return;
   if(patches.some(q=>x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1))return;
   visit(poly);
  });
  if(apertures||detail){
   shaftRing(visit);
   if(detail)visit(circle,true);
  }
 }

 // Build independent metrics from prismatic columns. Displace fill by
 // chamber envelopes, and by the outside pipe barrel, not just pipe metal.
 function quantities(ctx){
  const {done:has,part,start}=ctx;
  const volumes={};
  function add(id,material,v){
   const q=volumes[id]??={material,volume:0};q.volume+=v;
  }
  partition(has('trench'),false,start,(poly,shaft=false)=>{
   const [x,z]=center(poly),a=area(poly),inlet=sumpAt(x,z);
   const stack=S.column(x,z,ctx.stage);
   const occupied=has('utilities')&&(shaft||inlet);
   const aperture=shaft||grateAt(x,z);
   for(const c of stack){
    let depth=c.top-c.bottom;
    if(occupied&&!['native','bedding'].includes(c.id)){
     depth=aperture?0:Math.max(0,c.top-Math.max(c.bottom,inlet.sump.top));
    }
    if(depth>0)add(c.id,c.material,a*depth);
   }
  });
  for(const [id,q] of Object.entries(volumes)){
   if(id==='backfill')q.volume-=ctx.displaced;
   part(id,q.material,q.volume);
  }
 }
 // Each lift starts on one shared interface. Preserve that real boundary
 // with the model for measurement even though its bearing side is occluded.
 // The release mesh only draws the outer shell. The trench envelope is
 // sampled separately because a narrow branching cut needs a finer grid.
 function contacts(ctx){
  if(!ctx.done('bedding'))return;
  partition(true,true,ctx.start,(poly,shaft)=>{
   const [x,z]=center(poly),cut=S.beds(x,z)[0];
   if(!cut)return;
   const p=ctx.pipes.get(cut.id);
   const i=p&&p.a[0]===p.b[0]?2:0;
   const slope=p?(p.b[1]-p.a[1])/(p.b[i]-p.a[i]):0;
   function bedFace(level){
    return poly.map(([u,v])=>[u,level+slope*(i===2?v-z:u-x),v]);
   }
   ctx.draw('bearing:bedding',bedFace(cut.bottom));
   if(ctx.done('backfill')&&!shaft&&!sumpAt(x,z))ctx.draw('bearing:backfill',bedFace(cut.top));
  });
  if(!ctx.done('subgrade'))return;
  partition(false,true,ctx.start,(poly,shaft)=>{
   const [x,z]=center(poly);
   if(shaft||grateAt(x,z))return;
   const h=S.surface(x,z),sump=sumpAt(x,z);
   for(const row of S.column(x,z,ctx.stage)){
    if(!['subgrade','subbase','base','binder','wearing','edge'].includes(row.id))continue;
    if(sump&&row.top<=sump.sump.top)continue;
    ctx.draw('bearing:'+row.id,poly.map(([u,v])=>{
     const depth=S.surface(u,v)+row.bottom-h;
     return [u,sump?Math.max(depth,sump.sump.top):depth,v];
    }));
   }
  },false,true);
 }
 function build(stage='markings',options={}){
  const names=S.stages.map(s=>s.id),index=names.indexOf(stage);
  if(index<0)throw RangeError('Unknown Verve stage '+stage);
  if(options.cutZ!=null&&options.cutZ!==cutStation)throw RangeError('Section station must be '+cutStation);
  const done=s=>index>=names.indexOf(s);
  const start=options.cutZ??B.z0,cut=start>B.z0;
  const excavated=done('trench')&&!done('backfill');
  const group=new THREE.Group();group.name='Verve / '+stage+(cut?' / section':'');
  const parts=[],tiles=[],buffers=new Map(),contactTiles=new Map();
  const paving=globalThis.VervePaving.materials();
  const mats=globalThis.VerveSection.materials();
  const materials={...mats,asphalt:paving.asphalt,gutter:paving.gutter};
  function part(id,material,volume,extra={}){
   const p={id,material,volume,kg:S.massKg(material,volume),...extra};parts.push(p);return p;
  }
  // Bake only exposed faces into shared material batches. UVs are metric,
  // using the dominant face projection so vertical cut edges never smear.
  function draw(key,face){
   const [a,b,c]=face;
   const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
   const n=u.map((_,i)=>Math.abs(u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]));
   if(Math.max(...n)<1e-11)return;
   const axis=n.indexOf(Math.max(...n));
   if(!buffers.has(key))buffers.set(key,{pos:[],uv:[],idx:[]});
   const {pos,uv,idx}=buffers.get(key),base=pos.length/3;
   const scale=key==='asphalt'?7:key==='gutter'?2.7:key==='soil'?1.88:1;
   for(const [x,y,z] of face){
    pos.push(x,y,z);
    uv.push((axis===0?z:x)/scale,(axis===1?-z:y)/scale);
   }
   for(let i=2;i<face.length;i++)idx.push(base,base+i-1,base+i);
  }
  function support(points,concrete=false,bottom=S.sectionFloor){
   const [a,b,c]=points,ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
   if(Math.abs(ny)<1e-9)return;
   if(ny<0)points=points.slice().reverse();
   const key=(concrete?'c':'r')+bottom;
   let tile=contactTiles.get(key);
   if(!tile){
    tile=newTerrain(concrete);tile.bottom=bottom;tile.verve=true;
    contactTiles.set(key,tile);tiles.push(tile);
   }
   for(const [x,y,z] of points){
    if(y<=bottom)throw Error('Invalid Verve support depth');
    tile.x0=Math.min(x,tile.x0);tile.x1=Math.max(x,tile.x1);
    tile.z0=Math.min(z,tile.z0);tile.z1=Math.max(z,tile.z1);
   }
   tile.faces.push(points);
  }
  const ctx={stage,start,cut,done,group,parts,part,draw,support,displaced:0};
  const section=globalThis.VerveSection;
  // Evaluate a boundary on its owning face. Sampling a point directly on
  // a shared trench edge can instead return the adjacent (deeper) service.
  const pipes=ctx.pipes=new Map([...S.utilities.mains,...S.utilities.branches].map(p=>[p.id,p]));
  function bearing(u,v){
   if(!excavated)return null;
   const bed=S.beds(u,v)[0];
   if(!bed)return null;
   const pipe=pipes.get(bed.id);
   const recess=done('bedding')&&section.joints.find(j=>j.p===pipe&&j.a<v&&v<j.b);
   return {pipe,y:done('bedding')?bed.top-(recess?.depth||0):bed.bottom};
  }
  function local(x,z,u,v){
   const bed=bearing(u,v);
   if(bed){
    const p=bed.pipe;
    if(!p)return bed.y;
    const i=p.a[0]===p.b[0]?2:0;
    return bed.y+(i===2?z-v:x-u)*(p.b[1]-p.a[1])/(p.b[i]-p.a[i]);
   }
   return S.surface(x,z)+S.height(u,v,stage)-S.surface(u,v);
  }
  const surfaceFaces=[];
  function emit(poly,shaft=false){
   const [u,v]=center(poly);
   if(done('utilities')&&(shaft||grateAt(u,v)))return;
   const gutter=u<248.45||u>263.55;
   const row=S.column(u,v,stage).at(-1);
   let key=row.id==='edge'?'gutter':row.material;
   const points=poly.map(([x,z])=>[x,local(x,z,u,v),z]);
   if(done('utilities')&&sumpAt(u,v)&&points[0][1]<=-.09)return;
   if(shaft){
    for(let i=0;i<points.length;i++)draw(key,[[u,row.top,v],points[i],points[(i+1)%points.length]]);
   }else draw(key,points);
   support(points,gutter&&done('edge'));
   surfaceFaces.push({poly,points,key});
  }
  partition(excavated,done('utilities'),start,emit,excavated&&done('bedding'),!done('wearing'),options.patches);
  // Line exposed earth cuts, including variable-depth crossings. Matching
  // higher sides own the wall. Never fill an ironwork bore with a road tile.
  for(const {poly,points,key} of surfaceFaces)for(let i=0;i<poly.length;i++){
   const j=(i+1)%poly.length,[x,z]=poly[i],[X,Z]=poly[j];
   const a=points[i],b=points[j],u=(x+X)/2,v=(z+Z)/2;
   if(cut&&Math.abs(v-start)<EPS)continue;
   const [c,d]=center(poly),length=Math.hypot(X-x,Z-z);
   const side=Math.sign((X-x)*(d-z)-(Z-z)*(c-x));
   let l=u+side*(Z-z)/length*.00001,r=v-side*(X-x)/length*.00001;
   if(l<B.x0||l>B.x1||r<B.z0||r>B.z1){
    if((a[1]+b[1])/2<-.00001){
     const level=Math.max(a[1],b[1])<-.12?-.12:0;
     if(level<0)draw('binder',[[x,0,z],[X,0,Z],[X,level,Z],[x,level,z]]);
     if(!section.retain(ctx,a,b,level))draw('soil',[[x,level,z],[X,level,Z],b,a]);
    }else if(r<B.z0||r>B.z1){
     // The intersection's visual asphalt in main.js is 9 mm below its
     // driving plane. Close the exposed end of the wearing course against
     // that sheet. No extra support or overlapping layer on the crossing.
     draw(key,[b,a,[x,-.009,z],[X,-.009,Z]]);
    }
    continue;
   }
   if(Math.hypot(l-cx,r-cz)<=R+.00001){
    // Distinguish a short chord of the 64-sided shaft from a straight
    // trench edge that just kisses the shaft at its midpoint. On a tangent
    // the usual midpoint probe would select the chamber at every station.
    const chord=Math.abs(Math.hypot(x-cx,z-cz)-R)<EPS&&
     Math.abs(Math.hypot(X-cx,Z-cz)-R)<EPS;
    if(done('utilities')&&chord)continue;
    if(!chord&&length>R*.25){l+=(X-x)*.25;r+=(Z-z)*.25;}
   }
   const hole=done('utilities')&&grateAt(l,r);
   if(hole&&done('frames'))continue;
   const adjacent=done('utilities')&&sumpAt(l,r);
   const left=hole?-.09:local(x,z,l,r),right=hole?-.09:local(X,Z,l,r);
   if(adjacent&&left<=-.09&&right<=-.09)continue;
   if((a[1]+b[1]-left-right)*.5>.00001){
    draw(hole?'concrete':done('edge')?'concrete':'soil',[a,b,[X,right,Z],[x,left,z]]);
   }
  }
  if(cut)section.cutFace(ctx);
  if(done('utilities'))section.services(ctx);
  if(excavated)section.shoring(ctx);
  quantities(ctx);
  contacts(ctx);
  if(buffers.has('soil')&&(cut||!done('backfill')))materials.soil=section.exposedEarth();
  let triangles=0,renderBatches=0,visibleTriangles=0;
  const bearings={};
  for(const [key,{pos,uv,idx}] of buffers){
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   geometry.setIndex(idx);geometry.computeVertexNormals();
   const interfaceId=key.startsWith('bearing:')?key.slice(8):null;
   const bearing=interfaceId&&parts.find(p=>p.id===interfaceId);
   const mesh=new THREE.Mesh(geometry,materials[bearing?.material??key]);
   mesh.name='Verve / '+key;mesh.userData.verveMaterial=key;
   mesh.receiveShadow=true;
   mesh.castShadow=['brace','pipe','water','nut','plate'].includes(key);
   // Installed below grade parts remain addressable without being rendered
   // through six metres of opaque backfill.
   if(done('backfill')&&!cut&&section.buried.has(key))mesh.visible=false;
   if(bearing){
    mesh.visible=false;bearings[interfaceId]=mesh;mesh.userData.course=interfaceId;
   }
   if(mesh.visible){renderBatches++;visibleTriangles+=idx.length/3;}
   group.add(mesh);triangles+=idx.length/3;
  }
  for(const tile of tiles){
   for(const face of tile.faces)indexGroundFace(face);
   finishTerrain(tile);
  }
  scene.add(group);
  const stats={triangles,visibleTriangles,renderBatches,parts:parts.length,kg:parts.reduce((s,p)=>s+p.kg,0),
   faces:tiles.reduce((sum,t)=>sum+t.faces.length,0),cutZ:cut?start:null};
  return {stage,parts,tiles,stats,group,bearings,ports:section.ports};
 }
 return {build,cutStation};
})();
