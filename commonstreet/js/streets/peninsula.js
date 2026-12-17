// The address grid stays fixed for saves, utilities and authored sites.
// Links below are entire former carriageways, measured between curb returns.
globalThis.Peninsula=(()=>{
 if(globalThis.DistrictTest||globalThis.CompactCity||globalThis.RoadReview)return null;
 const key=(axis,line,part)=>axis+line+','+part;
 const walks=new Map(),ramps=new Set(),parks=new Map(),paths=[],destinations=[];
 function mall(axis,line,...parts){
  for(const part of parts)walks.set(key(axis,line,part),{axis,line,part});
 }
 // Pocket squares on the north shore, the old brick arcades, and two
 // perpendicular walking streets beneath the Cedar flyover.
 mall('ns',1,0,2);mall('ns',3,0,1);mall('ns',5,0);
 mall('ns',7,0,2,3,6);mall('ns',9,0,1,2,3);
 mall('ns',10,1,2);mall('ns',11,0,4,7);mall('ns',13,6,7);
 mall('ew',2,3,7);mall('ew',4,8);mall('ew',6,12,14);
 mall('ew',8,6,7,11,12,14);mall('ew',9,5,6);
 mall('ew',10,7);mall('ew',12,7,8);
 // Market gardens above the terminal, then the Drydock walks.
 mall('ns',8,9);
 mall('ns',9,12);mall('ns',11,13,14,15);mall('ns',12,14,15);
 mall('ns',13,13,14);mall('ew',14,14);
 const closed=(axis,line,part)=>walks.has(key(axis,line,part))||!!globalThis.Bluffs?.crossing(axis,line,part);
 function blocked(i,j,a,b){
  return i===a?closed('ns',i,Math.min(j,b)):closed('ew',j,Math.min(i,a));
 }
 function park(name,j,...cols){
  for(const i of cols)parks.set(i+','+j,name);
 }
 park('Saltgrass Point',0,6,7,8);
 park('Cedar Banks',1,7,8,9,10);
 park('Tile Court',3,8);
 park('Beacon Gardens',0,14,15);
 park('Palm Parade',6,12,13);
 park('Station Green',8,5,6,7);
 park('Station Green',9,6);
 park('The Steps',12,7,8);
 park('Drydock Crescent',14,9,10,11,12,13);
 park('Glass Beach',7,14,15);
 // Both ramps sit in the median between ground lanes. Each reaches
 // clearance before it crosses the first perpendicular street.
 function flyover(name,i,j,end){
  const x=i*CELL,z=j*CELL,L=(end-i)*CELL;
  ramps.add(key('ew',j,i));ramps.add(key('ew',j+1,end-1));
  // Extend to the far side of each node so westbound traffic can
  // acquire a section before crossing the centre of the junction.
  const foot=[[-6,.029,0],[0,.034,0],[11,.044,0],[16,.24,0],[26,1.54,0],[40,3.87,.05],[54,5.96,1.6],[69,7.14,6.7]];
  const crest=name==='Cedar Rise'?[[94,8.35,16],[129,8.9,32],[164,8.1,48]]:
   [[97,7.7,19],[137,8.32,43],[173,8.7,54],[213,8.09,57]];
  const controls=[...foot,...crest,...foot.slice().reverse().map(([u,h,v])=>[L-u,h,CELL-v])];
  GRADE_PROFILES.push({name,axis:'ew',width:8.5,ends:[[i,j],[end,j+1]],
   points:controls.map(([u,h,v])=>[x+u,h,z+v]),diagonal:true});
 }
 flyover('Cedar Rise',7,1,11);
 flyover('Drydock Arc',9,14,14);
 const ramp=(axis,line,part)=>ramps.has(key(axis,line,part));
 function path(points,width,material,y){
  const tile=newTerrain(false);
  const rows=points.map(([x,z],k)=>{
   const a=points[Math.max(0,k-1)],b=points[Math.min(k+1,points.length-1)];
   const dx=b[0]-a[0],dz=b[1]-a[1],r=width*.5/Math.hypot(dx,dz);
   return [[x-dz*r,y,z+dx*r],[x+dz*r,y,z-dx*r]];
  });
  for(let k=1;k<rows.length;k++)terrainFace(tile,material,[...rows[k-1],rows[k][1],rows[k][0]],false);
  finishTerrain(tile);paths.push({points,width});
 }
 function bollard(x,z){
  cyl(MAT.darkMetal,x,.15,z,.105,.135,.81,9);
  cyl(MAT.trim,x,.82,z,.112,.118,.072,9);
  STATIC.push({x0:x-.135,x1:x+.135,z0:z-.135,z1:z+.135,radius:.135,h:.96});
 }
 function promenade(axis,line,part){
  if(globalThis.Bluffs?.crossing(axis,line,part))return;
  const ew=axis==='ew',tile=newTerrain(true);
  const at=(u,v)=>ew?[part*CELL+u,line*CELL+v]:[line*CELL+v,part*CELL+u];
  const p=(u,v,h)=>{const [x,z]=at(u,v);return [x,h,z];};
  // Short slopes meet the junction flush. The central plaza and side
  // walks have a continuous surface across the former gutter.
  for(const [a,b,ha,hb] of [[8,11,0,.15],[11,53,.15,.15],[53,56,.15,0]]){
   terrainFace(tile,MAT.plaza,[p(a,-8,ha),p(b,-8,hb),p(b,8,hb),p(a,8,ha)]);
  }
  finishTerrain(tile);
  for(const u of [12,52]){
   for(const v of [-3,-1,1,3])bollard(...at(u,v));
   for(const v of [-5.8,5.8]){
    const [x,z]=at(u,v),w=ew?.32:1.8,d=ew?1.8:.32;
    plainBox(MAT.stone,x-w,x+w,.15,.68,z-d,z+d,{uvm:2});
    STATIC.push({x0:x-w,x1:x+w,z0:z-d,z1:z+d,h:.68});
   }
  }
  const bend=((line+part)%2?1:-1)*2.55;
  const track=[];
  for(let k=0;k<=18;k++){
   const u=12+k*40/18;
   track.push(at(u,bend*Math.sin(Math.PI*k/9)*Math.sin(Math.PI*k/18)));
  }
  path(track,3.1,MAT.stone,.166);
  for(const side of [-1,1])for(const u of [21,43]){
   const [x,z]=at(u,side*5.25);
   const a=at(u-5,side*5.25-1.46),b=at(u+5,side*5.25+1.46);
   topQuad(MAT.grass,a[0],b[0],.17,a[1],b[1],3,null,false);
   if(!sampleGrade(x,z,null,2.1))(line>=12?PALMS:TREES).push([x,z,.84]);
  }
  for(const s of [-1,1]){
   const [x,z]=at(32,s*5.2);
   PROPSPOTS.push({type:'bench',x,z,ry:ew?(s>0?Math.PI:0):-s*Math.PI/2});
  }
 }
 function garden(B){
  const name=parks.get(B.i+','+B.j);if(!name)return false;
  const x=B.x0+24,z=B.z0+24,salt=name==='Glass Beach'||name==='Beacon Gardens';
  B.park=true;B.gardenName=name;
  if(!destinations.some(p=>p.name===name)){
   // Land on the north path, away from the viaduct supports and trees.
   destinations.push({name,x,z:z-17,yaw:0});
  }
  topQuad(salt?MAT.sand:MAT.grass,x-20,x+20,.158,z-20,z+20,4,null,false);
  const parity=(B.i+B.j)%2?1:-1;
  const bend=2+(B.i*3+B.j*7)%8;
  const local=[];
  // End each path at the centre of the next walk, with a tangent
  // perpendicular to the curb. Reserve a clear strip under both bridges.
  for(const transverse of [false,true]){
   const points=[];
   for(let k=0;k<=20;k++){
    const u=2*k-20,v=parity*(transverse?-4:bend)*Math.sin(Math.PI*k/20)**2;
    points.push(transverse?[x+v,z+u]:[x+u,z+v]);
   }
   local.push(...points);
   path(points,transverse?2.46:3.73,salt?MAT.planks:transverse?MAT.stone:MAT.plaza,transverse?.183:.17);
  }
  const bridge=name==='Cedar Banks'||name==='Drydock Crescent';
  for(let k=0;k<25;k++){
   const tx=x+(k%5-2)*7.8+srange(-1.75,1.75),tz=z+(Math.floor(k/5)-2)*7.8+srange(-1.75,1.75);
   if(local.some(([a,b])=>Math.hypot(a-tx,b-tz)<4))continue;
   if(bridge)TREE_RESERVE.push([tx,tz,.87]);
   else (salt||B.i>11?PALMS:TREES).push([tx,tz,srange(.72,1.26)]);
  }
  for(const s of [-1,1])PROPSPOTS.push({type:'bench',x:x+14*s,z:z+parity*(3.48+.21*bend),ry:parity>0?Math.PI:0});
  return true;
 }
 // Envelope coordinates in metres inside a normal 40 m building lot.
 // Each unit has at least one street frontage for its door and stair.
 // Dots in the interior are planted islands, clear of the entries.
 const footprints=[
  // Long slab facing the shore with a sheltered forecourt and two shops.
  {units:[[0,40,0,14],[0,13,20,40],[27,40,24,40]],dots:[[17,21],[23,29]]},
  // A staggered pair of buildings across a cut-through.
  {units:[[0,15,0,28],[22,40,9,40]],dots:[[6,34],[31,4],[18,17]]},
  // A terrace of narrow addresses opposite a single deep workshop.
  {units:[[0,12,0,15],[13,26,0,15],[27,40,0,15],[5,36,21,40]],dots:[]},
  // Corner towers across a diagonal square.
  {units:[[0,17,0,18],[19,40,22,40]],dots:[[32,6],[26,11],[6,30],[13,25]]},
  // A courtyard framed by perpendicular wings.
  {units:[[0,13,0,40],[17,40,0,14],[27,40,19,40]],dots:[[18,21],[22,26]]},
  // A single wide mill, the remaining width reserved for loading.
  {units:[[0,26,0,36]],dots:[]},
  // Four corners with a sheltered inner market.
  {units:[[0,17,0,13],[19,40,0,13],[0,14,19,40],[24,40,19,40]],dots:[[18,25],[21,31]]}
 ];
 function parcels(B,R,district){
  if(R.x1-R.x0!==40||R.z1-R.z0!==40)return null;
  const {i,j}=B;
  // Maintain the original Verve and Palm views, including the three
  // surveyed tower roofs, throughout the city and district previews.
  if(i>=3&&i<=5&&j>=2&&j<=6||i>=8&&i<=11&&j>=5&&j<=9)return null;
  const mix=(i*197+j*91+i*j*47+19)%137;
  const dock=district==='docks',coast=district==='beach';
  if(!dock&&!coast&&mix%5===0)return null;
  const forms=dock?[5,1,5,0,3]:coast?[0,1,3,4]:district==='oldtown'?[2,6,4,2]:[6,0,3,1,4,2];
  const f=footprints[forms[mix%forms.length]];
  const at=(u,v)=>{
   if(mix&1)u=40-u;
   if(mix&2)v=40-v;
   if(coast||mix&4)[u,v]=[v,u];
   return [R.x0+u,R.z0+v];
  };
  for(const [u,v] of f.dots){
   const [x,z]=at(u,v);
   topQuad(MAT.grass,x-1.28,x+1.28,.164,z-1.28,z+1.28,2,null,false);
   (coast?PALMS:TREES).push([x,z,.92]);
  }
  return f.units.map(([u0,u1,v0,v1])=>{
   const [a,b]=at(u0,v0),[c,d]=at(u1,v1);
   return {x0:Math.min(a,c),x1:Math.max(a,c),z0:Math.min(b,d),z1:Math.max(b,d)};
  });
 }
 // The seawall is the existing limit of play. The inlet beyond it uses
 // the same wave material, hull lofts and moorings as the working harbor.
 function northBay(){
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(2140,2048,118,96),MAT.water);
  sea.rotation.x=-Math.PI/2;
  sea.position.set(W+66-1070,-.36,-HALF-1024);
  scene.add(sea);REFL.hide.push(sea);
  REFL.waterBounds.push(new THREE.Box3().setFromObject(sea).expandByScalar(2));
  plainBox(MAT.column,-1,W+HALF,-2.4,.01,-HALF-.75,-HALF,{uvm:3});
  // Low, wind-scoured banks. Paired fans of tidal sand wrap the neck
  // of the peninsula and shelter the sail basin to the east.
  function spit(from,to,depth,skew){
   const tile=newTerrain(false);let prev;
   for(let k=0;k<=88;k++){
    const t=k/88,x=lerp(from,to,t);
    const reach=depth*Math.sin(Math.PI*t)**1.43*(.94+.08*Math.cos(t*13)+.035*Math.sin(t*37));
    const h=Math.min(1,reach/14);
    const row=[[x,-.05,-HALF],[x+skew*reach*.3,h*.98,-HALF-reach*.32],
     [x+skew*reach*.6,h*(1.4+.72*Math.cos(23*t)),-HALF-reach*.64],
     [x+skew*reach*.8,h*.48,-HALF-reach*.82],[x+skew*reach,-1.2,-HALF-reach-1]];
    if(prev)for(let r=0;r<4;r++){
     const mat=r<2?MAT.grass:MAT.sand;
     terrainFace(tile,mat,[prev[r],prev[r+1],row[r+1]],false);
     terrainFace(tile,mat,[prev[r],row[r+1],row[r]],false);
    }
    prev=row;
   }
   finishTerrain(tile);
  }
  spit(-360,280,202,.46);spit(315,619,65,-.36);spit(851,1030,97,-.23);
  const timber=MAT.planks,stone=MAT.stone;
  plainBox(timber,713,716,-.16,.27,-97,-8,{uvm:2});
  const paints=[0x306575,0xb1654d,0x255465,0xd6d3b6,0x638279];
  for(let n=0;n<5;n++){
   const z=-24-n*16,w=n===3?34:25;
   const dock={z0:z-.94,z1:z+.94};
   plainBox(timber,714-w,714+w,-.12,.25,dock.z0,dock.z1,{uvm:2});
   for(const side of [-1,1]){
    for(const x of [714-w,714+w])cyl(MAT.wood,x,-1.8,z+side*.86,.15,.19,2.58);
    for(const end of [-1,1]){
     if((n+side*end)%3===0)continue;
     const k=2*n+side+end+2;
     buildMooredBoat({x:714+end*(12+n%3*4),beam:2.62+(k%3)*.25,length:8.6+k%4,
      side,type:['sail','fishing','sail','work','launch'][k%5],color:paints[k%5]},dock);
    }
   }
  }
  // A stepped rubble mole leaves an entrance on the west side.
  for(let i=0;i<31;i++){
   const x=823-i*5.42,z=-121+Math.max(0,12-i)**2*.41;
   plainBox(stone,x-3.1,x+3.1,-1.3,.54,z-4.1,z+4.1,{uvm:2});
   for(let k=0;k<5;k++){
    const g=new THREE.DodecahedronGeometry(1.94+.32*Math.cos(i*7+k),0);
    g.rotateX(i*.63);g.rotateZ(k*1.4);g.translate(x+Math.sin(k*2)*1.8,-.22,z-5+k*2.4);
    addGeo(MAT.column,g,true);
   }
  }
  for(const [x,z] of [[660,-121],[713,-96]]){
   cyl(MAT.whiteMetal,x,.25,z,.31,.59,4.9,10);
   cyl(MAT.darkMetal,x,5.15,z,.71,.71,.14,10);
   cyl(MAT.whiteMetal,x,5.29,z,.31,.31,.69,10);
  }
 }
 function draw(g,k){
  g.save();g.scale(k,k);g.translate(HALF,HALF);
  for(const {axis,line,part} of walks.values()){
   const u=part*CELL+HALF,v=line*CELL-HALF;
   g.fillStyle='#577253';
   if(axis==='ew')g.fillRect(u,v,CELL-2*HALF,2*HALF);
   else g.fillRect(v,u,2*HALF,CELL-2*HALF);
  }
  g.strokeStyle='#b8b89a';g.lineJoin='round';
  for(const {points,width} of paths){
   g.lineWidth=width;g.beginPath();g.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
   g.stroke();
  }
  globalThis.Bluffs?.draw(g);
  g.restore();
 }
 return {closed,blocked,ramp,garden,promenade,draw,northBay,parcels,destinations};
})();
