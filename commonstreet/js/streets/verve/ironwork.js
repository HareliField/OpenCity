/* Verve municipal fittings. Local X,Z are offsets from the survey station.
 * Raised tread and bearing edges meet the road datum. All details below
 * survey resolution, including wall finishes and the hoist, are estimates. */
globalThis.VerveIronwork=(()=>{
 const plan=VerveWorksPlan,cover=plan.cover,sites=[cover,...plan.drains];
 const iron=0x211e1e,wear=0x554338,edge=0x39322d,pit=0x090707,rust=0x20120d,
  steel=0x333534,rock=0x4d4841,lining=0x1d1915,black=0x050504,seal=0x090808;
 const up=(d,x,z)=>plan.surface(d.x+x,d.z+z);
 const ring=(r,n=64,x=0,z=0)=>Array.from({length:n},(_,i)=>{
  const a=2*Math.PI*i/n;return [x+r*Math.cos(a),z+r*Math.sin(a)];
 });
 const rect=(x,X,z,Z)=>[[x,z],[X,z],[X,Z],[x,Z]];
 const round=(w,h,r,x=0,z=0)=>rect(-1,1,-1,1).flatMap(([i,j],k)=>[0,1,2].map(t=>{
  const a=(2*k+4+t)*Math.PI/4;
  return [x+i*(w/2-r)+r*Math.cos(a),z+j*(h/2-r)+r*Math.sin(a)];
 }));
 const plane=(outline,y)=>outline.map(([x,z])=>[x,y,z]);
 const loop=(v,fn)=>v.forEach((a,i)=>fn(a,v[(i+1)%v.length],i));
 const area=v=>Math.abs(THREE.ShapeUtils.area(v.map(([x,z])=>new THREE.Vector2(x,z))));
 // One shared tile of fine aggregate, oxide blooms and broken specular flecks.
 // Linear colour, roughness and grain respond to the city's light and weather.
 const finishes=new Map(),grain=new Map();
 function texture(metal){
  if(grain.has(metal))return grain.get(metal);
  const n=256,data=new Uint8Array(n*n*4);
  let seed=3069;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const octaves=[8,32,128].map(size=>{
   const v=Float32Array.from({length:size*size},rand);
   return (x,y)=>{
    x*=size/n;y*=size/n;
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const sample=k=>v[k*size+i]*(1-a)+v[k*size+(i+1)%size]*a;
    return sample(j)*(1-b)+sample((j+1)%size)*b;
   };
  });
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=4*(y*n+x),u=octaves[0](x,y),v=octaves[1](x,y),w=octaves[2](x,y);
   const oxide=metal?Math.max(0,u+.54*v+.38*w-(metal==='inlet'?.89:.99)):0;
   const g=Math.min(255,Math.max(24,21+54*u+56*v+90*w+97*rand()+(rand()<.014?100:0)));
   data[k]=Math.min(255,g+oxide*(metal==='inlet'?165:125));data[k+1]=g*(1-.2*oxide);data[k+2]=g*(1-.55*oxide);data[k+3]=255;
   if(metal==='inlet'){
    const pit=rand()<.036,flake=rand()<.022;
    for(let c=0;c<3;c++)data[k+c]=pit?data[k+c]*.35:flake?245:data[k+c];
   }
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipMapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  grain.set(metal,map);return map;
 }
 function finish(id){
  if(finishes.has(id))return finishes.get(id);
  const metal=id==='steel'||id==='iron',map=texture(metal);
  const mat=new THREE.MeshStandardMaterial({name:'Verve '+id,vertexColors:true,map,bumpMap:map,
   bumpScale:metal?.00064:.0011,roughness:plan.materials[id].roughness,metalness:metal?.36:0});
  if(typeof makeWet==='function')makeWet(mat,{road:true,wet:metal?.74:.94});
  finishes.set(id,mat);return mat;
 }
 // Faces are batched by site, material and moving part. Accumulate signed
 // tetrahedra before quantisation so the casting masses include the pockets.
 class Batch{
  constructor(d,material,grade=false){
   this.d=d;this.material=material;this.grade=grade;
   this.p=[];this.uv=[];this.rgb=[];this.idx=[];this.volume=0;this.moment=[0,0,0];
  }
  face(v,color){
   if(this.grade)v=v.map(([x,y,z])=>[x,y+(typeof this.grade==='function'?this.grade(x,y,z):up(this.d,x,z)),z]);
   const n=this.p.length/3,[a,b,c]=v;
   const normal=new THREE.Vector3().crossVectors(new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)),
    new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a)));
   const wall=Math.abs(normal.y)<.6*normal.length(),side=Math.abs(normal.x)>Math.abs(normal.z);
   const scale=this.material==='concrete'?1.85:3.21;
   for(const [x,y,z] of v){
    this.p.push(x,y,z);
    this.uv.push((wall&&side?z:x)*scale+this.d.x%1,(wall?y:z)*scale+this.d.z%1);
    this.rgb.push(color>>16,(color>>8)&255,color&255);
   }
   for(let k=1;k+1<v.length;k++){
    this.idx.push(n,n+k,n+k+1);
    const u=v[k],w=v[k+1],dv=(a[0]*(u[1]*w[2]-u[2]*w[1])+a[1]*(u[2]*w[0]-u[0]*w[2])+a[2]*(u[0]*w[1]-u[1]*w[0]))/6;
    this.volume+=dv;
    for(let s=0;s<3;s++)this.moment[s]+=dv*(a[s]+u[s]+w[s])/4;
   }
  }
  strip(a,b,color){
   loop(a,(p,q,i)=>this.face([p,b[i],b[(i+1)%a.length],q],typeof color==='function'?color(i):color));
  }
  cap(v,holes,y,color,top=true){
   const points=plane([v,...holes].flat(),y);
   const vec=c=>c.map(([x,z])=>new THREE.Vector2(x,z));
   const faces=THREE.ShapeUtils.triangulateShape(vec(v),holes.map(vec));
   for(const f of faces)this.face((top?f.reverse():f).map(i=>points[i]),color);
  }
  prism(v,y,Y,color,holes=[]){
   this.cap(v,holes,y,color,false);this.cap(v,holes,Y,color);
   this.strip(plane(v,y),plane(v,Y),color);
   for(const h of holes)this.strip(plane(h,Y),plane(h,y),color);
  }
  box(x,X,y,Y,z,Z,color){this.prism(rect(x,X,z,Z),y,Y,color);}
  // Counterclockwise section in the radius/elevation plane.
  turn(profile){
   loop(profile,([r,y,color],[R,Y])=>this.strip(plane(ring(r),y),plane(ring(R),Y),color));
  }
  mesh(parent,name,material=finish(this.material)){
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
   geo.setAttribute('color',new THREE.Uint8BufferAttribute(this.rgb,3,true));
   geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
   geo.setIndex(this.idx);geo.computeVertexNormals();geo.computeBoundingBox();
   const m=new THREE.Mesh(geo,material);m.name=name;
   m.userData={material:this.material,kg:plan.massKg(this.material,this.volume),
    centroid:this.moment.map(v=>v/this.volume)};
   m.receiveShadow=true;parent.add(m);return m;
  }
 }
 const openingHalfWidth=.165; // inside of the continuous bearing ledge
 const slots=d=>{
  const g=d.grate,half=openingHalfWidth,brace=g.braceWidth/2;
  return Array.from({length:g.count-1},(_,k)=>[-1,1].map(s=>round(half-brace,
   g.pitch-g.barWidth,.006,s*(half+brace)/2,g.firstCenterZ-d.z+g.pitch*(k+.5)))).flat();
 };
 const pockets=[-1,1].map(s=>round(.087,.05,.004,0,s*.27));
 const stamp={
  C:[[6,0],[6,1],[1,1],[1,7],[6,7],[6,8],[1,8],[0,7],[0,1],[1,0]],
  I:[[0,0],[3,0],[3,1],[2,1],[2,7],[3,7],[3,8],[0,8],[0,7],[1,7],[1,1],[0,1]],
  T:[[0,0],[6,0],[6,1],[3.6,1],[3.6,8],[2.4,8],[2.4,1],[0,1]],
  Y:[[0,0],[1.3,0],[3,3.5],[4.7,0],[6,0],[3.6,4.7],[3.6,8],[2.4,8],[2.4,4.7]],
  S:[[1,0],[6,0],[6,1],[1.2,1],[1.2,3.5],[5,3.5],[6,4.5],[6,7],[5,8],[0,8],[0,7],[4.8,7],[4.8,4.6],[1,4.6],[0,3.6],[0,1]],
  E:[[0,0],[6,0],[6,1],[1.2,1],[1.2,3.5],[5,3.5],[5,4.5],[1.2,4.5],[1.2,7],[6,7],[6,8],[0,8]],
  W:[[0,0],[1.2,0],[2,6],[3.1,1.6],[4.3,1.6],[5.4,6],[6.2,0],[7.4,0],[6,8],[4.9,8],[3.7,3.8],[2.5,8],[1.4,8]],
  R:[[0,0],[5,0],[6,1],[6,3.7],[5,4.7],[4,4.7],[6,8],[4.6,8],[2.6,4.7],[1.2,4.7],[1.2,8],[0,8]]
 };
 function casting(root){
  const lid=cover.lid,b=new Batch(cover,'iron',true),r=lid.radius;
  // A recessed underside reduces the web to 21 mm. The annular foot still
  // bears across the whole seal and the pick recesses have a solid floor.
  b.turn([[.303,-lid.depth,pit],[r-.002,-lid.depth,rust],[r,-.044,rust],
   [r,-.002,wear],[r-.003,0,edge],[r-.009,0,rust],[r-.012,-.004,iron],[.303,-.004,pit]]);
  const web=ring(.303);
  b.cap(web,pockets,-.004,iron);b.cap(web,[],-.025,pit,false);
  b.strip(plane(web,-.025),plane(web,-.004),pit);
  for(const h of pockets){
   b.strip(plane(h,-.004),plane(h,-.022),pit);
   b.cap(h,[],-.022,black);
  }
  for(const s of [-1,1]){
   const z=.27*s;
   b.box(-.0435,.0435,-.016,-.008,z-.006,z+.006,edge);
  }
  const text='CITY SEWER',advance=c=>c===' '?4:c==='I'?4.2:c==='W'?8.6:7.2;
  let pen=-[...text].reduce((a,c)=>a+advance(c),0)/2;
  for(const c of text){
   if(c!==' '){
    const point=([u,v])=>[(4-v)*.0064,(pen+u)*.0067];
    const shape=stamp[c].map(point),holes=c==='R'?[rect(1.2,4.8,1,3.7).map(point)]:[];
    b.cap(shape,holes,0,wear);b.cap(shape,holes,-.004,iron,false);
    b.strip(plane(shape,-.004),plane(shape,0),rust);
    for(const h of holes)b.strip(plane(h,0),plane(h,-.004),rust);
   }
   pen+=advance(c);
  }
  for(let i=-7;i<=7;i++)for(let j=-6;j<=6;j++){
   const x=i*.042,z=(j+(i&1)*.5)*.051;
   if(!i||Math.hypot(x,z)>.309||Math.abs(x)<.059&&Math.abs(z)>.218)continue;
   const chevron=k=>[[-.009,-.014],[0,-.018],[.01,0],[0,.018],[-.009,.014],[-.002,0]].map(([u,v])=>[x+u*k,z+v*k]);
   const foot=chevron(1),tread=chevron(.79);
   b.strip(plane(foot,-.004),plane(tread,0),pit);
   b.cap(tread,[],0,(i+j)%3?edge:wear);b.cap(foot,[],-.004,pit,false);
  }
  return b.mesh(root,'CITY SEWER');
 }
 // One grain field for the frame and casting. Warm, brighter exposed
 // metal alternates with rough oxide on the slot shoulders and rail edges.
 function inletFinish(id){
  const key='inlet-'+id;
  if(finishes.has(key))return finishes.get(key);
  const mat=finish(id).clone();
  mat.map=mat.bumpMap=texture('inlet');
  mat.roughness=id==='steel'?.73:.69;mat.metalness=.29;mat.bumpScale=.00088;
  if(typeof makeWet==='function')makeWet(mat,{road:true,wet:.74});
  finishes.set(key,mat);return mat;
 }
 const burnish=i=>{
  const t=Math.sin(i*3.73)+.6*Math.sin(i*.61);
  return t<-.97?0x3b2216:t<-.31?0x44382f:t<.64?0x66554a:0x98826b;
 };
 function ends(d){
  const g=d.grate,first=g.firstCenterZ-d.z;
  // Relieve only the outside of the first bar for the north stop. Keep
  // the surveyed 18 clear slots and all pick positions unchanged.
  return [first-g.barWidth/2+.004,first+(g.count-1)*g.pitch+g.barWidth/2];
 }
 function grate(root,d){
  const b=new Batch(d,'iron',true),g=d.grate;
  const half=g.barLength/2,[z,Z]=ends(d);
  const profile=inset=>round(2*(half-inset),Z-z-2*inset,.008-inset,0,(z+Z)/2);
  const outer=profile(0),shoulder=profile(.0022),top=profile(.004),holes=slots(d);
  b.strip(plane(outer,-g.depth),plane(outer,-.005),rust);
  b.strip(plane(outer,-.005),plane(shoulder,-.002),pit);
  b.strip(plane(shoulder,-.002),plane(top,0),burnish);
  b.cap(outer,holes,-g.depth,pit,false);
  const mouths=holes.map((h,i)=>{
   const cx=(i%2?1:-1)*(openingHalfWidth+g.braceWidth/2)/2;
   const cz=g.firstCenterZ-d.z+g.pitch*(Math.floor(i/2)+.5);
   const mouth=h.map(([x,z])=>[x+Math.sign(x-cx)*.0018,z+Math.sign(z-cz)*.0018]);
   b.strip(plane(mouth,0),plane(h,-.0025),j=>burnish(13*i+j));
   b.strip(plane(h,-.0025),plane(h,-.016),rust);
   b.strip(plane(h,-.016),plane(h,-g.depth),pit);
   return mouth;
  });
  b.cap(top,mouths,0,0x312b27);
  return b.mesh(root,'Storm grille',inletFinish('iron'));
 }
 // Stepped ring and restrained seal. Radial anchors have a dished dark border
 // and flush heads. Their embedment is accounted for by the cast seat.
 const worn=i=>{
  const n=Math.sin(7.19*i)+.65*Math.cos(2.27*i);
  return n<-.9?rust:n<-.24?iron:n<.7?edge:wear;
 };
 function coverFrame(root){
  const f=cover.frame,b=new Batch(cover,'steel',true),rubber=new Batch(cover,'gasket',true);
  b.turn([[f.boreRadius,-f.depth,rust],[f.radius,-f.depth,rust],[f.radius,-.003,worn],
   [f.radius-.003,0,worn],[.397,0,rust],[.395,-.0015,iron],[.363,-.0015,worn],
   [.36,0,edge],[.355,0,pit],[f.seatRadius+.0008,-.006,rust],
   [f.seatRadius,-f.seatDepth,iron],[f.boreRadius,-f.seatDepth,pit]]);
  rubber.turn([[f.boreRadius,-f.seatDepth,seal],[f.seatRadius,-f.seatDepth,seal],
   [f.seatRadius,-cover.lid.depth,seal],[f.boreRadius,-cover.lid.depth,black]]);
  for(const [x,z] of ring(.38,f.anchors)){
   b.prism(ring(.013,12,x,z),-.0015,-.0009,black);
   b.prism(ring(f.anchorDiameter*.64,6,x,z),-.0009,0,edge);
  }
  b.mesh(root,'Socket and anchors');rubber.mesh(root,'Seating seal');
 }
 function grateFrame(root,d){
  const b=new Batch(d,'steel'),f=d.frame,a=f.width/2,c=f.length/2;
  const gap=.0006,e=d.grate.barLength/2+gap,[north,south]=ends(d);
  const outer=[[-a,-c],[-e,-c],[e,-c],[a,-c],[a,c],[e,c],[-e,c],[-a,c]];
  const socket=rect(-e,e,north-gap,south+gap);
  const bore=rect(-openingHalfWidth,openingHalfWidth,-.4,.4);
  // The road has a rectangular cut and supplies no vertical faces there.
  // Continue one solid casing all the way from the sump to the road datum.
  // Both inner returns face the running clearance and meet the same ledge.
  const seam=outer.map(([x,z])=>[x,up(d,x,z),z]);
  b.cap(outer,[bore],f.bottom,rust,false);
  b.strip(plane(outer,f.bottom),seam,rust);
  b.strip(plane(bore,-f.seatDepth),plane(bore,f.bottom),pit);
  b.cap(socket,[bore],-f.seatDepth,0x221915);
  const edgePath=socket.map(([x,z])=>[x,up(d,x,z),z]);
  b.strip(edgePath,plane(socket,-f.seatDepth),pit);
  for(const s of [-1,1]){
   const x=s>0?e:-a,X=s>0?a:-e;
   // Extend a narrow dark return to the exact edge of the road cut.
   // Segment the casting roll so worn flats and oxide vary along its rim.
   const rim=(inset,height,drift=0)=>{
    const q=rect(x+inset,X-inset,-c+inset,c-inset),path=[];
    loop(q,([x,z],[X,Z],k)=>{
     const count=k%2?22:1;
     for(let j=0;j<count;j++){
      const u=x+(X-x)*j/count,v=z+(Z-z)*j/count;
      const chip=drift*Math.sin(j*9.32+s+d.z)*Math.sin(j*.71);
      path.push([u+chip,up(d,u+chip,v)+height,v]);
     }
    });
    return path;
   };
   const lip=rim(0,0),returnEdge=rim(.003,-.0035,.0013);
   const bevel=rim(.006,-.00165,.001),crown=rim(.009,-.0007);
   b.strip(lip,returnEdge,pit);
   b.strip(returnEdge,bevel,i=>i%4?rust:iron);
   b.strip(bevel,crown,burnish);
   const left=i=>crown[(crown.length-i)%crown.length];
   for(let i=0;i<22;i++)b.face([left(i),left(i+1),crown[i+2],crown[i+1]],0x3a302a);
   b.grade=true;
   for(const z of [-.405,.405]){
    const cx=(x+X)/2;
    b.prism(ring(.009,12,cx,z),-.0007,-.00045,black);
    b.prism(ring(f.anchorDiameter*.62,6,cx,z),-.00045,0,edge);
   }
   b.grade=false;
  }
  for(const [l,r] of [[-c,north-gap],[south+gap,c]]){
   const border=rect(-e,e,l,r),lip=rect(-e+.001,e-.001,l+.0008,r-.0008);
   b.grade=true;
   b.strip(plane(border,0),plane(lip,-.0011),pit);
   b.cap(lip,[],-.0011,0x2d231e);
  }
  b.mesh(root,'Storm angle seat',inletFinish('steel'));
 }
 // The covers have a fixed bottom elevation and a 2% crossfall on top.
 function collar(root,paved){
  const b=new Batch(cover,'concrete'),{frame:f,collar:c}=cover;
  const depth=plan.layers.find(l=>l.id==='wearing').thickness;
  const section=[[c.boreRadius,null,lining],[c.outerRadius,null,rock],
   [c.outerRadius,-depth,rock],[f.radius,-depth,lining],[f.radius,-c.topDepth,rock],[c.boreRadius,-c.topDepth,lining]];
  const points=([r,depth])=>ring(r).map(([x,z])=>[x,depth===null?c.bottom:up(cover,x,z)+depth,z]);
  loop(section,(a,v)=>b.strip(points(a),points(v),a[2]));
  b.mesh(root,'Reinstatement collar');
  if(!paved)return;
  // Continue the road's actual wearing course and its world-space aggregate
  // right over the buried collar. Only the seal follows the jagged saw cut.
  const border=ring(1).map(([x,z],i)=>{
   const r=f.radius+.0055+.0022*Math.sin(6.93*i)+.0013*Math.sin(9.84*i);
   return [r*x,r*z];
  });
  const patch=new Batch(cover,'asphalt',true);
  patch.prism(ring(c.outerRadius),-depth,0,0x161411,[border]);
  patch.mesh(root,'Wearing course over collar',globalThis.VervePaving?.materials().asphalt);
  const bead=new Batch(cover,'sealant',true),rim=ring(f.radius);
  bead.strip(plane(border,-depth),plane(border,0),seal);
  bead.strip(plane(border,0),plane(rim,-.00085),i=>i%5?seal:0x0f0c0b);
  bead.strip(plane(rim,-.00085),plane(rim,-depth),pit);
  bead.strip(plane(rim,-depth),plane(border,-depth),pit);
  bead.mesh(root,'Frame seal');
 }
 // Pipe sections are cut perpendicular to the map axis, matching the
 // 32-sided, graded run on the other side of the construction joint.
 function socket(root,d,sign){
  const ns=d===cover,p=ns?plan.utilities.mains.find(p=>p.id===d.connects):
   plan.utilities.branches.find(p=>p.id===d.outlet);
  const axis=ns?2:0,t=ns?d.z:d.x;
  const py=w=>p.a[1]+(p.b[1]-p.a[1])*(t+w-p.a[axis])/(p.b[axis]-p.a[axis]);
  const project=(u,y,w)=>ns?[u,y,w]:[w,y,u];
  const start=sign*(ns?d.chamber.outerRadius:d.sump.width/2);
  const end=sign*(ns?.39:.16);
  const point=([u,v],w)=>project(u,py(w)+v,w);
  const b=new Batch(d,p.material),outer=ring(p.radius,32),inner=ring(p.radius-p.wall,32);
  const face=(v,c)=>b.face((sign<0)===ns?v:v.reverse(),c);
  loop(outer,(a,q,i)=>{
   const u=inner[i],v=inner[(i+1)%inner.length];
   face([point(a,start),point(q,start),point(q,end),point(a,end)],ns?rust:lining);
   face([point(v,start),point(u,start),point(u,end),point(v,end)],black);
   face([point(a,end),point(q,end),point(v,end),point(u,end)],ns?edge:lining);
   face([point(q,start),point(a,start),point(u,start),point(v,start)],pit);
  });
  b.mesh(root,'Socket '+p.id+' '+sign);
  return {outer,py,project};
 }
 function chamber(root){
  const d=cover,b=new Batch(d,'concrete'),h=d.chamber,y=h.bottom+.08;
  const inner=ring(h.innerRadius),outer=ring(h.outerRadius);
  b.prism(outer,h.bottom,y,rock);b.cap(outer,[inner],h.top,rock);
  // Intersect polygon chords instead of cutting a flat window out of a
  // curved wall. Include knots from both the riser and pipe at each cut.
  for(const sign of [-1,1]){
   const pipe=socket(root,d,sign);
   for(const path of [inner,outer]){
    const inside=path===inner;
    const samples=path.slice(0,33).map(([x,z])=>[x,z]).reverse();
    const knots=pipe.outer.slice(0,17).reverse();
    const at=(v,x)=>{
     const i=v.findIndex(([u])=>u>=x-1e-9);
     if(i<1)return v[i<0?v.length-1:0][1];
     const [a,b]=v[i-1],[c,f]=v[i];return b+(f-b)*(x-a)/(c-a);
    };
    const xs=[...new Set([...samples,...knots].map(p=>+p[0].toFixed(9)))].sort((a,b)=>a-b);
    const wall=(x,level)=>{
     const z=sign*at(samples,x);
     return [x,level===0?y:level===3?h.top:pipe.py(z)+(level===1?-1:1)*at(knots,x),z];
    };
    for(let i=1;i<xs.length;i++){
     const a=xs[i-1],v=xs[i],cut=Math.abs((a+v)/2)<knots.at(-1)[0];
     for(const [l,r] of cut?[[0,1],[2,3]]:[[0,3]]){
      const q=[wall(a,l),wall(v,l),wall(v,r),wall(a,r)];
      b.face(inside===(sign>0)?q.reverse():q,inside?lining:rock);
     }
    }
   }
  }
  b.mesh(root,'Sanitary riser');
  const ladder=new Batch(d,'steel');
  for(let y=h.top-.21;y>h.bottom+.72;y-=.31){
   ladder.box(.292,.315,y,y+.022,-.136,.136,0x634018);
   for(const s of [-1,1]){
    const z=.125*s;
    const chord=v=>{
     const i=Math.floor(Math.asin(v/h.innerRadius)*32/Math.PI+64)%64;
     const [a,b]=inner[i],[c,d]=inner[(i+1)%64];
     return a+(v-b)*(c-a)/(d-b);
    };
    ladder.prism([[.315,z-.011],[chord(z-.011),z-.011],[chord(z+.011),z+.011],[.315,z+.011]],y,y+.022,rust);
   }
  }
  ladder.mesh(root,'Riser steps');
 }
 function sump(root,d){
  const b=new Batch(d,'concrete'),h=d.sump;
  const a=h.width/2,c=h.length/2,l=a-h.wall,k=c-h.wall,Y=h.top,y=h.bottom+h.wall;
  const out=rect(-a,a,-c,c),inside=rect(-l,l,-k,k),s=d.x>256?-1:1;
  b.prism(out,h.bottom,y,lining);b.cap(out,[inside],Y,rock);
  const pipe=socket(root,d,s);
  for(const [path,half,z] of [[out,a,c],[inside,l,k]]){
   const exterior=path===out;
   loop(path,([x0,z0],[x1,z1])=>{
    if(x0===x1&&Math.sign(x0)===s)return;
    const v=[[x0,y,z0],[x0,Y,z0],[x1,Y,z1],[x1,y,z1]];
    b.face(exterior?v:v.reverse(),exterior?rock:lining);
   });
   const x=half*s,v=rect(-z,z,y,Y),hole=pipe.outer.map(([u,t])=>[u,pipe.py(x)+t]);
   const points=v.concat(hole).map(([u,t])=>[x,t,u]);
   const vec=c=>c.map(([u,t])=>new THREE.Vector2(u,t));
   for(const f of THREE.ShapeUtils.triangulateShape(vec(v),[vec(hole)])){
    b.face((exterior===(s>0)?f.reverse():f).map(i=>points[i]),exterior?rock:lining);
   }
  }
  b.mesh(root,'Catch basin');
  // Galvanized wire basket suspended below the clear opening. Its end
  // returns sit on the brackets projecting from the concrete walls.
  const basket=new Batch(d,'steel'),w=.146,m=.36,t=-.185,f=-.475;
  for(const s of [-1,1]){
   const x=s*w,z=s*m;
   basket.box(-w,w,t-.009,t,z-.005,z+.005,steel);
   basket.box(x-.005,x+.005,t-.009,t,-m+.005,m-.005,steel);
   basket.box(-.11,.11,t-.02,t-.009,Math.min(z,s*k),Math.max(z,s*k),rust);
   for(let i=-1;i<=1;i+=2)basket.box(.068*i-.004,.068*i+.004,t,t+.058,z-.004,z+.004,steel);
   basket.box(-.072,.072,t+.058,t+.066,z-.004,z+.004,steel);
   for(let i=0;i<9;i++){
    const y=f+.03*i;
    basket.box(-w,w,y,y+.005,z-.003,z+.003,steel);
    basket.box(x-.003,x+.003,y,y+.005,-m+.003,m-.003,steel);
   }
  }
  for(let i=-5;i<=5;i++){
   const x=i*.026;
   basket.box(x-.002,x+.002,f-.004,f,-m,m,steel);
   for(const s of [-1,1])basket.box(x-.002,x+.002,f,t-.009,(m-.0045)*s-.0015,(m-.0045)*s+.0015,steel);
  }
  for(let i=-13;i<=13;i++){
   const z=i*.026;
   basket.box(-w,w,f-.008,f-.004,z-.002,z+.002,steel);
   for(const s of [-1,1])basket.box((w-.0045)*s-.0015,(w-.0045)*s+.0015,f,t-.009,z-.002,z+.002,steel);
  }
  basket.mesh(root,'Galvanized strainer');
 }
 // One turn advances the captive nut by one lead along the fixed-angle
 // spindle. Form each helical flank between successive troughs. The plain
 // shanks at the tips join the thread to the clevis and retaining stop.
 const lead=.01;
 function spindle(b,z){
  const n=8,turns=73,start=.087;
  const shank=ring(.0075,n,0,z),crest=ring(.009,n,0,z);
  const at=(path,i,y)=>[path[i%n][0],y,path[i%n][1]];
  const trough=i=>at(shank,i,start+lead*i/n);
  const ridge=i=>at(crest,i,start+lead*(i/n+.5));
  for(let i=0;i<n*turns;i++){
   b.face([trough(i),ridge(i),ridge(i+1),trough(i+1)],steel);
   b.face([ridge(i),trough(i+n),trough(i+1+n),ridge(i+1)],i%4?edge:wear);
  }
  for(let i=0;i<n;i++){
   b.face([at(shank,i,.074),trough(i),trough(i+1),at(shank,i+1,.074)],steel);
   const end=i+n*turns;
   b.face([trough(end),at(shank,i,.838),at(shank,i+1,.838),trough(end+1)],steel);
  }
  b.cap(shank,[],.074,pit,false);b.cap(shank,[],.838,edge);
  b.prism(ring(.013,8,0,z),.838,.847,iron);
 }
 // The vertical screw lift is confined to the review scene. Each pair of
 // clevis legs straddles a real pick bar or grille rib, bearing underneath.
 function gantry(d){
  const root=new THREE.Group(),span=d===cover?.49:.536,datum=up(d,0,0);
  // Only the soles and hooks follow the crown. Posts stay upright, with
  // level thrust faces so the rotating collars stay on their bearings.
  const level=(x,y,z)=>y<=.02?up(d,x,z):datum;
  const b=new Batch(d,'steel',level),drives=[],paint=0x8a4912;
  root.name='Portable screw lift';
  for(const s of [-1,1]){
   const z=span*s;
   const sole=round(.278,.094,.009,0,z);
   b.prism(sole,0,.005,seal);b.prism(sole,.005,.016,iron);
   b.prism(round(.042,.042,.003,0,z),.016,.719,paint);
   b.box(-.047,.047,.719,.729,z-.027,z+.027,iron);
   for(const side of [-1,1]){
    const x=.112*side;
    b.prism(ring(.012,10,x,z),.016,.019,edge);
    b.prism(ring(.008,6,x,z),.019,.027,steel);
    // Tapered gusset, with the bottom edge bedded on the sloped shoe.
    const p=[[.021*side,.016],[.092*side,.016],[.021*side,.112]];
    if(side<0)p.reverse();
    const face=t=>p.map(([u,v])=>[u,v,z+t]);
    const front=face(.005),rear=face(-.005);
    b.face(front,paint);b.face(rear.slice().reverse(),paint);
    b.strip(front,rear,edge);
    b.prism(ring(.009,6,.024*side,z),.78,.79,edge);
   }
  }
  const points=d===cover?[-.27,.27]:[2,7].map(k=>d.grate.firstCenterZ-d.z+d.grate.pitch*k);
  b.prism(round(.076,2*span+.052,.005),.729,.78,paint,
   points.map(z=>ring(.0105,12,0,z)));
  // Each rigid spindle travels up through the bored bridge and its nut.
  // A single transform carries the two spindles and their lifting hooks.
  const moving=new Batch(d,'steel',level);
  for(const z of points){
   b.prism(ring(.028,16,0,z),.78,.786,edge,[ring(.0105,12,0,z)]);
   const nut=new Batch(d,'steel');
   nut.prism(ring(.024,6),0,.025,steel,[ring(.0094,12)]);
   for(const s of [-1,1]){
    const grip=(a,c,w,col)=>nut.box(s<0?-c:a,s<0?-a:c,.013-w,.013+w,-w,w,col);
    grip(.024*Math.cos(Math.PI/6),.071,.004,edge);
    grip(.071,.111,.008,iron);
    grip(.111,.115,.009,paint);
   }
   const drive=nut.mesh(root,'Turning nut '+drives.length);
   drive.position.set(0,datum+.786,z);drive.castShadow=true;drives.push(drive);
   spindle(moving,z);
   moving.prism(ring(.016,6,0,z),.074,.086,iron,[ring(.0075,8,0,z)]);
   moving.box(-.088,.088,.06,.074,z-.009,z+.009,wear);
   const r=d===cover?.014:.028,y=-(d===cover?.016:d.grate.depth);
   for(const x of d===cover?[-.024,.024]:[-.075,.075]){
    moving.box(x-.006,x+.006,y-.004,y,z-r-.002,z+r+.002,steel);
    for(const s of [-1,1])moving.box(x-.006,x+.006,y,.06,z+s*r-.002,z+s*r+.002,steel);
   }
  }
  b.mesh(root,'Bridge and nuts').castShadow=true;
  const hooks=moving.mesh(root,'Spindles and clevises');hooks.castShadow=true;
  return {root,hooks,drives};
 }
 function support(d){
  const tile=newTerrain(true);tile.verve=true;tile.ironwork=d.id;
  tile.bottom=d===cover?d.collar.bottom:d.frame.bottom;
  const add=path=>{
   const pts=path.map(([x,z])=>[d.x+x,up(d,x,z),d.z+z]).reverse();
   tile.faces.push(pts);indexGroundFace(pts);
   for(const [x,,z] of pts){
    tile.x0=Math.min(tile.x0,x);tile.x1=Math.max(tile.x1,x);
    tile.z0=Math.min(tile.z0,z);tile.z1=Math.max(tile.z1,z);
   }
  };
  if(d===cover){
   // A wheel spans the small lift recesses and tread relief. All three
   // concentric parts share one flush, fixed support plane at release.
   add(ring(d.collar.outerRadius));
  }else{
   const g=d.grate,f=d.frame,r=openingHalfWidth,w=g.braceWidth/2,a=f.width/2,c=f.length/2;
   add(rect(-a,-r,-c,c));add(rect(r,a,-c,c));add(rect(-w,w,-c,c));
   for(let i=0;i<g.count;i++){
    const z=g.firstCenterZ-d.z+g.pitch*i-g.barWidth/2,Z=i===g.count-1?c:z+g.barWidth;
    add(rect(-r,-w,z,Z));add(rect(w,r,z,Z));
   }
  }
  finishTerrain(tile);
 }
 const maxLift=.56;
 function inspect(id){
  const d=sites.find(s=>s.id===id);if(!d)throw RangeError('Unknown Verve ironwork '+id);
  return {id,x:d.x,y:up(d,0,0),z:d.z,load:d.load,maxLift,
   openM2:d===cover?0:slots(d).reduce((t,h)=>t+area(h),0)};
 }
 const installations=new WeakMap();
 function build(stage='markings',options={}){
  const index=plan.stages.findIndex(s=>s.id===stage);
  if(index<0)throw RangeError('Unknown Verve stage '+stage);
  const done=name=>index>=plan.stages.findIndex(s=>s.id===name);
  if(options.support&&(!done('frames')||options.cutZ!=null))throw Error('Cannot open incomplete works');
  const group=new THREE.Group(),records=new Map();
  group.name='Verve ironwork';installations.set(group,records);
  if(!done('utilities'))return group;
  for(const d of sites){
   if(d.z<options.cutZ)continue;
   const site=new THREE.Group();site.name=d.id;site.position.set(d.x,0,d.z);
   site.userData=inspect(d.id);group.add(site);
   if(d===cover){
    chamber(site);
    if(options.support)for(const hidden of site.children)hidden.visible=false;
    collar(site,done('wearing'));
   }else sump(site,d);
   if(!done('frames'))continue;
   if(d===cover){
    coverFrame(site);
    if(options.support)site.getObjectByName('Seating seal').visible=false;
   }else grateFrame(site,d);
   const part=d===cover?casting(site):grate(site,d);
   const kg=part.userData.kg;
   if(options.support)support(d);
   records.set(d.id,{site,d,part,kg,live:!!options.support});
  }
  return group;
 }
 // Existing callers remove the gantry when a load seats. A filmed work
 // cycle can stage the same rig through both seated holds with {staged:true}.
 function service(group,id,lift,closed,{staged=false}={}){
  const record=installations.get(group)?.get(id);
  if(!record||closed!==true||record.live)throw Error('Requires a closed Verve ironwork review');
  if(!Number.isFinite(lift))throw RangeError('Invalid lift');
  const {site,d,part,kg}=record;
  lift=Math.min(maxLift,Math.max(0,lift));
  const rigged=lift>0||staged===true;
  if(rigged){
   const rig=record.rig??=gantry(d);
   if(!rig.root.parent)site.add(rig.root);
   rig.hooks.position.y=lift;
   for(const nut of rig.drives)nut.rotation.y=2*Math.PI*lift/lead;
  }else if(record.rig?.root.parent)site.remove(record.rig.root);
  part.position.y=lift;part.castShadow=lift>0;site.updateMatrixWorld(true);
  return {...site.userData,lift,rigged,seated:lift===0,kg,workJ:kg*9.81*lift};
 }
 // Use the same short service demonstration in the lab and on the
 // closed street. The time is compressed for inspection. A held frame
 // spends any remaining time on the next travel, even at low frame rates.
 function cycleAt(elapsed,travel=maxLift){
  if(!Number.isFinite(elapsed)||!Number.isFinite(travel)||travel<0||travel>maxLift)
   throw RangeError('Invalid service cycle');
  const t=Math.max(0,elapsed);
  const ease=u=>u*u*(3-2*u);
  if(t<.37)return {lift:0,phase:'Attached',done:false};
  if(t<2.37)return {lift:travel*ease((t-.37)/2),phase:'Lifting',done:false};
  if(t<2.99)return {lift:travel,phase:'Raised',done:false};
  if(t<4.99)return {lift:travel*ease((4.99-t)/2),phase:'Lowering',done:false};
  return {lift:0,phase:'Seated',done:true};
 }
 return {build,service,inspect,cycleAt};
})();
