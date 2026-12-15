/* Local compact city. This script runs before core, so only the address grid
 * is established here. Geometry, cast and street registries belong to the
 * ordinary builders and are read only when they have finished loading. */
globalThis.CompactCity=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('city')!=='compact')return null;

 // Retain the original 64 m parcel keys, also used by the utility network.
 // Bay Avenue and Ocean Drive meet at (448,448). The pier adds walking
 // space east of that grid, never asphalt or another traffic junction.
 const i0=2,i1=6,j0=1,j1=6,cell=64,halfRoad=8,width=(i1+1)*cell;
 const count=(i1-i0+1)*(j1-j0+1);
 const roadBounds=Object.freeze({x0:i0*cell-halfRoad,x1:width+halfRoad,z0:j0*cell-halfRoad,z1:(j1+1)*cell+halfRoad});
 const bounds=Object.freeze({...roadBounds,x1:width+150});
 const block=(i,j)=>i>=i0&&i<=i1&&j>=j0&&j<=j1;
 const node=(i,j)=>i>=i0&&i<=i1+1&&j>=j0&&j<=j1+1;
 const road=(axis,line,part)=>axis==='ns'?node(line,part)&&part<=j1:node(part,line)&&part<=i1;
 // Only Ocean Drive has a path on the far side, along the boardwalk.
 const landing=(i,j,dx)=>dx?j>j0&&j<=j1:i>i0;
 function junction(i,j){
  const endX=i===i0||i===i1+1,endZ=j===j0||j===j1+1;
  return endX&&endZ?'bend':endX?'stop-ew':endZ?'stop-ns':null;
 }
 function inside(x,z,pad=0){
  if(!Number.isFinite(x+z+pad)||pad<0||x<bounds.x0+pad||x>bounds.x1-pad||
     z<bounds.z0+pad||z>bounds.z1-pad)return false;
  if(x<=roadBounds.x1-pad)return true;
  const {basin,quay,approach,docks}=HARBOR;
  if(x<=basin.x0-pad)return true;
  if(z<=basin.z0-pad)return x<=width+62-pad||Math.abs(z-width*.42)<=3.76-pad;
  // Keep water between piers out of landing searches, including the hole
  // between the seawall and the quay on either side of the gangway.
  if(z>=approach.z0+pad&&z<=approach.z1-pad&&x<=quay.x1-pad)return true;
  if(x<quay.x0+pad||z<quay.z0+pad||z>quay.z1-pad)return false;
  return x<=quay.x1-pad||docks.some(d=>z>=d.z0+pad&&z<=d.z1-pad&&x<=d.x1-pad);
 }

 function places(){
  const east=Math.PI/2,west=-east,north=Math.PI;
  const pier=width*.42,harbor=(HARBOR.approach.z0+HARBOR.approach.z1)/2;
  const sites=[
   ['verve','Verve Nail Studio',245.17,335.7,west],
   ['books','Paper & Pine',244.74,344.975,west],
   ['bakery','Night Shift Donuts',245.17,356.45,west],
   ['ferris','Ferris Market',267,337.5,east],
   ['tailor','Juniper Tailor',267,349.8,east],
   ['cafe','Maré Coffee Co.',267,364.3,east],
   ['park','Park Street fountain',276,300,3*Math.PI/4],
   ['pump','Tidewater Pump House',340.34,281.6,0],
   ['fruit','Tideline Market',342.8,362.1,north],
   ['beach','Pier boardwalk',width+11.4,pier,east],
   ['stair','Pier stair',width+34,pier,east],
   ['keeper','Keeper approach',width+27.6,COVE.z,east],
   ['crossing','Harbor crossing',width+11.4,harbor,east],
   ['mooring','Quay entrance',width+57,harbor,west],
   ['jetty','Middle berth',width+94,harbor,east],
   ['bottle','Canteen bottle',width+61.5,harbor-10.2,east]
  ].map(([id,name,x,z,yaw])=>({id:'test-'+id,name,x,z,yaw,kind:'site'}));
  return sites.concat(globalThis.CompactFacilities?.places?.()||[]);
 }

 // These are occupied bays and starting lanes, in grid coordinates.
 // The model's metres, right-hand lane and route choice stay with the
 // ordinary traffic system. Leave all turning arcs and forecourts clear.
 const parked=[
  ['miata',4,5,0,1,39,0x315856],['mini',4,6,0,-1,25,0xefe4c1],
  ['volvo240',5,5,0,1,29,0x496961],['civic',4,4,0,1,29,0x364454],
  ['rav4',2,6,1,0,32,0x71634f],['golf',2,4,0,1,37,0x385f53],
  ['corolla',3,2,1,0,33,0x4b5559],['civic',5,2,0,-1,36,0xc3bdb5],
  ['volvo240',6,4,1,0,32,0xb6bdc0],['prius',7,5,0,-1,31,0x794242],
  ['golf',4,6,-1,0,26,0xd5caaa],['mini',7,2,0,1,34,0x375960],
  ['volvo240',4,2,0,1,31,0x6b3932],['mini',4,4,-1,0,28,0x9f5635],
  ['corolla',7,6,0,1,43,0x344958]
 ];
 const traffic=[
  ['civic',4,6,0,-1,26,0xb8b9b0],['golf',3,5,1,0,32,0x284755],
  ['corolla',3,3,1,0,37,0xd1c9ba],['prius',7,6,0,1,25,0xa4b0b6],
  ['mini',5,3,1,0,26,0x573335],['rav4',2,4,0,1,34,0x58625d],
  ['volvo240',4,2,0,1,24,0x234a43],['civic',7,4,0,-1,25,0xdbd9cf],
  ['mini',3,5,0,-1,25,0x9c5230],['golf',4,4,0,1,32,0x344c61],
  ['corolla',3,2,1,0,29,0x5b5c58],['rav4',5,7,-1,0,31,0x424449],
  ['prius',6,5,0,1,35,0x7e878f],['civic',6,2,0,1,31,0x5c3c35],
  ['golf',5,6,0,-1,31,0xa9b2b4]
 ];
 function vehicle([type,i,j,dx,dz,along,paint],moving){
  const a=[i,j],b=[i+dx,j+dz],section=segmentSection(a,b);
  const offset=moving?laneCenter(section,dx,dz):parkingCenter(section,dz);
  if(offset==null)return;
  const x=i*cell+dx*along-dz*offset,z=j*cell+dz*along+dx*offset;
  if(!moving&&(nearDriveway(x,z,3)||globalThis.StreetFurniture?.reservedBay(x,z)))return;
  if(cars.some(c=>Math.hypot(c.pos.x-x,c.pos.z-z)<(moving?8:6.5)&&
     Math.abs(dx*(c.pos.z-z)-dz*(c.pos.x-x))<2.8))return;
  const car=spawnCar(type,x,z,Math.atan2(dx,dz),moving?'ai':null);
  paintCar(car,paint);
  if(moving){
   car.ai={a,b,lane:0};car.speed=trafficEntrySpeed(car);
  }else car.keep=true;
 }

 // Reuse these slots for the two residential lanes, Park Street, Verve,
 // the market, diner, waterfront, florist and clinic. Each entry is a
 // block and a distance clockwise from the northwest pavement corner.
 const laneWalks=[
  [3,4,67],[3,4,156],[3,4,76],[2,4,63],[4,4,145],
  [3,5,64],[4,5,145],[4,5,169],[5,5,117],[4,6,110],
  [6,3,95],[6,6,68],[6,5,32],[5,2,16],[6,6,46],
  [3,6,76],[2,5,67],[3,5,45],[5,4,111],[2,3,120],[6,4,75],[5,1,113]
 ];
 // Distribute the first commuters between the two shopping walks, market
 // and coastal streets. Later slots fill the other residential blocks.
 const walks=[
  [3,5,64],[4,5,155],[3,2,94],[5,3,113],[6,6,68],[4,4,145],
  [6,5,32],[3,3,23],[5,5,117],[4,6,110],[6,3,95],[2,2,58],
  [3,4,93],[5,1,113],[3,1,70],[2,3,120],
  [6,6,46],[6,6,80],[3,2,67],[5,2,16],[4,2,116],[6,4,75],
  [5,3,24],[3,6,76],[2,1,96],[2,4,17],[6,2,72],[5,4,111],
  [3,5,79],[4,5,133],[6,1,110],[4,3,95],
  [2,6,31],[4,1,123],[2,5,67],[5,6,157],[4,4,24],[3,3,65]
 ];
 function pedestrian([i,j,along],k){
  const b=blocks[i*N+j],r=perim(b);
  for(let t=along;t<along+48;t+=4){
   const [x,z]=perimPos(r,t);
   if(Math.hypot(x-player.pos.x,z-player.pos.z)<2.2||
      peds.some(p=>Math.hypot(p.pos.x-x,p.pos.z-z)<1.5))continue;
   const pos=new V3(x,groundY(x,z),z);
   if(collideWorld(pos,.42))continue;
   const p={c:null,pos,mode:'walk',t,R:null,dir:1,spd:1.4,
    fleeT:0,fv:new V3(),downT:0,hp:60,cash:0,dead:false};
   peds.push(p);
   placePed(p,b,k%5===2,{t,visible:Math.hypot(x-player.pos.x,z-player.pos.z)<118});
   // Allow the local visit scheduler to run before the large city's
   // generic distance-based recycler gets a turn at a newly placed actor.
   p.retryPlacementAt=typeof time==='number'?time+2:2;
   return;
  }
 }
 function district(){
  const key='verve',name='Commonstreet',coast=true,compact=true;
  const mode=['quiet','busy'].includes(qp.get('activity'))?qp.get('activity'):'walk';
  const lane=qp.get('arrival')==='lane',routes=lane?laneWalks:walks;
  function counts(hour){
   if(mode==='quiet')return [0,0];
   if(mode==='busy')return [routes.length,traffic.length];
   if(lane)return [15,7];
   if(hour<5||hour>=23)return [16,7];
   if(hour<7||hour>=20)return [22,10];
   return [32,13];
  }
  const [walkers,drivers]=counts(qp.has('hour')?Number(qp.get('hour')):12);
  const start=qp.get('arrival')==='lane'?{x:238.12,z:288.54,yaw:-Math.PI/2-.055}:
   globalThis.VerveSite?.landing||{x:246.12,z:338,yaw:0};
  const cast=new Set(['Male_Adult_07','Male_Adult_01','Female_Adult_01','Male_Adult_03',
   'Police_Male_01','Medical_Female_01','Business_Male_01','Business_Female_01']);
  // Ocean Drive is also a residential and shopping district. These
  // walkers can cross the whole grid, so load the street wardrobe only.
  if(mode==='busy'||!lane&&mode==='walk')for(const n of ['Male_Adult_08','Female_Adult_07','Female_Adult_05'])cast.add(n);
  const meta={key,name,compact,mode,count,bounds,start,walkers,traffic:drivers};
  const lots=()=>blocks.filter(b=>!b.omitted);
  function seed(){
   // Atmosphere is loaded after the district. Use its resolved clock here.
   const [walkers,drivers]=counts(typeof weather==='undefined'?12:weather.hour);
   meta.walkers=walkers;meta.traffic=drivers;
   const estate=globalThis.EstateReview&&qp.get('arrival')==='estate';
   const car=spawnCar(estate?'volvo240':'sport',cell*4-halfRoad+1.9,STREET_START.z+2.75,0,null);
   paintCar(car,estate?0x0d4a30:0x711b29);car.keep=true;car.heroWanted=!estate;
   if(!estate)globalThis.CoastalCoupe?.mount(car,scene);
   if(mode!=='quiet')for(const row of parked)vehicle(row,false);
   for(let k=0;k<drivers;k++)vehicle(traffic[k],true);
   for(let k=0;k<walkers;k++)pedestrian(routes[k],k);
   updProps(.5,player.pos.x,player.pos.z);
  }
  function describe(){
   return {...meta,roadBounds,built:lots().map(b=>[b.i,b.j]),loadedTemplates:Object.keys(CAST).length,
    vehicles:cars.length,pedestrians:peds.length,streetTiles:STREET_TERRAIN.size,
    ...(globalThis.VerveSite?{revision:VerveSite.revision,closed:VerveSite.closed}:{}),
    physicalBodies:PH.w.bodies.length};
  }
  return {key,name,start,count,bounds,roadBounds,coast,compact,meta,cast,block,node,road,inside,delimit,lots,seed,places,describe};
 }

 // Uphill of the carriageways, the original grid ends against the stone
 // retaining courses. Adjacent runs share a corner and the same face in
 // STATIC, so the collision wall cannot accidentally span a coastal route.
 function retainingWall(vertical,line,lo,hi,sign,course){
  function span(a,b,d0,d1){
   const p=line+sign*d0,q=line+sign*d1,l=Math.min(p,q),r=Math.max(p,q);
   return vertical?{x0:l,x1:r,z0:a,z1:b}:{x0:a,x1:b,z0:l,z1:r};
  }
  function part(mat,a,b,d0,d1,base,top){
   const {x0,x1,z0,z1}=span(a,b,d0,d1);
   plainBox(mat,x0,x1,base,top,z0,z1,{uvm:1});
  }
  // A plinth keys the wall into the road edge. Individual coping stones
  // oversail the masonry behind it. Weep holes and buttresses follow bays.
  const n=Math.ceil((hi-lo)/8.6),bay=(hi-lo)/n;
  STATIC.push({...span(lo,hi,0,.72),y0:-.62,h:course});
  part(MAT.curb,lo,hi,0,.68,-.62,.28);
  for(let i=0;i<n;i++){
   const a=lo+i*bay,b=lo+(i+1)*bay;
   part(MAT.stone,a,b,.11,.67,.28,course-.15);
   part(MAT.column,a,a+.35,.033,.72,.28,course-.15);
   for(let t=0;t<3;t++){
    const l=a+t*bay/3;
    part(MAT.curb,l+.007,l+bay/3-.007,0,.72,course-.15,course);
   }
   const drain=a+bay*.34;
   part(MAT.darkMetal,drain-.084,drain+.084,.082,.116,.37,.47);
  }
 }

 // The banks share a seam at the two western corners. Build them from a
 // single height function and use a denser mesh for the first few metres.
 // The southern slope ends on the basin side of the dock wall, far short
 // of the jetties. The northern slope curls around the end of the beach.
 function hillside(x,z){
  const {x0,z0,z1}=roadBounds,dx=Math.max(x0-x,0),dz=Math.max(z0-z,z-z1,0);
  // Street landings begin and end on actual rows of the terrain mesh.
  // A continuous ramp connects them. Keep the old shipyards near tide level.
  const ramp=(a,b,v)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
  const d=Math.max(dx,dz),dock=z>z1?ramp(382,419,x):0;
  const shelf=1.08+.82*ramp(7,11,d)+4.02*ramp(30,40,d)+6.13*ramp(68,86,d)+
   7.32*ramp(130,156,d)+8.64*ramp(186,220,d);
  const ridge=Math.sin(x*.019+z*.007)+.46*Math.cos(z*.034-x*.017)+.34*Math.sin(x*.061+z*.044);
  const hill=(h,a,b,r,s)=>h*Math.exp(-(((x-a)/r)**2+((z-b)/s)**2));
  const relief=hill(91,-316,156,143,232)+hill(67,169,-352,217,115)+
   hill(98,138,903,208,151)+hill(52,371,794,98,116);
  const headland=ramp(260,393,d)*(11+relief+ridge*7.6);
  const top=1.08+(shelf-1.08)*(1-dock)+headland*ramp(0,130,505-x)*(1-dock);
  // On the northern headland meet the last beach water column. The
  // southern cut instead meets the vertical quay at the basin's x0.
  if(z<z0)return -3+(top+3)*ramp(0,4,width+67-x)*(.12+.88*ramp(0,57,width+67-x));
  return top;
 }
 function land(){
  const {x0,z0,z1}=roadBounds;
  const slopes=[.55,3,7,11,16,22,30,40,52,68,86,106,130,156,186,220,260,306,356,420,498,600,795];
  const west=slopes.map(d=>x0-d).reverse(),lengths=(a,b,spacing)=>{
   const n=Math.ceil((b-a)/spacing);
   return Array.from({length:n},(_,i)=>a+(b-a)*(i+1)/n);
  };
  const material=new THREE.MeshStandardMaterial({map:MAT.grass.map,roughness:.98,
   vertexColors:true,envMapIntensity:.26});
  function patch(X,Z){
   const positions=[],uv=[],colors=[],indices=[];
   for(const z of Z)for(const x of X){
    const y=hillside(x,z);
    const tint=lin(y<.25?0xb7a186:y<6?0xdbccac:y<30?0xafb397:0x91a08b);
    tint.multiplyScalar(.86+.085*(Math.sin(x*.12+z*.13)+Math.cos(x*.07-z*.035)));
    colors.push(...tint.toArray());
    positions.push(x,y,z);
    uv.push(x*.15,z*.15);
   }
   for(let j=1;j<Z.length;j++)for(let i=1;i<X.length;i++){
    const k=i+j*X.length,m=k-X.length;
    indices.push(m-1,k-1,m,m,k-1,k);
   }
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();addGeo(material,g,false);
  }
  const shoreline=[...west,...lengths(x0-.55,width-10,6)];
  patch(west,[z0-.55,...lengths(z0-.55,z1+.55,6)]);
  patch([...shoreline,...lengths(width-10,width+67,3)],slopes.map(d=>z0-d).reverse());
  patch([...shoreline,...lengths(width-10,width+14,3)],slopes.map(d=>z1+d));
 }

 // A low commercial waterfront, residential terraces and a wooded ridge.
 // The hillside owns each datum. Distant art never enters the road network,
 // furniture map, collision index or the playable harbor's mooring list.
 function outerStreets(){
  const T=THREE,{x0,z0,z1}=roadBounds;
  let state=184735;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  const choose=a=>a[Math.floor(rand()*a.length)];
  const grove=[],axis=new T.Vector3(0,1,0),v=new T.Vector3(),p=new T.Vector3();
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,envMapIntensity:.31});
  paint.name='Outer districts · eaves, industry and hillside cover';
  paint.customProgramCacheKey=()=>'outer-districts';
  paint.onBeforeCompile=sh=>{
   const {uSnowCover,uWetness}=climateUniforms;
   Object.assign(sh.uniforms,{uSnowCover,uWetness});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vExposure;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvExposure=max(0.,normal.y);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
    '#include <common>\nvarying float vExposure;uniform float uSnowCover,uWetness;')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.-uWetness*(.11+.13*vExposure)),
      vec3(.73,.78,.81),vExposure*uSnowCover);
     roughnessFactor-=.26*uWetness*vExposure;`);
  };
  const roofTints=[0x884a35,0xb65e41,0x984b32,0xaf6445,0x9e6149,0x724239];
  const render=[0xdba276,0xf1dec1,0xf1e3cc,0xc1cebf,0xcfbfa4,0xe8cd9d,0xaaafa9,0xce9685];
  const granite=0x8b8273,zinc=0x758184,iron=0x3f484c,cream=0xdfd3bb;
  function finish(g,c){
   setColor(g,c);addGeo(paint,g,false);
  }
  function box(c,x0,x1,y0,y1,z0,z1){
   plainBox(paint,x0,x1,y0,y1,z0,z1,{tint:c,shadow:false});
  }
  function beam(c,a,b,w,h=w){
   p.fromArray(a);v.fromArray(b).sub(p);
   const g=new T.BoxGeometry(w,v.length(),h);
   const mid=p.addScaledVector(v,.5);
   g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axis,v.normalize())));
   g.translate(mid.x,mid.y,mid.z);finish(g,c);
  }
  function round(c,x,z,y,h,r,top=r,n=10){
   const g=new T.CylinderGeometry(top,r,h,n);
   g.translate(x,y+h/2,z);finish(g,c);
  }
  function wall(mat,x,z,y,w,d,stories,storey,style,bay,tint){
   // Keep all four faces in a single CityView distance class. A row of
   // separate planes can vanish before its pitched roof on the far hill.
   const h=stories*storey,top=y+h,g=new T.BoxGeometry(w*2,h,d*2);
   const {normal,uv}=g.attributes,ix=g.index.array;
   const walls=[];
   for(let i=0;i<ix.length;i+=3)if(Math.abs(normal.getY(ix[i]))<.5)
    walls.push(ix[i],ix[i+1],ix[i+2]);
   g.clearGroups();g.setIndex(walls);
   for(let i=0;i<uv.count;i++){
    const nx=normal.getX(i),nz=normal.getZ(i);
    const offset=nz>0?0:nx>0?2*w+.37:nz<0?2*w+2*d+.74:4*w+2*d+1.11;
    uv.setXY(i,offset+uv.getX(i)*2*(nx?d:w),y+h*uv.getY(i));
   }
   g.translate(x,y+h/2,z);
   addGeo(mat,setAttrs(g,tint,[rand(),style,storey,bay],[top,y]),true);
   return top;
  }
  // Face the long ridge along the street. Shorter hipped ends on the
  // warehouses leave a recognizable gable above the waterside doors.
  function ridge(x,z,w,d,y,h,vertical,gable=false){
   const g=new T.BoxGeometry(2*w,h,2*d),a=g.attributes.position;
   for(let k=0;k<a.count;k++)if(a.getY(k)>0){
    const end=gable?.996:.64;
    a.setX(k,a.getX(k)*(vertical?.026:end));
    a.setZ(k,a.getZ(k)*(vertical?end:.026));
   }
   g.computeVertexNormals();g.translate(x,y+h/2,z);
   finish(g,gable?choose([0x59676c,0x6a7576,0x76554a]):choose(roofTints));
  }
  // Only the row immediately behind the retaining wall needs full leaf
  // geometry. More distant stands share a single vertex-coloured material.
  const canopy=new T.MeshStandardMaterial({map:MAT.grass.map,vertexColors:true,roughness:.98,envMapIntensity:.18});
  canopy.name='Leeward scrub · olive and cypress';
  function windbreak(x,z,y,size,cypress=false,ridge=false){
   const h=(cypress?10.4:6.5)*size;
   const r=(ridge?11.37:cypress?1.48:3.22)*size;
   const c=lin(choose(cypress?[0x688469,0x617659,0x6f8952]:[0x9eb276,0xb6b475,0x8aa976,0x8b9951,0x8da457]));
   const g=new T.BufferGeometry(),points=[],uv=[],colours=[],indices=[];
   const lean=rand()-.5,offset=rand()*6;
   // Broad masses of brush on the high ground, narrower shelter belts
   // below. Sink the skirts into the banks to follow their local grade.
   const n=ridge?9:6;
   for(let j=0;j<2;j++)for(let k=0;k<n;k++){
    const a=offset+k*2*Math.PI/n,f=.88+.21*Math.sin(k*3.74+offset);
    const width=r*f*(j?(cypress?.74:ridge?.68:1):ridge?1:.51);
    const height=j?h*((cypress?.68:ridge?.59:.79)+.23*Math.sin(a*3.4+lean)):-.61;
    const px=x+Math.cos(a)*width+lean*j*r*.35,pz=z+Math.sin(a)*width;
    const ground=ridge?crest(px,pz):y;
    points.push(px,ground+height,pz);
    uv.push((px+.43*height)*.19,(pz-.75*height)*.19);
    const shade=j?.88+.29*Math.sin(k*1.71+offset):.39;
    colours.push(c.r*shade,c.g*shade,c.b*shade);
    if(j){
     const u=(k+1)%n;
     indices.push(k,k+n,u+n,k,u+n,u,k+n,2*n,u+n);
    }
   }
   points.push(x+lean*r*.49,y+h*1.09,z);
   uv.push(x*.19,z*.19);
   colours.push(c.r*1.17,c.g*1.18,c.b);
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
   g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.computeVertexNormals();addGeo(canopy,g,false);
  }
  function home(x,z,y,w,d,vertical,row,works){
   const step=works?4.36:3.16+.27*rand();
   const floors=works?2:1+Math.floor(rand()*(row===0?3:row===2?5:4));
   const style=works?3:choose([4,4,0,1]);
   const mat=works?MAT.fac.brick_factory:style===0?MAT.fac.concrete:MAT.fac.stucco;
   const base=y+.39;
   box(granite,x-w-.09,x+w+.09,y-.32,base,z-d-.09,z+d+.09);
   const top=wall(mat,x,z,base,w,d,floors,step,style,works?3.42:2.34+.42*rand(),works?0xb3866a:choose(render));
   box(cream,x-w-.19,x+w+.19,top-.15,top+.11,z-d-.19,z+d+.19);
   if(works||rand()<(row===2?.4:.76)){
    ridge(x,z,w+.35,d+.35,top+.095,works?2.33:1.56+rand()*.97,vertical,works);
    if(!works&&rand()<.74){
     const a=x+(rand()-.5)*w,b=z+(rand()-.5)*d;
     box(0xc5b296,a-.38,a+.38,top+.11,top+2.93,b-.32,b+.32);
     box(0x753f33,a-.48,a+.48,top+2.93,top+3.26,b-.39,b+.39);
    }
   }else{
    box(0x68625b,x-w+.1,x+w-.1,top+.11,top+.23,z-d+.1,z+d-.1);
    const roof=top+1.8+1.8*rand();
    box(zinc,x-w*.56,x+w*.18,top+.23,roof,z-d*.32,z+d*.38);
    box(iron,x-w*.56-.13,x+w*.18+.13,roof,roof+.22,z-d*.32-.13,z+d*.38+.13);
   }
  }
  function lookout(x,z,y,hotel){
   const base=y+.48;
   box(granite,x-9.4,x+9.4,y-.38,base,z-8,z+8);
   let cap=wall(MAT.fac.stucco,x,z,base,9.2,7.8,3,3.71,1,2.54,0xe0c39a);
   box(cream,x-9.58,x+9.58,cap-.17,cap+.32,z-8.1,z+8.1);
   if(hotel){
    cap=wall(MAT.fac.concrete,x,z,cap+.32,6.3,6.4,7,3.59,0,2.36,0xe2dfd0);
    box(cream,x-6.65,x+6.65,cap-.17,cap+.38,z-6.68,z+6.68);
    cap=wall(MAT.fac.stucco,x,z,cap+.38,4.9,5,2,3.52,1,2.42,0xd6bd9b);
    box(cream,x-5.2,x+5.2,cap-.17,cap+.41,z-5.2,z+5.2);
    for(const s of [-1,1])for(const t of [-1,1]){
     const a=x+6.36*s,b=z+6.31*t;
     box(0xc4b291,a-.34,a+.34,base,cap-5.3,b-.37,b+.37);
    }
    box(0x556769,x-2.4,x+2.4,cap+.41,cap+3.6,z-2.4,z+2.4);
    beam(iron,[x,cap+3.6,z],[x,cap+13.7,z],.29);
   }else{
    // Open-sided bell chamber with a patinated copper lantern.
    const top=cap+15.1;
    round(0xe6d5af,x,z,cap+.32,14.78,4.88,4.16,8);
    round(cream,x,z,top,.73,4.58,4.58,8);
    for(let k=0;k<8;k++){
     const a=k*Math.PI/4;
     round(cream,x+3.68*Math.cos(a),z+3.68*Math.sin(a),top+.73,4.68,.43,.42,6);
    }
    round(0x6b5640,x,z,top+2.33,3.12,1.32,.69);
    round(cream,x,z,top+5.41,.74,4.6,4.6,8);
    round(0x456967,x,z,top+6.15,5.61,4.68,.79,8);
    round(iron,x,z,top+11.76,2.93,.44,.09,6);
   }
  }
  function terrace(west,line,side,lo,hi,port){
   const site=(u,d)=>west?[line+side*d,u]:[u,line+side*d];
   const xyz=(u,d,y)=>{const [x,z]=site(u,d);return [x,y,z];};
   const mark=(c,a,b,d,e,y,h)=>{
    const [x,z]=site(a,d),[xx,zz]=site(b,e);
    box(c,Math.min(x,xx),Math.max(x,xx),y,h,Math.min(z,zz),Math.max(z,zz));
   };
   // These intervals coincide with rows sampled by land(). Ramps climb
   // obliquely between levels instead of going straight up the steep banks.
   const rows=[[11,30,-11],[40,68,11],[86,130,-11],[156,186,17],[220,260,-14]];
   const cross=[];
   for(let u=lo+36;u<hi-25;u+=77)cross.push(u);
   for(let u=lo+6;u<hi-6;u+=20+rand()*21){
    const [x,z]=site(u,3.9+1.19*rand());
    grove.push([x,z,.76+rand()*.46,rand()<.13?'golden':'mature',hillside(x,z)-.038]);
   }
   for(const [row,[front,back,offset]] of rows.entries()){
    const [cx,cz]=site(lo+12,front),grade=hillside(cx,cz);
    const street=front+4.1,a=lo-street,b=west?hi+street:hi;
    const corners=cross.map(u=>u+offset);
    const tower=west&&row===2?250:port&&row===3?314:null;
    // The outer street wraps the two western corners. A narrow coping
    // runs along the low side of each contour, with gaps at every climb.
    mark(0x545759,a,b,street-2.67,street+2.67,grade-.045,grade+.067);
    mark(0xa0998a,a,b,street+2.68,street+3.82,grade-.04,grade+.146);
    for(const u of corners){
     mark(0x565958,u-2.26,u+2.26,front,back,grade-.062,grade+.085);
     if(row===0)continue;
     const [,previous,shift]=rows[row-1],v=u-offset+shift;
     const y=hillside(...site(v,previous));
     const rise=grade-y,len=front-previous;
     const w=2.26*Math.hypot(len,v-u)/len;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([
      ...xyz(v-w,previous,y+.085),...xyz(v+w,previous,y+.085),
      ...xyz(u-w,front,grade+.085),...xyz(u+w,front,grade+.085)],3));
     g.setIndex(west||side>0?[0,2,1,2,3,1]:[0,1,2,2,1,3]);
     g.computeVertexNormals();finish(g,0x565958);
     beam(granite,xyz(v-w,previous,y+.31),xyz(u-w,front,y+rise+.31),.53,.52);
    }
    let last=a;
    for(const u of [...corners,b+3]){
     if(u-last>3.1)mark(granite,last,u-3,front-.24,front+.29,grade-.59,grade+.59);
     last=u+3;
    }
    if(tower!==null)lookout(...site(tower,front+19),grade,west);
    // The street-facing row has smaller attached houses. Higher up, leave
    // courtyards and planted breaks rather than a second continuous wall.
    const parcels=[a+9,...corners,b-1];
    for(let n=1;n<parcels.length;n++){
     const left=parcels[n-1]+6,right=parcels[n]-6;
     let u=left;
     while(u<right-6){
      const width=Math.min(right-u,7.8+7.6*rand()),mid=u+width*.5;
      u+=width+.65+rand()*2.2;
      if(tower!==null&&Math.abs(mid-tower)<width*.5+11.2)continue;
      const depth=Math.min(7.2,4+rand()*3,(back-front-9.7)*.49);
      const dist=front+9.1+depth+.51*rand();
      const [x,z]=site(mid,dist);
      if(rand()<.12+.065*row){
       for(let k=0;k<3;k++){
        const [a,b]=site(mid+(k-1)*2.54,dist+.84*rand());
        windbreak(a,b,grade,.74+rand()*.67,k!==1);
       }
       continue;
      }
      const w=width*.5-.18;
      home(x,z,grade,west?depth:w,west?w:depth,west,row,port&&row===0&&mid>201);
      if(row>=2&&back-dist-depth>11){
       const [a,b]=site(mid,back-5.6);
       if(rand()<.48)home(a,b,grade,west?4.6:w,west?w:4.6,west,1,false);
       else windbreak(a,b,grade,1+rand()*.66);
      }
     }
    }
   }
  }
  // South of Bay Avenue the basin continues as a separate freight yard.
  // The two stationary cranes sit on piled wharves, outside the boating area.
  function crane(x,z,angle,reach){
   const place=(d,h,s=0)=>[x+Math.cos(angle)*d-Math.sin(angle)*s,h,z+Math.sin(angle)*d+Math.cos(angle)*s];
   const red=0xa75e38,rail=0x644636;
   for(const a of [-1,1])for(const b of [-1,1]){
    beam(rail,place(3.6*a,1.44,3.6*b),place(a*1.56,12.4,b*1.56),.62);
    beam(rail,place(3.6*a,1.44,3.6*b),place(-a*1.56,12.4,b*1.56),.24);
   }
   round(iron,x,z,12.23,1.72,3.64);
   round(red,x,z,13.95,3.49,2.76,2.4,8);
   const top=place(-1.7,25.82),toe=place(1.4,15),tip=place(reach,32.46),heel=place(-7.7,16.9);
   for(const side of [-1,1]){
    beam(rail,place(-2.11,15.46,1.33*side),top,.51);
    beam(red,place(1.2,15,1.12*side),tip,.41);
    beam(rail,heel,place(-.42,15.1,1.02*side),.56);
   }
   beam(iron,heel,top,.16);beam(iron,top,tip,.15);
   const back=place(-6.77,16.42);
   box(iron,back[0]-1.8,back[0]+1.8,15.16,17.74,back[2]-1.77,back[2]+1.77);
   const joint=(f,y)=>place(1.4+(reach-1.4)*f,15+17.46*f+y);
   beam(red,joint(0,1.71),joint(1,1.71),.38);
   beam(red,toe,joint(0,1.71),.33);beam(red,tip,joint(1,1.71),.33);
   for(let j=0;j<10;j++)beam(red,joint(j*.1,j%2?0:1.71),joint((j+1)*.1,j%2?1.71:0),.24);
   beam(iron,tip,place(reach,20.7),.1);
   beam(iron,place(reach,20.12,-1.2),place(reach,20.12,1.2),1.21);
  }
  function shipyard(){
   const edge=HARBOR.basin.x0,quay=1.36;
   box(0x686458,edge-.34,edge+.24,-3.4,1.09,z1+.56,z1+795);
   box(0x928879,420,edge+.5,.79,quay,z1+1,z1+223);
   box(0x494b48,421,428,quay,quay+.038,z1+1,z1+223);
   for(let i=0;i<2;i++){
    const z=z1+(i?121:46),end=edge+(i?39:61);
    box(0x625749,edge+.37,end,.51,1.44,z-8,z+8);
    for(let a=edge+2;a<end;a+=6.6){
     for(const s of [-1,1]){
      const b=z+s*7.18;
      round(0x423e38,a,b,-3.1,4.87,.54,.53,7);
      round(granite,a,b,1.52,.39,.62,.62,7);
     }
    }
    crane(end-12,z,i?1.03:.26,i?15.33:20.23);
    for(let n=0;n<3;n++){
     const cx=edge+4+n*7.7;
     for(let j=0;j<=n%2;j++)box(choose([0x925546,0x516d6d,0xaa844b]),cx,cx+6.72,
      1.44+j*2.47,3.91+j*2.47,z-4.81,z-2.35);
    }
    for(const side of [-1,1]){
     const a=z+side*17;
     const cornice=wall(MAT.fac.brick_factory,440,a,quay,11.4,6.72,2,4.17,3,3.31,0xac8770);
     ridge(440,a,11.75,7.04,cornice,3.17,false,true);
     box(0x344146,451.4,451.56,quay,quay+3.73,a-2.43,a+2.43);
     box(zinc,451.37,454.06,quay+3.73,quay+3.96,a-2.76,a+2.76);
     for(const s of [-1,1])beam(iron,[451.6,quay+2.47,a+s*2.46],[453.86,quay+3.8,a+s*2.46],.16);
    }
   }
   // Silos, an elevated conveyor and the old stack behind the repair sheds.
   for(let k=0;k<5;k++){
    const z=z1+160+k*7.71;
    round(0xc1b9a9,441,z,quay,15.8,3.63,3.63,12);
    round(zinc,441,z,quay+15.8,2.24,3.66,.83,12);
   }
   box(iron,440.4,441.6,quay+18.04,quay+19.26,z1+157,z1+204);
   const head=wall(MAT.fac.concrete,441,z1+201,quay,4.8,5.4,6,3.74,3,2.74,0xbab49f);
   box(iron,435.84,446.16,head,head+.53,z1+195.26,z1+206.74);
   round(0x834633,434,z1+80,quay,26.8,2.35,1.34,12);
   round(0xb08c6b,434,z1+80,quay+26.8,.73,1.6,1.6,12);
   round(iron,434,z1+80,quay+27.53,.7,1.29,1.29,12);
   for(let j=0;j<7;j++)for(let k=0;k<3;k++){
    const x=424+rand()*29,z=z1+235+rand()*20;
    windbreak(x,z,hillside(x,z),1+.7*rand(),k===1);
   }
  }
  terrace(true,x0,-1,z0,z1,false);
  terrace(false,z0,-1,x0,width-11,false);
  terrace(false,z1,1,x0,375,true);
  shipyard();

  // Match the two triangles of each hillside cell under the brush skirt.
  // The high ground uses long chords, so the analytic height alone can
  // place a crown several metres above the visible bank.
  const span=width-10-(x0-.55),nx=Math.ceil(span/6),nz=Math.ceil((z1-z0+1.1)/6);
  const knots=[220,260,306,356,420,498,600];
  function crest(x,z){
   const west=x<x0,dist=west?x0-x:Math.max(z-z1,z0-z);
   const i=knots.findIndex(q=>q>=dist),d0=knots[i-1],d1=knots[i];
   const step=west?(z1-z0+1.1)/nz:span/nx;
   const a=west?z0-.55:x0-.55,u=a+Math.floor(((west?z:x)-a)/step)*step;
   const l=west?x0-d1:u,r=west?x0-d0:u+step;
   const b=west?u:z<z0?z0-d1:z1+d0,t=west?u+step:z<z0?z0-d0:z1+d1;
   const fx=(x-l)/(r-l),fz=(z-b)/(t-b);
   return fx+fz<1?hillside(l,b)*(1-fx-fz)+hillside(r,b)*fx+hillside(l,t)*fz:
    hillside(r,t)*(fx+fz-1)+hillside(l,t)*(1-fx)+hillside(r,b)*(1-fz);
  }
  for(let n=0;n<3;n++)for(let i=0;i<108;i++){
   const d=276+220*rand(),u=rand();
   const x=n===0?x0-d:x0+27+258*u;
   const z=n===0?z0+31+337*u:n===1?z0-d:z1+d;
   if(Math.sin(.064*x+.013*z)+.68*Math.cos(.039*z-.023*x)<-.81)continue;
   windbreak(x,z,crest(x,z),.64+1.17*rand(),false,true);
  }
  startForestSpecies(grove,[],false);
 }
 function delimit(){
  const {x0,z0,z1}=roadBounds;
  retainingWall(true,x0,z0,z1,-1,1.58);
  retainingWall(false,z0,x0-.72,width+63,-1,1.38);
  retainingWall(false,z1,x0-.72,HARBOR.basin.x0,1,1.72);
  land();outerStreets();
 }
 return {width,i0,i1,j0,j1,count,bounds,roadBounds,block,node,road,landing,junction,inside,district};
})();
