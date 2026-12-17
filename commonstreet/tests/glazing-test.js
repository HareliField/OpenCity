// Real shell, walker, renderer batches, contact solver and rigid sweeps. No city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),ctx=vm.createContext({THREE,assert,console,window:{}});
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8'),run=src=>vm.runInContext(src,ctx);
const slice=(name,a,b)=>{const s=read('js/'+name+'.js');run(s.slice(s.indexOf(a),s.indexOf(b)));};
run(read('lib/cannon.js'));
run(`const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,
 lin=c=>new THREE.Color(c).convertSRGBToLinear(),unitBox=new THREE.BoxGeometry(),scene=new THREE.Scene(),
 camera=new THREE.PerspectiveCamera(),QUALITY={level:1},N=1,CELL=64,HALF=8,W=64,
 SIDEANG={N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2},traceCove=()=>1,groundY=()=>.15,noise=()=>{},
 WEATHER_ORIGIN=-96,WEATHER_MAP_SIZE=1024,WEATHER_CELL=1.5,peds=[],weatherCeilings=[],STREET={steps:[]},MAT={fac:{},darkMetal:new THREE.MeshStandardMaterial({color:0x26282b}),
 trim:new THREE.MeshStandardMaterial(),roof:new THREE.MeshStandardMaterial()},
 INTERIORS={materials:{ceiling:MAT.trim,glass:new THREE.MeshPhysicalMaterial({transparent:true})},emitters:[]},blocks=[{x0:8,x1:56,z0:8,z1:56,i:0,j:0,bld:[],residual:[]}],
 block=blocks[0],plainBox=()=>{},topQuad=()=>{};
 let time=0;`);
slice('world','function lrect(','const PASTEL=');
slice('environment/atmosphere','const climateUniforms=','let weatherCover=');

slice('core','function mergeGeos(','function flushBuckets(');
slice('game','function sweepFootprint(','function collideWorld(');
slice('game','function traceBox(','const los=');
slice('buildings/interiors','function addRoomCollider(','function makeFixture(');
for(const id of ['vehicles/phys','streets/street-plan','city-works','city-view','buildings/access','buildings/shop-architecture','buildings/building-construction',
 'buildings/glazing','buildings/suite-interiors'])run(read('js/'+id+'.js'));
run(`
 physInit();
 function markGroundLight(){}
 function registerGroundLight(){}
 function groundLightMaterial(m){return m;}
 const furniture=[];
 function placeRoomFurniture(block,M,kind,u,v,y,[w,h,d]){
  const bounds=lrect(M,u-w/2,u+w/2,v-d/2,v+d/2);furniture.push(bounds);
  block.bld.push({...bounds,y0:y,h:y+h});
 }
 const r={x0:12,x1:28,z0:12,z1:21};
 buildAccessibleShell(block,r,{selected:['N'],kind:'lobby'});
 assert.equal(ACCESS.doors.length,1);
 assert(furniture.length&&furniture.every(p=>p.z0>r.z0+1.8));
 const holder=block.lightsGlazing[0],sash=holder.sashes[0],panel=sash.parts.find(p=>p.role==='glass');
 const x=(panel.x0+panel.x1)/2,z=r.z0,visitor={x,y:.15,z:z-.66};
 const ray=()=>rayWorld(x,z-1,x,z+1,1.46,1.46);
 const walk=()=>!!sweepWalk({x,z:z+1,y:.15},.35,{startX:x,startZ:z-1,continuous:true},true);
 function solid(){
  const hit=new CANNON.RaycastResult();
  PH.w.raycastClosest(new CV(x,1.46,z-1),new CV(x,1.46,z+1),{},hit);
  return hit.hasHit;
 }
 function applyAction(){
  const a=constructionWindowAction(visitor);assert(a,'reachable grip');a.fn();
 }
 function sync(){
  if(!panel.damage?.missing){
   const m=new THREE.Matrix4();panel.draw.batch.getMatrixAt(panel.draw.i,m);
   assert(Math.abs(m.elements[12]-(panel.x0+panel.x1)/2)<.00001);
   assert(Math.abs(panel.shapeOffset.x+holder.body.position.x-m.elements[12])<.00001);
  }
  for(const p of sash.parts)for(const q of holder.parts){
   if(q.sash===sash)continue;
   const overlap=Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0)>1e-7&&Math.min(p.z1,q.z1)-Math.max(p.z0,q.z0)>1e-7&&
    Math.min(p.h,q.h)-Math.max(p.y0,q.y0)>1e-7;
   assert(!overlap,'fixed frame remains clear of the moving profile');
  }
 }
 finishBuildingProxies(true);
 physicalParts(holder);constructionMeshes(x,z);
 assert(walk()&&solid()&&ray()<1);
 const nearCount=block.partMeshes.length;
 const proxyWidth=()=>{
  const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
  return Math.abs(p.getX(vertex+1)-p.getX(vertex));
 };
 const initialWidth=proxyWidth();
 assert(initialWidth>1);
 const occluder={x0:panel.x0-.1,x1:x+.2,z0:z-.34,z1:z-.3,y0:0,h:2.2};
 block.bld.push(occluder);
 assert(!constructionWindowAction(visitor),'a tall obstruction conceals the grip');
 block.bld.pop();
 for(const hz of [24,30,60]){
  QUALITY.level=hz===24?0:hz===30?1:2;
  applyAction();
  for(let i=0;i<hz;i++){
   const dt=i===5?.23:1/hz;advanceSashes(dt,visitor);sync();
  }
  assert.equal(sash.phase,1);assert(!walk()&&!solid());assert.equal(ray(),1);
  if(hz===24){
   constructionMeshes(180,180);
   const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
   assert(Math.abs((p.getX(vertex)+p.getX(vertex+1))/2-x-sash.travel)<.00001);
   constructionMeshes(x,z);sync();
  }
  peds.push({pos:{x,z:z+.11,y:.15}});
  applyAction();
  for(let i=0;i<hz;i++)advanceSashes(1/hz,visitor);
  assert.equal(sash.phase,1,'occupied sill reverses a closing sash');peds.length=0;
  const parcel=new CANNON.Body({mass:3,shape:new CANNON.Box(new CV(.12,.17,.012)),position:new CV(x,1.31,z+.109)});
  PH.w.addBody(parcel);parcel.sleep();applyAction();
  for(let i=0;i<hz;i++)advanceSashes(1/hz,visitor);
  assert.equal(sash.phase,1,'thin sleeping obstruction is not swept through');
  physRemove(parcel);applyAction();
  for(let i=0;i<hz;i++){advanceSashes(1/hz,visitor);sync();}
  assert.equal(sash.phase,0);assert(walk()&&solid());
 }
 // The outside track stays clear of this slim obstruction on the inside
 // track. Meet it on the opening stroke and return without crossing it.
 const stopper=new CANNON.Body({mass:2,shape:new CANNON.Box(new CV(.01,.04,.008)),
  position:new CV(sash.area.x1+.31,1.4,z+.114)});
 PH.w.addBody(stopper);stopper.sleep();applyAction();
 let furthest=0;
 for(let i=0;i<38;i++){
  advanceSashes(1/30,visitor);furthest=Math.max(furthest,sash.travel*sash.phase);
 }
 assert(furthest>0&&furthest<.30&&sash.phase===0);physRemove(stopper);
 const geometry=scene.children.find(m=>m.name.startsWith('Sash rebates'));
 assert(geometry.count>0&&geometry.count<=geometry.instanceMatrix.count);
 assert(Glazing.reflectors.length>0&&Glazing.reflectors.length<=6);
 // A light sustained load exercises multiple solver contacts on the same
 // pane. Steady pressure must not accumulate as a succession of impacts.
 const resting=new CANNON.Body({mass:2,shape:new CANNON.Box(new CV(.11,.12,.10)),
  position:new CV(x,1.5,panel.z0-.1)});
 PH.w.addBody(resting);
 let loaded=0;
 for(let i=0;i<135;i++){
  resting.force.set(0,resting.mass*9.81,8);physStep(1/90);
  if(PH.w.contacts.some(c=>c.si.glazingPane===panel||c.sj.glazingPane===panel))loaded++;
 }
 assert(loaded>90&&!panel.damage,'resting contact is harmless');
 physRemove(resting);
 // The shared weather can change without a camera move or a sash command.
 const colors=mesh=>mesh.instanceColor.array.slice(0,mesh.count*3);
 const dryRails=colors(geometry),dryVersion=geometry.instanceColor.version;
 climateUniforms.uWetness.value=.15;Glazing.step(visitor);
 assert.equal(geometry.instanceColor.version,dryVersion);
 climateUniforms.uWetness.value=.16;Glazing.step(visitor);
 assert.notDeepEqual(colors(geometry),dryRails,'standing still sees wet rail highlights');
 const wetVersion=geometry.instanceColor.version;
 climateUniforms.uWetness.value=.8;Glazing.step(visitor);
 assert.equal(geometry.instanceColor.version,wetVersion,'no redundant upload above the wet threshold');
 climateUniforms.uWetness.value=0;Glazing.step(visitor);
 assert.deepEqual(colors(geometry),dryRails,'standing still sees the rails dry again');
 const impact=(speed,hz=30)=>{
  const b=new CANNON.Body({mass:4,shape:new CANNON.Box(new CV(.095,.12,.099)),
   position:new CV(x,1.5,z-.22),velocity:new CV(.35,0,speed)});
  PH.w.addBody(b);
  for(let i=0;i<hz;i++)physStep(i===1?.21:1/hz);
  physRemove(b);
 };
 for(const hz of [24,30,60]){impact(2,hz);assert(!panel.damage,'gentle contact');}
 impact(6,24);assert(panel.damage&&!panel.damage.missing,'isolated impact retains cracked glass');
 assert(solid()&&walk()&&ray()<1);
 const batch=panel.draw.batch,before=batch.count;
 const other=holder.parts.find(p=>p.role==='glass'&&!p.sash);
 assert(!other.damage);impact(6,60);assert(panel.damage.missing);
 assert.equal(batch.count,before-1);assert(!solid()&&!walk()&&ray()===1);
 assert(!other.damage,'adjacent lite unchanged');
 assert.equal(Glazing.reflectors.length,0,'a failed reflector is immediately retired');
 constructionMeshes(180,180);physRemove(holder.body);holder.body=null;
 Glazing.step({x:180,z:180,y:.15});assert(!geometry.visible);
 assert.equal(proxyWidth(),0,'distant glass does not seal a failed ground panel');
 constructionMeshes(x,z);physicalParts(holder);
 assert(!solid()&&!walk()&&ray()===1);assert.equal(block.partMeshes.length,nearCount);
 time=490;Glazing.step(visitor);assert(!solid(),'maintenance never closes an occupied aperture');
 constructionMeshes(180,180);physRemove(holder.body);holder.body=null;Glazing.step({x:180,z:180,y:.15});
 constructionMeshes(x,z);physicalParts(holder);
 assert(solid()&&walk()&&ray()<1,'offsite maintenance completed after a shift');
 assert.equal(proxyWidth(),initialWidth);
 const a17=new V3(x,1.46,z-.75),b17=new V3(x,1.46,z+.42);
 const struck=Glazing.strike(a17,b17);
 assert(struck&&panel.damage?.missing&&!solid()&&ray()===1,'close strike opens render, rays and physics together');
 assert(!Glazing.strike(a17,b17),'missing glass cannot break twice');
 constructionMeshes(180,180);physRemove(holder.body);holder.body=null;
 time+=359;Glazing.step({x:180,z:180,y:.15});assert(panel.damage);
 time+=2;Glazing.step({x:180,z:180,y:.15});constructionMeshes(x,z);physicalParts(holder);
 assert(!panel.damage&&solid(),'six hours after leaving the area');
 impact(38);assert(panel.damage?.missing,'fixed-step sweep prevents tunnelling through a thin panel');
 // Rebuild a whole upper storey, rather than keeping the old part objects.
 constructionMeshes(180,180);
 const upperRect={x0:32,x1:47,z0:28,z1:44};
 const upper=createStoreys(block,upperRect,.15,3.4,[{mat:MAT.trim,rect:upperRect,style:1,bay:2.9,fh:3.4,h:10.2}]);
 const level=upper.levels[1];physicalParts(level);constructionMeshes(upperRect.x0,upperRect.z0);
 const leaf=level.sashes.find(s=>s.axis==='z'),lite=leaf.parts.find(p=>p.role==='glass');
 const u=(lite.z0+lite.z1)*.5,v=(lite.y0+lite.h)*.5,w=(lite.x0+lite.x1)*.5;
 const carton=new CANNON.Body({mass:8,shape:new CANNON.Box(new CV(.1,.12,.11)),
  position:new CV(w+.35,v,u),velocity:new CV(-12,0,.2)});
 PH.w.addBody(carton);physStep(1/24);assert(lite.damage?.missing);physRemove(carton);
 const duplicate=level.parts.find(p=>p.role==='glass'&&p.side===lite.side&&p!==lite);
 assert(!duplicate.damage);
 constructionMeshes(180,180);physRemove(level.body);level.body=null;releaseStoreyParts(level);
 assert(!level.parts);physicalParts(level);constructionMeshes(35,30);
 const next=level.parts.find(p=>p.paneKey===lite.paneKey);
 assert(next!==lite&&next.damage?.missing&&!next.draw,'upper floor remembers the damaged pane only');
 assert.equal(rayWorld(w+.55,u,w-.55,u,v,v),1);
 for(const quality of [2,0,1,2]){
  QUALITY.level=quality;
  for(let i=0;i<4;i++){
   camera.position.set(38,v,30);camera.rotation.y=i*1.57;camera.updateMatrixWorld();
   CityView.collect(camera.position,quality);Glazing.step(camera.position);
   assert(geometry.count<=geometry.instanceMatrix.count);
   if(quality<2)assert.equal(Glazing.reflectors.length,0);
  }
 }
 // Exercise the authored upper-storey reveal and the cabinet recess. Both
 // are absent in the generated level checked above.
 const shop={i:0,j:0,bld:[]},cabins=[];
 function worksModel(name,x,y,z,dims){cabins.push({name,x,y,z,dims});}
 function frontageMasonry(){}
 Object.assign(SHOP_ELEVATIONS,{brick:MAT.trim,sash:MAT.darkMetal,sill:MAT.trim,panes:new THREE.MeshStandardMaterial()});
 buildUpperShopFront(shop,new THREE.Matrix4().makeTranslation(29,0,18),-6,6,7.6,false);
 assert.equal(cabins.length,1);
 const ac=cabins[0],opening=shop.lightsGlazing.find(g=>g.x0<ac.x&&g.x1>ac.x);
 assert.equal(ac.name,'window-ac');
 assert(opening.parts.every(p=>p.y0>=ac.y+ac.dims[1]-1e-8),'upper sliding track starts above the cabinet');
 const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader,
  vertexShader:THREE.ShaderLib.standard.vertexShader};
 architecturalGlass().onBeforeCompile(shader);
 assert.equal(shader.uniforms.shopMirror,SHOP_REFLECTION.uniforms.shopMirror);
 assert.equal(shader.uniforms.uRain,climateUniforms.uRain);
 assert.equal(shader.uniforms.uCover,climateUniforms.uCover);
 assert(shader.fragmentShader.includes('coverHeight(')&&shader.fragmentShader.includes('paneHash('));
 assert(shader.vertexShader.includes('instanceMatrix')&&shader.vertexShader.includes('paneLocal'));
 const layout=Glazing.layouts.glazing,root=layout.build();
 for(const [index,[label]] of layout.views.entries()){
  for(let j=0;j<40;j++)layout.advance(root,1/60,index);
  root.updateMatrixWorld(true);
  for(const obj of root.children)assert(obj.matrixWorld.elements.every(Number.isFinite));
  const visible=root.children.filter(p=>p.name.includes('glass')&&p.visible);
  assert.equal(visible.length,label==='Missing'?1:2);
  if(label==='Open')assert(visible[0].matrix.elements[12]>.50);
  if(index===8||index===9){
   assert(Math.abs(visible[0].matrix.elements[12])<.05);
   const left=visible[1].matrix.elements[12]-.5*visible[1].matrix.elements[0];
   assert(root.children.some(o=>o.name==='Fixed frame'&&Math.abs(o.matrix.elements[14]-.048)<1e-6&&
    Math.abs(o.matrix.elements[12]+o.matrix.elements[0]/2-left)<1e-6&&o.matrix.elements[5]>2),
    'fixed meeting stile backs the exposed edge through partial travel');
  }
 }
 // A proof sheet switches synchronously while the live slider is mid-stroke.
 const mobile=root.children.find(n=>n.name==='Sliding glass');
 const detail=root.children.find(n=>n.isInstancedMesh);
 // The room-side bead must stand proud of the split pull surround.
 const beadEdges=[],piece=new THREE.Matrix4();
 for(let i=0;i<detail.count;i++){
  detail.getMatrixAt(i,piece);
  const e=piece.elements;
  if(Math.abs(e[0]-.007)<1e-6&&e[5]>2&&e[14]>.12)beadEdges.push(e[14]+e[10]*.5);
 }
 assert.equal(beadEdges.length,2);
 assert(beadEdges.every(z=>Math.abs(z-.1368)<1e-6));
 const study={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader,
  vertexShader:THREE.ShaderLib.standard.vertexShader};
 mobile.material.onBeforeCompile(study);
 layout.advance(root,.5,0);
 layout.advance(root,.25,3);
 layout.advance(root,.042,4);
 const beforeShot=mobile.matrix.clone(),moment=study.uniforms.uSeconds.value,n=detail.count;
 assert(beforeShot.elements[12]>-.6&&beforeShot.elements[12]<.5);
 const proof=layout.beginProof(root);
 for(const index of [...layout.proof,4,6]){
  proof.show(index);
  assert.equal(study.uniforms.uSeconds.value,moment);
  assert.equal(study.uniforms.uRain.value,Number(index===4||index===5));
  assert.equal(mobile.visible,index!==6);
  if(index===3)assert(mobile.matrix.elements[12]>.5);
  else assert(mobile.matrix.elements[12]<-.6);
  if(index===5)assert(detail.count>n);
 }
 for(const [dry,wet] of [[7,10],[8,9]]){
  assert.deepEqual(layout.views[dry].slice(1),layout.views[wet].slice(1),'same inspection pose');
  proof.show(dry);const position=mobile.matrix.clone(),finish=colors(detail);
  proof.show(wet);assert(mobile.matrix.equals(position));assert.notDeepEqual(colors(detail),finish);
  assert.equal(study.uniforms.uSeconds.value,moment);
 }
 proof.restore();
 assert(mobile.matrix.equals(beforeShot)&&mobile.visible&&detail.count===n);
 assert.equal(study.uniforms.uSeconds.value,moment);assert.equal(study.uniforms.uRain.value,1);
 layout.advance(root,.015,4);
 assert(mobile.matrix.elements[12]<beforeShot.elements[12],'wet closing resumes from the exact saved position');
 console.log('Sliding glazing: 24/30/60 Hz + stall, actor/parcel obstruction, passage, fracture, recovery and',layout.views.length,'Workshop views verified.');
`);
