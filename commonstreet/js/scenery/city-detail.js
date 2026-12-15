/* Reference scenery and low-detail silhouettes share placement and bounds. */
const CITY_DETAIL={fallbacks:new Map(),prototypes:new Map()};

function detailPrototype(id,distant=false){
 if(id==='condenser-bank')id='roof-condenser';
 if(id==='patisserie-case')id='bakery-counter';
 const key=distant?id+':far':id;
 if(CITY_DETAIL.prototypes.has(key))return CITY_DETAIL.prototypes.get(key);
 const parts=[];
 const part=(geo,color,x,y,z)=>{
  geo.translate(x,y,z);setColor(geo,color);parts.push(geo);
 };
 const box=(color,x,y,z,w,h,d)=>part(new THREE.BoxGeometry(w,h,d),color,x,y,z);
 const drum=(color,x,y,z,top,foot,h)=>part(new THREE.CylinderGeometry(top,foot,h,12),color,x,y,z);
 // Keep the silhouette and original finishes after small fittings become subpixel.
 if(distant){
  if(id==='roof-condenser'){
   box(0xbab8ac,0,.53,0,.98,.79,.92);
   box(0x656761,0,.49,0,.85,.60,.95);
   for(const x of [-.24,.24])box(0x494d49,x,.938,0,.36,.031,.36);
  }else if(id==='roof-cistern'){
   drum(0x836449,0,.39,0,.49,.49,.77);drum(0x494846,0,.875,0,.025,.53,.25);
  }else if(id==='intermodal-container'){
   box(0xe3e0d6,0,.50,0,1,1,1);
  }else if(id==='garden-laurel'){
   for(const sign of [-1,1])part(new THREE.IcosahedronGeometry(1,0).scale(.36,.32,.43),
    sign<0?0x515b3c:0x606a43,.16*sign,.54+.056*sign,0);
  }else return null;
 }else if(id==='garden-laurel'){
  for(let j=0;j<17;j++){
   const turn=j*2.39996,r=(1-j/18)*.33;
   const tuft=new THREE.IcosahedronGeometry(1,0).scale(.18+j%4*.012,.14+j%3*.016,.16+j%3*.013);
   tuft.rotateY(turn);tuft.rotateZ(.13*Math.sin(turn));
   part(tuft,[0x4b5338,0x515b3c,0x606a43,0x77764a][j%4],Math.cos(turn)*r,.35+j*.025,Math.sin(turn)*r);
  }
  drum(0x59523e,0,.16,0,.023,.042,.32);
 }else if(id==='garden-sash-frame'){
  for(const sign of [-1,1]){
   box(0xc8c2b6,sign*.48,.5,0,.041,1,.73);
   box(0xc8c2b6,0,sign<0?.032:.968,0,1,.063,1);
  }
 }else if(id==='garden-sash-pane'){box(0xffffff,0,.5,0,.944,.925,.08);
 }else if(id==='galvanized-roof-vent'||id==='factory-skylight'){
  box(0x4d4a43,0,.064,0,1,.128,1);box(0x93978e,0,.45,0,.83,.68,.84);
  box(id==='factory-skylight'?0x899a9c:0x92958e,0,.84,0,.97,.28,.95);
 }else if(id==='intermodal-container'){
  for(const side of [-1,1]){
   box(0xe6e1d4,0,.50,side*.482,.988,.91,.031);
   box(0xdad7ce,0,.973,side*.48,.998,.054,.039);
   box(0xccc8bd,0,.032,side*.48,.998,.064,.039);
   for(let i=0;i<20;i++)box(0xe7e6dc,-.471+i*.0495,.51,side*.492,.020,.88,.016);
   for(const end of [-.496,.496])box(0xc5c1b5,end,.5,side*.479,.009,.99,.042);
   box(0xd9d5c8,.495,.50,side*.234,.008,.902,.453);
   for(const z of [.12,.352])box(0xc6c4b8,.498,.5,side*z,.004,.88,.012);
  }
  box(0xdad7cd,0,.986,0,.985,.026,.96);box(0xb5a799,0,.041,0,.987,.068,.96);
  box(0xdcd9cf,-.494,.50,0,.011,.93,.94);
 }else if(id==='cargo-pallet'){box(0x907855,0,.50,0,1,1,1);
 }else if(id==='quay-drum'){drum(0x7f8780,0,.50,0,.49,.49,1);
 }else if(id==='hardware-stock-rack'){
  for(const x of [-.48,.48])for(const z of [-.45,.45])box(0x50626a,x,.5,z,.016,1,.034);
  for(const y of [.10,.37,.65,.89])box(0x9c9f96,0,y,0,.98,.023,.94);
  for(let k=0;k<10;k++)box(0x897f63,-.38+(k%5)*.19,.24+Math.floor(k/5)*.28,0,.13,.19,.52);
 }else if(id==='municipal-pump'){
  box(0x474a45,0,.08,0,1,.16,.94);drum(0x416461,-.23,.43,0,.25,.26,.45);drum(0x4d716a,.25,.45,0,.22,.27,.54);
 }else if(id==='grocery-cooler'){
  box(0x888b85,0,.49,-.06,.99,.98,.83);box(0x404744,0,.54,.377,.90,.73,.018);
  for(let k=0;k<4;k++)box(0xb1afa4,0,.22+k*.18,.392,.88,.011,.018);
 }else if(id==='roof-cistern'){
  drum(0x836449,0,.39,0,.49,.49,.77);drum(0x494846,0,.875,0,.025,.53,.25);
  for(const y of [.12,.41,.72])drum(0x444342,0,y,0,.503,.503,.021);
 }else if(id==='roof-condenser'){
  for(const z of [-.32,.32])box(0x655f56,0,.056,z,.97,.11,.082);
  box(0xbab8ac,0,.53,0,.98,.79,.92);
  for(const z of [-.462,.462]){
   box(0x494d49,0,.49,z,.85,.60,.014);
   for(let k=0;k<7;k++)box(0x929791,0,.222+k*.081,z*1.018,.83,.018,.019);
  }
  for(const x of [-.24,.24]){
   drum(0x3c3e39,x,.938,0,.206,.206,.031);
   for(const radius of [.088,.165,.206])part(new THREE.TorusGeometry(radius,.006,5,18).rotateX(Math.PI/2),0xafa89a,x,.957,0);
  }
 }else if(id==='rescue-hut'){
  box(0xe6dac8,-.11,.65,0,.50,.38,.72);box(0x576b73,-.11,.70,.366,.33,.16,.018);
  for(const x of [-.31,.10])for(const z of [-.30,.30])box(0x796654,x,.24,z,.035,.48,.034);
  part(new THREE.ConeGeometry(.48,.18,4).rotateY(Math.PI/4),0x965747,-.11,.91,0);
  for(let k=0;k<9;k++)box(0x887664,.12+k*.044,.46-k*.052,.07,.06,.036,.36);
 }else if(id==='enamel-pendant'){
  drum(0x282726,0,.40,0,.14,.50,.69);drum(0x383530,0,.82,0,.13,.13,.30);drum(0xe2d6b8,0,.06,0,.47,.47,.045);
 }else if(id==='bakery-counter'){
  box(0x72533d,0,.30,0,.98,.57,.96);box(0xb4af99,0,.73,-.18,.94,.43,.52);
  for(const y of [.54,.73,.91])box(0xb9a17d,0,y,.09,.93,.042,.74);
  for(const x of [-.47,.47])box(0x605848,x,.72,.34,.035,.49,.035);
 }else if(id==='pantry-shelf'){
  box(0x49392e,0,.49,-.45,.98,.97,.11);
  for(const x of [-.47,.47])box(0x604b38,x,.5,0,.055,.98,.95);
  for(let i=0;i<5;i++){
   const y=.10+i*.20;box(0x76573c,0,y,.01,.98,.034,.96);
   for(let j=0;j<6;j++)box([0x87705a,0x9c8263,0x67765e][(i+j)%3],-.37+j*.15,y+.075,.16,.10,.10,.41);
  }
 }else if(id==='salon-plant'){
  drum(0xb1a79a,0,.15,0,.25,.18,.30);
  for(const [x,y,z,r] of [[0,.72,0,.24],[-.17,.63,.12,.23],[.18,.61,-.06,.25],[.05,.87,.05,.15]])
   part(new THREE.IcosahedronGeometry(r,1),0x536a45,x,y,z);
 }else if(id==='post-box'){
  box(0x365779,0,.55,0,.93,.62,.93);drum(0x365779,0,.84,0,.39,.45,.20);
  for(const x of [-.35,.35])for(const z of [-.30,.30])box(0x34383b,x,.13,z,.075,.26,.065);
 }else if(id==='shop-register'){
  box(0x4f514d,0,.10,0,.77,.16,.88);box(0x373c3b,0,.47,0,.20,.67,.28);
  box(0x464b48,0,.70,0,.97,.55,.09);
 }else if(id==='produce-crate'){
  box(0x826347,0,.39,0,.98,.73,.95);
  for(const x of [-.29,0,.29])for(const z of [-.25,.12])part(new THREE.IcosahedronGeometry(.16,0),0xc89238,x,.79,z);
 }else if(id==='laundry-basket'||id==='leather-holdall'){
  box(id==='laundry-basket'?0xdbd8cc:0x806345,0,.47,0,.92,.82,.84);
 }else{return null;}
 const g=mergeGeos(parts);parts.forEach(p=>p.dispose());CITY_DETAIL.prototypes.set(key,g);return g;
}

function detailFallback(id,x,y,z,dims,angle,material=null){
 const geo=detailPrototype(id);if(!geo)return null;
 const key=id+':'+(material?.uuid||'')+':'+Math.floor(x/128)+':'+Math.floor(z/128);
 let batch=CITY_DETAIL.fallbacks.get(key);
 if(!batch){batch={geo,material,far:detailPrototype(id,true),items:[],mesh:null};CITY_DETAIL.fallbacks.set(key,batch);}
 const M=new THREE.Matrix4().makeRotationY(angle);M.scale(new V3(...dims));M.setPosition(x,y,z);
 const item={M,slot:batch.items.length};batch.items.push(item);
 return visible=>{
  const {mesh,items}=batch;
  if(!mesh||visible===(item.slot>=0))return;
  // Submit just the live prefix. A zero-scale matrix would still run every vertex.
  if(visible){
   item.slot=mesh.count++;items[item.slot]=item;
   mesh.setMatrixAt(item.slot,M);mesh.instanceMatrix.needsUpdate=true;
  }else{
   const last=items[--mesh.count];
   if(last!==item){
    last.slot=item.slot;items[last.slot]=last;
    mesh.setMatrixAt(last.slot,last.M);mesh.instanceMatrix.needsUpdate=true;
   }
   items.pop();item.slot=-1;
  }
  mesh.visible=mesh.count>0;
 };
}
function finishCityDetail(){
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.10});
 for(const batch of CITY_DETAIL.fallbacks.values()){
  const mesh=new THREE.InstancedMesh(batch.geo,batch.material||material,batch.items.length);
  const bounds=new THREE.Box3(),local=new THREE.Box3(),box=new THREE.Box3();
  for(const geo of [batch.geo,batch.far])if(geo){
   if(!geo.boundingBox)geo.computeBoundingBox();
   local.union(geo.boundingBox);
  }
  batch.items.forEach(({M},i)=>{mesh.setMatrixAt(i,M);bounds.union(box.copy(local).applyMatrix4(M));});
  // This version of three uses the geometry bound for frustum tests on instanced meshes.
  const sphere=bounds.getBoundingSphere(new THREE.Sphere());
  mesh.geometry=batch.geo=geometryWithBounds(batch.geo,sphere);
  if(batch.far)batch.far=geometryWithBounds(batch.far,sphere);
  batch.bounds=bounds;mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=true;mesh.castShadow=!mesh.material.transparent;mesh.frustumCulled=true;batch.mesh=mesh;scene.add(mesh);
 }
 updateDetailLOD(caseCamera.focus||player?.pos||camera.position);
}
function updateDetailLOD(view){
 const reach=QUALITY.level===0?68:QUALITY.level===1?90:125;
 for(const batch of CITY_DETAIL.fallbacks.values()){
  if(batch.far)batch.mesh.geometry=batch.bounds.distanceToPoint(view)<reach?batch.geo:batch.far;
 }
}
function retailPhoto(index,M,x,y,z,w,h,room){
 const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
 const u=index%4,v=3-Math.floor(index/4);
 for(let i=0;i<uv.count;i++)uv.setXY(i,(u+.008+uv.getX(i)*.984)/4,(v+.008+uv.getY(i)*.984)/4);
 geo.translate(x,y,z);if(M)geo.applyMatrix4(M);addGeo(roomLightMaterial(CITY_DETAIL.shopFinish,room),geo,false);
}
function framedShopPrint(index,M,x,y,z,w,h){
 plainBox(INTERIORS.materials.darkWood,x-w/2-.030,x+w/2+.030,y-h/2-.030,y+h/2+.030,z-.055,z,{M});
 retailPhoto(index,M,x,y,z+.003,w,h);
}
function stockCooler(x,y,z){
 worksModel('grocery-cooler',x,y,z,[1.80,2.13,.86]);
}
function basketOnShelf(x,y,z){
 const m=INTERIORS.materials,geo=new THREE.CylinderGeometry(.235,.18,.18,24,1,true);
 const uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(3.015+uv.getX(i)*.97)/4,(2.015+uv.getY(i)*.97)/4);
 geo.scale(1,1,.77);geo.translate(x,y+.09,z);addGeo(CITY_DETAIL.shopFinish,geo,true);
 cyl(m.darkWood,x,y+.01,z,.17,.17,.016,18);
 const handle=new THREE.TorusGeometry(.19,.014,6,20,Math.PI);
 handle.scale(1,1.23,1);handle.translate(x,y+.18,z);addGeo(m.darkWood,handle,true);
}
function dressMarketWindows(){
 const w=CITY_WORKS,m=w.m,store=INTERIORS.materials,y=w.levels[1],frontZ=w.market.z1;
 const frontage=globalThis.MarketFrontage?.(y,frontZ);
 // Window islands and bread tables line the display glass while both entrances retain straight approaches.
 for(const [x,produce] of [[334.1,true],[346.6,true],[352.0,false],[367.5,false]]){
  const z=frontZ-2.38;
  if(!produce){worksModel('patisserie-case',x,y,z,[2.83,1.40,.92]);continue;}
  if(frontage){frontage.counter(x,z);continue;}
  worksSolid(worksRect(x-1.43,x+1.43,z-.53,z+.53),y,y+.73,store.darkWood);
  retailPhoto(8,null,x,y+.40,z+.533,2.77,.56);
  plainBox(store.cream,x-1.48,x+1.48,y+.73,y+.79,z-.56,z+.56);
  for(const dx of [-.77,.27])worksModel('produce-crate',x+dx,y+.79,z,[.86,.46,.62],0,false);
 }
 for(const x of [338.7,340.6,342.5])stockCooler(x,y,350.96);
 for(const x of [347.2,357.0]){
  // Keep a basket high enough to remain supported by the actual shelf.
  worksModel('pantry-shelf',x,y,366.1,[1.80,1.56,.48],Math.PI/2);
  basketOnShelf(x,y+1.56,366.1);
 }
 if(frontage){frontage.finish();return;}
 for(const x of [336.3,361.4])framedShopPrint(1,null,x,2.69,353.74,.83,.96);
 // Three fittings on the inside face of the south glazing, visible from the pavement.
 retailPhoto(3,null,340.93,1.85,frontZ-.13,.40,.24);
 retailPhoto(3,null,360.87,1.85,frontZ-.13,.40,.24);
 for(const x of [333.3,345.7,354.8,366.5]){
  plainBox(store.darkWood,x-.40,x+.40,2.02,2.046,frontZ-.52,frontZ-.21);
  for(const dx of [-.29,.29])worksBeam(m.iron,[x+dx,2.046,frontZ-.38],[x+dx,2.42,frontZ-.38],.010);
  retailPhoto(4,null,x,2.22,frontZ-.375,.62,.31);
 }
}
function dressReferenceShop(block,row,M,u0,u1,height,roomDepth){
 const w=u1-u0,center=(u0+u1)/2,angle=Math.atan2(M.elements[8],M.elements[10]),m=CITY_WORKS.m;
 const model=(id,u,y,v,dims,turn=0,solid=false)=>{
  const p=lpt(M,u,v);worksModel(id,p.x,y,p.z,dims,angle+turn,solid);
 };
 const line=(mat,x0,x1,y0,y1,z0,z1)=>plainBox(mat,x0,x1,y0,y1,z0,z1,{M,uvm:1.0});
 // A shallow cornice, drip mould, stone fascia and sill shadows carry across adjoining shops.
 for(const y of [4.07,height-.42])line(m.stone,u0-.04,u1+.04,y,y+.10,-.17,.18);
 for(const x of [u0+.43,u1-.43]){
  line(MAT.metal,x-.030,x+.030,.28,height-.55,.025,.091);
  for(const y of [2.1,5.8,9.3])if(y<height)line(m.iron,x-.065,x+.065,y,y+.055,.015,.113);
 }
 dressShopDisplay(row,M,u0,u1);
 const back=-roomDepth;
 if(row===RETAIL.cafe||row===RETAIL.donuts)framedShopPrint(1,M,center,2.76,back+.27,.72,.91);
 if(row===RETAIL.barber)framedShopPrint(2,M,center,2.91,back+.27,1.77,.58);
 if(row===RETAIL.studio||row===RETAIL.books)framedShopPrint(0,M,u1-.87,2.37,back+.32,.58,.75);
 retailPhoto(3,M,center+1.35,1.87,-.069,.36,.21);
 if(row===RETAIL.studio)for(const x of [u0+1.72,center+1.12,u1-1.72])model('manicure-tools',x,1.102,3.1,[.76,.492,.32]);
 if(row===RETAIL.tailor){
  for(const x of [u0+1.02,u0+2.94]){
   line(MAT.wood,x-.68,x+.68,2.29,2.35,back+.11,back+.79);
   line(m.fabric,x-.53,x+.53,2.35,2.57,back+.18,back+.69);
   retailPhoto(6,M,x,2.46,back+.692,1.04,.21);
  }
 }
 if(row===RETAIL.books||row===RETAIL.cafe){
  const at=lpt(M,u0+.94,-.68);
  PROPSPOTS.push({type:'menu',x:at.x,z:at.z,ry:angle+.10,variant:row===RETAIL.books?1:2,
   site:'board-'+Math.round(at.x)+'-'+Math.round(at.z)});
 }
 if(row===RETAIL.deli)for(const x of [u0+1.0,u0+2.1])model('produce-crate',x,.17,-.58,[.87,.59,.65],0,true);
 if(row===RETAIL.laundry)model('laundry-basket',u0+2.1,1.106,3.43,[.53,.30,.43]);
 if(row===RETAIL.tailor)model('leather-holdall',u0+.98,2.36,6.12,[.53,.30,.25]);
 if(row===RETAIL.cafe)model('strelitzia-planter',u1-.87,.17,-.59,[.59,1.45,.57],.28,true);
}
function dressReferenceHouse(B,L,height){
 const f=lotFace(L,L.side),M=f.matrix,edge=f.width/2;
 plainBox(CITY_WORKS.m.enamel,-edge-.18,edge+.18,height-.06,height+.07,.08,.22,{M});
 plainBox(MAT.metal,edge-.24,edge-.17,.19,height,.11,.18,{M});
 if((B.i+B.j+Math.round(L.x0))%3===0){
  const u=-edge+.74,p=lpt(M,u,-.13);
  worksModel('service-meter',p.x,.18,p.z,[.33,1.20,.21],Math.atan2(M.elements[8],M.elements[10]),false);
 }
 if((B.i+B.j+Math.round(L.x1))%4===0){
  const p=lpt(M,edge*.48,Math.min(f.depth*.42,3.4));
  plainBox(CITY_WORKS.m.brick,p.x-.37,p.x+.37,height+.15,height+2.45,p.z-.30,p.z+.30,{uvm:.8});
  plainBox(CITY_WORKS.m.stone,p.x-.43,p.x+.43,height+2.43,height+2.56,p.z-.36,p.z+.36,{uvm:1});
 }
}
function buildCityDetail(){
 for(const B of blocks){
  if(B.dist==='suburb'||B.dist==='docks'||B.park||(B.i*5+B.j*3)%11!==0)continue;
  const x=B.x0+1.12,z=B.z1-8.2;
  // Photo 092 places three cycle stands together in the furnishing strip.
  if(TREES.some(p=>Math.abs(p[0]-x)<1.6&&Math.abs(p[1]-z)<3.25))continue;
  if(PROPSPOTS.some(p=>Math.abs(p.x-x)<1.5&&Math.abs(p.z-z)<3.25))continue;
  PROPSPOTS.push({type:'postbox',x:x+.04,z:z+2.64,ry:-Math.PI/2});
  for(const offset of [-1.15,0,1.15]){
   const cz=z+offset,radius=.30,up=.65;
   for(const dx of [-radius,radius])worksBeam(MAT.metal,[x+dx,.15,cz],[x+dx,up,cz],.032);
   const arch=new THREE.TorusGeometry(radius,.032,6,12,Math.PI);
   arch.translate(x,up,cz);addGeo(MAT.metal,arch,true);
   STATIC.push({x0:x-radius-.032,x1:x+radius+.032,z0:cz-.033,z1:cz+.033,y0:.15,h:up+radius});
  }
 }
 for(const z of [117,628])worksModel('life-ring-station',W+28.1,.022,z,[.70,1.46,.31],-Math.PI/2);
 for(const [x,z,yaw] of [[W+33,120,0],[W+42,630,Math.PI],[W+44,W*.18,0],
  [W+44,W*.38,Math.PI],[W+44,W*.68,0],[W+44,W*.77,Math.PI]])buildBeachLookout(x,z,yaw);
}

function buildBeachLookout(x,z,yaw){
 const ground=coastalSandHeight(x,z)+.002,M=new THREE.Matrix4().makeRotationY(yaw);M.setPosition(x,0,z);
 const center=lpt(M,.26025,0);
 worksModel('rescue-hut',center.x,ground,center.z,[5.0205,4.6944,2.84],yaw,false);
 const box=(x0,x1,z0,z1,base,top,deck=false)=>{
  const r=lrect(M,x0,x1,-z1,-z0);
  STATIC.push({...r,y0:ground+base,h:ground+top,walkIgnore:deck});
  if(deck)STREET.steps.push({...r,y:ground+top,elevated:true});
 };
 box(-2.03,.45,-1.265,1.265,1.83,1.98,true);
 for(let j=0;j<10;j++){
  const cx=.56+j*.232,top=1.95-j*.194;
  box(cx-.1225,cx+.1225,-.37,.63,top-.08,top,true);
  for(const rz of [-.37,.63])box(cx-.116,cx+.116,rz-.026,rz+.026,top,top+.91);
 }
 for(const u of [-1.83,.25])for(const v of [-1.02,1.02])box(u-.08,u+.08,v-.08,v+.08,0,1.98);
 for(const v of [-.91,.91])box(-1.86,.28,v-.055,v+.055,1.98,3.90);
 box(-1.88,-1.77,-.92,.92,1.98,3.90);
 for(const v of [-.715,.715])box(.18,.295,v-.21,v+.21,1.98,3.90);
 box(-2.25,.67,-1.42,1.42,3.887,3.984);
}

function initRetailFascias(){
 const shopTexture=TLD.load('tex/reference-shop-fittings.jpg');shopTexture.encoding=THREE.sRGBEncoding;shopTexture.anisotropy=8;
 CITY_DETAIL.shopFinish=new THREE.MeshStandardMaterial({map:shopTexture,roughness:.62,metalness:.06});
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const shops=[
  [RETAIL.laundry,'Wash House Laundromat','WASH · DRY · FOLD','#374c69'],
  [RETAIL.donuts,'Night Shift Donuts','BAKERY & COFFEE','#723e48'],
  [RETAIL.books,'Paper & Pine Books','BOOKS · COFFEE','#434b45'],
  [RETAIL.studio,'Verve Nail Studio','NAILS & BEAUTY','#794e5c'],
  [RETAIL.deli,'Ferris Market','GROCERIES · PRODUCE','#385647'],
  [RETAIL.tailor,'Juniper Tailor','ALTERATIONS','#303e53'],
  [RETAIL.cafe,'Maré Coffee Co.','COFFEE · PASTRIES','#38514d'],
  [RETAIL.barber,'Coastal Barber','CUTS & SHAVES','#34363a']
 ];
 for(let i=0;i<shops.length;i++){
  const [row,title,sub,color]=shops[i],y=i*128;
  ctx.fillStyle=color;ctx.fillRect(0,y,1024,128);
  ctx.fillStyle='rgba(255,249,225,.34)';ctx.fillRect(10,y+12,1004,1);ctx.fillRect(10,y+114,1004,1);
  ctx.fillStyle='#f2e7ce';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=(row===RETAIL.donuts?'italic ':'')+'56px Georgia, serif';ctx.fillText(title,463,y+64,665);
  ctx.font='14px Arial, sans-serif';ctx.fillText(sub,877,y+65,188);
  row.fasciaV=[1-(y+126)/1024,1-(y+2)/1024];row.fasciaColor=color;
 }
 CITY_DETAIL.fasciaMaterial=new THREE.MeshStandardMaterial({map:ctex(canvas),roughness:.68,metalness:.12});
}
function referenceFascia(row,M,u0,u1,y){
 const width=u1-u0-.46,height=.72;
 const geo=new THREE.PlaneGeometry(width,height);
 const uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),lerp(row.fasciaV[0],row.fasciaV[1],uv.getY(i)));
 geo.translate((u0+u1)/2,y,.113);geo.applyMatrix4(M);addGeo(CITY_DETAIL.fasciaMaterial,geo,false);
}
