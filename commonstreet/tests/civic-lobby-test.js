// Two occupied floors in the normal and reversed side frames. No city boot.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),labels=[],noop=()=>{};
const document={createElement:()=>({getContext:()=>({
 clearRect:noop,fillRect:noop,strokeRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,
 arc:noop,ellipse:noop,fill:noop,save:noop,restore:noop,translate:noop,scale:noop,rotate:noop,
 fillText:s=>labels.push(s),createLinearGradient:()=>({addColorStop:noop})
})})};
const ctx=vm.createContext({THREE,window:{},console,document,assert,noop});
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
const hospitality=process.argv.includes('--hospitality');
if(hospitality){
 Object.assign(ctx,{location:{hostname:'localhost',search:'?hospitality=review'},URLSearchParams});
 run(read('js/places/hospitality-review.js'));
 assert(ctx.HospitalityReview);
}
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(),cash:10,hp:91};
 const CELL=64,N=16,SW=4,W=1024,HALF=8,QUALITY={level:0},LOWSHADOW=true,weather={lamps:0},weatherCeilings=[];
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{stucco:mat},darkMetal:mat,metal:mat,trim:mat,stone:mat};
 const plainBox=noop,topQuad=noop,traceCove=()=>1,OUTDOOR_MODELS=[];
 const renderer={capabilities:{floatVertexTextures:false}},toast=noop;
 const dist2=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
 const blocks=Array.from({length:N*N},(_,k)=>{
  const i=Math.floor(k/N),j=k%N;
  return {i,j,bld:[],residual:[],x0:i*CELL+8,x1:i*CELL+56,z0:j*CELL+8,z1:j*CELL+56};
 });
 const groundY=(x,z,y)=>storeyGroundAt(blocks[cellKey(x,z)],x,z,y,.15);
 let time=0;
`);
region('scenery/scenery','function syncPropMesh(','const heroModels=');
region('core','function mergeGeos(','function flushBuckets(');
region('world','const SPECIAL=','const PASTEL=');
region('game','function pushOut(','function collideWorld(');
region('game','function traceBox(','const los=');
region('main','function canReachPlace(','function nearPlace(');
region('main','function updateMarkers(','function moveCamera(');
run(`const markerObjs=[];let quiet=false;const $=()=>({classList:{contains:()=>quiet}});`);
for(const id of ['vehicles/phys','streets/street-plan','city-works','city-services','places/palm-corner',
 'buildings/shop-architecture','buildings/access','buildings/interiors','buildings/building-construction',
 'buildings/suite-interiors','buildings/glazing','scenery/props','city-view','buildings/shop-geometry','buildings/civic-lobby'])
 run(read('js/'+id+'.js'));
run(`
 physInit();
 INTERIORS.materials={ceiling:mat,tile:mat,glass:shopGlazing()};
 INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 function branch(i,j){
  const block=blocks[i*N+j],side=SPECIAL[i+','+j].side,M=sideFrame(block,side);
  const R=lrect(M,-21,21,5,40),base=.15,ceiling=4.04;
  const tier={mat,rect:R,h:22,style:0,fh:4,bay:3.6};
  const structure=createStoreys(block,R,base,ceiling,[tier]);
  const opts={structure,base,ceiling,hospital:true,selected:[side],kind:'lobby',wall:mat,
   ceilingOpenings:[structure.core.opening]};
  assert(CivicLobby.fits(R,opts));
  assert(!CivicLobby.fits(R,{...opts,hospital:false}));
  assert(!CivicLobby.fits(R,{...opts,selected:['S']}));
  const n=scene.children.length;
  buildAccessibleShell(block,R,opts);
  const root=scene.children[n],door=ACCESS.doors.at(-1);
  assert(root?.isGroup&&near(root.position.y,.156));
  assert.equal(block.lightsGlazing.length,2);
  for(const row of block.lightsGlazing)assert.equal(row.sashes.length,6);
  assert.equal(INTERIORS.fixtures.length,0);
  assert(near(door.w,1.728)&&near(door.h,2.158));
  return {root,block,structure,door,M};
 }
 const east=branch(6,12),west=branch(5,1);
 assert.equal(ACCESS.doors.length,2);
`);
const {CivicLobby}=ctx;
const view=CivicLobby.layout.build();
view.updateMatrixWorld(true);
const {east,west}=run('({east,west})');
const near=(a,b,e=.0001)=>Math.abs(a-b)<e;
for(const name of ['St. Mary Hospital','Admissions','Visitor services','Drinks   ·   $2','Check in'])assert(labels.includes(name),name);
function measure(branch){
 const root=branch.root,d=root.userData;
 const geos=[],materials=new Set();
 let triangles=0,bytes=0,draws=0;
 for(const obj of [root,...d.loose.map(f=>f.node)])obj.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,p=g.attributes.position;
  for(const a of Object.values(g.attributes)){
   assert.equal(a.count,p.count);
   assert(a.array.every(Number.isFinite),m.name);
   bytes+=a.array.byteLength;
  }
  assert(g.index.array.every(i=>i<p.count));
  bytes+=g.index.array.byteLength;
  triangles+=g.index.count/3;draws++;
  geos.push(g);materials.add(m.material);
 });
 for(const mat of materials)if(mat.isMeshStandardMaterial){
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(shader);
  assert.equal(shader.uniforms.lobbySupply,d.materials.feed);
  assert(shader.fragmentShader.includes('row*edge+1.6*pool'));
 }
 return {geos,triangles,bytes,draws};
}
const first=measure(east),second=measure(west);
console.log('St. Mary per site:',first.triangles,'triangles,',first.bytes,'bytes,',first.draws,'draws');
assert(first.triangles<100000&&first.draws<45);
assert(first.geos.every(g=>second.geos.some(q=>q.attributes.position===g.attributes.position)),'shared indexed buffers');
assert.equal(first.triangles,second.triangles);
if(hospitality){
 const d=east.root.userData;
 assert.notEqual(d.materials.display.map,west.root.userData.materials.display.map);
 assert.equal(d.materials.leaves.alphaTest,0);
 for(const text of ['Reception','Ticket printer','Standby','Last ticket','Documents','24 left'])assert(labels.includes(text),text);
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 d.materials.floor.onBeforeCompile(shader);
 assert(shader.vertexShader.includes('hallAxis=modelMatrix[0].xz'));
 assert(shader.fragmentShader.includes('lobbySupply*band')&&shader.fragmentShader.includes('dot(worldRay.xz,hallAxis)'));
}
assert.notEqual(east.root.userData.materials.accent.color.getHex(),west.root.userData.materials.accent.color.getHex());
assert.deepEqual(view.userData.bounds,east.root.userData.bounds);
for(const t of [0,.3,.84,1,0]){
 CivicLobby.setDoor(view,t);
 assert(near(view.userData.door.rotation.y,t*Math.PI*.54));
}
CivicLobby.layout.advance(view,.17,5);
assert(view.userData.ticket>0);
CivicLobby.setPower(view,false);CivicLobby.layout.advance(view,2,5);
assert(near(view.userData.ticket,.17));
CivicLobby.setPower(view,true);CivicLobby.layout.advance(view,2,5);
assert(near(view.userData.paper.scale.y,1));
CivicLobby.layout.advance(view,.1,0);
assert.equal(view.userData.stock,24);
assert.equal(view.userData.ticket,null);
const ray=new THREE.Raycaster();
for(const [name,eye,target] of CivicLobby.layout.views){
 ray.set(new THREE.Vector3(...eye),new THREE.Vector3(...target).sub(new THREE.Vector3(...eye)).normalize());
 const hit=ray.intersectObject(view,true)[0];
 assert(hit&&hit.distance>.25,name+' unobstructed station');
}
for(const [x,z,y] of [[.278,12.725,1.06],[2.32,12.725,.786],[0,14.8,0],[13.184,14,.468],[14.34,1.42,.797]]){
 ray.set(new THREE.Vector3(x,y+.081,z),new THREE.Vector3(0,-1,0));
 const hit=ray.intersectObject(view,true)[0];
 assert(hit&&near(hit.point.y,y,.002),[x,z,hit?.point.y,y].join(','));
}
run(`
 const overlap=(a,b)=>Math.min(a.h,b.h)-Math.max(a.y0??0,b.y0??0)>.001&&['x','z'].every(c=>Math.min(a[c+1],b[c+1])-Math.max(a[c+0],b[c+0])>.001);
 function verify({root,block,structure,door,M}){
  const d=root.userData,at=(x,z,y=.15)=>root.localToWorld(new V3(x,y-.156,z));
  const all=d.bounds.slice();
  for(const {x,z,size:[w,h,l],name,node} of d.loose){
   all.push({name,x0:x-w/2,x1:x+w/2,z0:z-l/2,z1:z+l/2,h});
   assert(near(new THREE.Box3().setFromObject(node).min.y,.156,.001),name+' contact');
  }
  for(const [i,a] of all.entries()){
   assert(a.x0>=-20.83&&a.x1<=20.83&&a.z0>=-17.33&&a.z1<=15.84,a.name+' in shell');
   for(const b of all.slice(i+1))assert(!overlap(a,b),a.name+' × '+b.name+' at '+a.x0+','+a.z0);
   for(let k=0;k<=24;k++){
    const p=doorwayPose(door,k/24);
    for(let j=-5;j<=5;j++){
     const point=root.worldToLocal(new V3(p.x+Math.cos(p.yaw)*j*door.w/10,p.y,p.z-Math.sin(p.yaw)*j*door.w/10));
     assert(rectDistance(a,point.x,point.z)>.43,'door vs '+a.name);
    }
   }
  }
  door.phase=door.target=1;
  function walk(...points){
   for(const path of [points,points.slice().reverse()])for(let k=1;k<path.length;k++){
    const [x,z]=path[k-1],[u,v]=path[k],p=at(x,z),to=at(u,v);
    assert.equal(sweepWalk(to,.42,{startX:p.x,startZ:p.z}),null,'obstruction '+[x,z,u,v]);
    for(const b of all.slice(d.bounds.length))assert.equal(sweepFootprint(x,z,u-x,v-z,.42,
     (b.x0+b.x1)/2,(b.z0+b.z1)/2,(b.x1-b.x0)/2,(b.z1-b.z0)/2),null,'loose '+b.name);
   }
  }
  const heal=lpt(M,0,7.7);
  assert(near(heal.x,at(0,14.8).x)&&near(heal.z,at(0,14.8).z));
  assert(canReachPlace(at(0,13.54),heal,2.4));
  assert(!canReachPlace(at(0,11.44),heal,2.4));
  if(globalThis.HospitalityReview){
   const marker={p:{kind:'hospital',interact:heal,label:{}},ring:{scale:new V3(),material:{}},beam:{material:{}}};
   const before=player.pos.clone();markerObjs.push(marker);
   for(const [x,z,visible] of [[0,13.54,true],[0,11.44,false],[8,14,false],[0,13.54,true]]){
    player.pos.copy(at(x,z));updateMarkers();
    assert.equal(marker.ring.visible,visible);
    assert.equal(marker.p.label.visible,false);assert.equal(marker.beam.visible,false);
    assert(marker.ring.scale.x*1.3<.45);
   }
   player.pos.y+=4;updateMarkers();assert(!marker.ring.visible);
   player.pos.copy(at(0,13.54));quiet=true;updateMarkers();assert(!marker.ring.visible);
   quiet=false;markerObjs.pop();player.pos.copy(before);
  }
  walk([0,18.19],[0,14.8],[0,13.57],[2.47,13.57]);
  for(const s of [-1,1]){
   walk([0,14.8],[s*5,14.8],[s*5,6.66],[s*5,-4.87],[0,-4.87],[0,-12.243],[s*3.41,-12.243]);
   walk([s*5,14.8],[s*5,16.45],[s*20.07,16.45]);
   walk([s*5,8],[s*19.59,8]);
   walk([s*5,5.6],[s*5,-.681*s],[s*3.04,-.681*s]);
   walk([s*5,11.145],[s*2.138,11.145]);
   walk([s*5,4.253],[s*11,4.253],[s*13.45,4.253],[s*13.45,1.654]);
  }
  walk([13.7,8],[13.7,6.931],[14.9,6.931]);
  const {core:c}=structure;
  let y=.15;
  for(const s of [-1,1])for(let j=0;j<11;j++){
   const x=c.uc+s*.681,z=c.v0+c.run*(s>0?10.5-j:j+.5)/11;
   const step=storeyGroundAt(block,x,z,y,.15);
   assert(near(step-y,1.945/11));y=step;
  }
  assert(near(y,4.04));door.phase=door.target=0;
 }
 verify(east);verify(west);
`);
run(`
 const noise=noop;
 groupStaticParts();
 function exercise({root,block,door},isEast){
  const d=root.userData,{x,y,z}=root.position,sector=serviceSector(x,z);
  const at=(u,v,h=y-.006)=>root.localToWorld(new V3(u,h-y,v));
  for(const g of new Set(block.bld.filter(r=>r.compound).map(r=>r.compound)))staticPartsBody(g);
  for(const [u,v,h] of [[.278,12.715,1.06],[2.31,12.585,.786],[13.184,14,globalThis.HospitalityReview?.468:.951],[15.022,1.54,.797]]){
   const p=at(u,v),ray=new CANNON.RaycastResult();
   PH.w.raycastClosest(new CV(p.x,y+2,p.z),new CV(p.x,y,p.z),{},ray);
   assert(ray.hasHit&&near(ray.hitPointWorld.y,y+h,.001),'counter or seat '+[u,v,h]);
  }
  if(globalThis.HospitalityReview){
   // Check identical clear space under the low counter in the scene,
   // compound body and ordinary movement sweep.
   root.updateMatrixWorld(true);
   for(const u of [2.02,2.39,2.77])for(const h of [.15,.42,.70,.75]){
    const p=at(u,13.52,y+h),q=at(u,12.26,y+h);
    const ray=new THREE.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q));
    const hit=ray.intersectObject(root,true)[0],result=new CANNON.RaycastResult();
    PH.w.raycastClosest(new CV(p.x,p.y,p.z),new CV(q.x,q.y,q.z),{},result);
    const face=h>.717?12.913:12.333;
    assert(result.hasHit&&near(root.worldToLocal(new V3().copy(result.hitPointWorld)).z,face,.002),'physical ledge');
    assert(hit&&near(root.worldToLocal(hit.point).z,face,.002),'visual ledge');
   }
   const start=at(2.39,14.04),end=at(2.39,12.55);
   assert(sweepWalk(end,.42,{startX:start.x,startZ:start.z,continuous:true},true),'top remains solid');
  }
  player.pos.copy(at(0,18.95));syncDoorRegion(x,z);
  for(const hz of [24,30,60]){
   const swing=target=>{
    door.target=target;
    for(let k=0;k<hz;k++)animateDoorBodies(k===3?.137:1/hz);
   };
   swing(1);assert.equal(door.phase,1);
   player.pos.copy(at(0,17.11));swing(0);assert.equal(door.target,1);
   player.pos.copy(at(0,18.95));swing(0);assert.equal(door.phase,0);
  }
  for(const row of block.lightsGlazing){
   physicalParts(row);
   for(const sash of row.sashes){
    const panel=sash.parts.find(p=>p.role==='glass');
    const visitor=new V3(door.ox+(isEast?.64:-.64),.15,(panel.z0+panel.z1)/2);
    const inside=visitor.clone();inside.x+=isEast?-1.74:1.74;
    const blocked=()=>!!sweepWalk(inside.clone(),.35,{startX:visitor.x,startZ:visitor.z,continuous:true},true);
    const action=constructionWindowAction(visitor);assert(action,'unblocked sash');
    assert(blocked());action.fn();
    for(let j=0;j<30;j++)advanceSashes(1/30,visitor);
    assert.equal(sash.phase,1);assert(!blocked(),'open sash has through route');
    sash.target=0;CONSTRUCTION.moving.add(sash);
    for(let j=0;j<30;j++)advanceSashes(1/30,visitor);
    assert.equal(sash.phase,0);
   }
  }
  for(const level of [0,1,2]){
   CityView.collect(new V3(x,1.6,z),level);
   assert(root.children.every(o=>o.visible));
   CityView.collect(new V3(x+[96,145,219][level],1.6,z),level);
   assert(root.children.every(o=>o.visible===(o.userData.range===2)));
   CityView.collect(new V3(x+410,1.6,z),level);
   assert(root.children.every(o=>!o.visible));
  }
  const action=CivicLobby.interaction,drink=at(13.7,6.95),ticket=at(14.9,6.95);
  if(globalThis.HospitalityReview){
   assert.equal(action(at(13.7,7.43)),null);
   assert.equal(action(at(13.7,7.41)).label,'BUY DRINK · $2');
   // Through the public approach from eye height to the keypad.
   root.updateMatrixWorld(true);
   assert.equal(action(at(14.285,6.98)).label,'BUY DRINK · $2');
   assert.equal(action(at(14.300,6.98)),null);
   assert.equal(action(at(14.315,6.98)).label,'CHECK IN');
   for(const h of [1.12,1.5,1.61,1.74]){
    for(const [u,v,a,b,c] of [[2.36,13.39,2.719,12.704,.963],[2.36,13.39,2.011,12.914,.7515],
     [14.74,6.92,14.9,6.002,1.401],[15.09,6.92,14.9,6.002,1.401]]){
     const p=at(u,v,y+h),q=at(a,b,y+c);
     const ray=new THREE.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q)-.006);
     assert.equal(ray.intersectObject(root,true).length,0,'sight to card, symbol or terminal '+[u,a,h]);
    }
   }
   for(const u of [13.42,13.7,14.12])for(const h of [1.12,1.5,1.61,1.74]){
    const eye=at(u,7.18,y+h),target=at(14.106,6.212,y+1.346);
    const ray=new THREE.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target)-.012);
    assert.equal(ray.intersectObject(root,true).length,0,'visitor sight to keypad');
   }
  }
  assert.equal(action(at(0,14.8)),null,'regular heal control');
  assert.equal(action(at(13.7,5.034)),null,'behind partition');
  assert.equal(action(drink.clone().setY(4.04)),null);
  const power=on=>{
   sector.power=on;CivicLobby.update(0,drink);
   assert.equal(d.materials.feed.value,+on);
   assert.equal(d.materials.opal.color.r>1,on);
   assert.equal(d.materials.display.color.r>.1,on);
  };
  if(globalThis.HospitalityReview){
   for(const [u,v] of [[0,16.3],[8.72,10.91],[14.9,6.95],[17.3,4.5],[0,10.83]]){
    const p=at(u,v);
    for(const on of [true,false,true]){
     power(on);updateInteriors(.31,p.x,p.z,.15);
     assert(INTERIORS.lights.every(l=>(l.intensity>0)===on));
     if(on){
      assert.equal(new Set(INTERIORS.lights.map(l=>l.position.toArray().join(','))).size,3);
      assert(INTERIORS.lights.some(l=>l.position.distanceTo(p)<l.distance),'light reaches floor');
     }
    }
   }
  }
  function checkTray(){
   const p=d.can.position,t=d.elapsed,row=Math.floor(d.stock/6);
   assert(near(p.x,13.326+d.stock%6*.119));
   assert(p.z>=6.049-1e-6&&p.z<=6.15+1e-6);
   assert(p.z+.0425<6.2,'behind glass');
   assert(near(p.y-.0985,t<.56?.62+row*.309:d.tray.position.y));
   if(t>=.36)assert(near(p.y-.0985,d.tray.position.y),'tray supports feed');
   if(t>=.56)assert(p.z-.042>6.098,'clear shelf lip');
   assert(d.tray.position.y>=.1525&&d.tray.position.y<=1.547001);
   for(const mesh of d.can.children){
    const {drawRange,index}=mesh.geometry;
    if(t===0){
     // The package removed by the rack draw range is the exact one
     // that begins its journey, including the printed band and lids.
     const g=d.rack.children.find(m=>m.material===mesh.material).geometry;
     assert.equal(g.drawRange.count,d.stock*drawRange.count);
     for(let i=0;i<drawRange.count;i++){
      const a=g.index.getX(g.drawRange.count+i),b=index.getX(drawRange.start+i);
      for(const k of ['position','color','uv']){
       const A=g.attributes[k],B=mesh.geometry.attributes[k];
       for(let j=0;j<A.itemSize;j++){
        const delta=k==='position'?p.getComponent(j):0;
        assert(near(A.array[a*A.itemSize+j],B.array[b*B.itemSize+j]+delta),'same package');
       }
      }
     }
    }
    assert(mesh.visible&&drawRange.count===index.count/4&&drawRange.start===drawRange.count*row);
   }
  }
  if(globalThis.HospitalityReview){
   const stock=d.stock,cash=player.cash;
   action(ticket).fn();CivicLobby.update(.9);
   assert.equal(action(ticket).label,'TAKE TICKET');
   assert.equal(d.stock,stock);assert.equal(player.cash,cash);
   action(ticket).fn();
   assert.equal(d.number,1);assert.equal(d.stock,stock);assert.equal(player.cash,cash);
  }
  for(const hz of [24,30,60]){
   power(false);player.cash=2;player.hp=93;
   action(drink).fn();assert.equal(player.cash,2);
   power(true);player.cash=1;
   action(drink).fn();assert.equal(d.elapsed,null);assert.equal(player.cash,1);
   const bought=PALM_CORNER.receipts.length,stock=d.stock;
   player.cash=8;assert.equal(action(drink).label,'BUY DRINK · $2');
   const buy=action(drink);buy.fn();buy.fn();action(drink).fn();action(ticket).fn();
   if(globalThis.HospitalityReview){
    checkTray();
    assert.equal(action(drink).label,'DISPENSING');
    assert.equal(action(ticket).label,'PRINTING');
    assert(d.lastScreen.startsWith('Printing/Wait/'));
   }
   assert.equal(player.cash,6);assert.equal(player.hp,93);assert.equal(d.stock,stock-1);
   assert.equal(PALM_CORNER.receipts.length,Math.min(16,bought+1));
   CivicLobby.update(.362,drink);power(false);
   const h=d.paper.scale.y,where=d.can.position.clone();
   CivicLobby.update(1.1,drink);action(drink).fn();
   assert(d.can.position.equals(where));assert.equal(d.paper.scale.y,h);assert.equal(d.elapsed,.362);assert.equal(player.cash,6);
   CityView.collect(new V3(x+410,1.6,z),0);assert(root.children.every(n=>!n.visible));
   power(true);
   for(let j=0;j<hz*2;j++){
    CivicLobby.update(j===3?.142:1/hz,drink);
    if(globalThis.HospitalityReview)checkTray();
    else assert(d.can.position.y>=.25&&d.can.position.y<=.373);
   }
   CityView.collect(new V3(x,1.6,z),0);assert(root.children.every(n=>n.visible));
   assert.equal(action(drink).label,'TAKE DRINK');
   assert.equal(action(ticket).label,'TAKE TICKET');
   if(globalThis.HospitalityReview){
    assert(d.lastScreen.startsWith('Take ticket/Ready/'));
    assert(near(d.can.position.y,.251));
    power(false);assert.equal(action(drink).label,'TAKE DRINK');
   }
   const collect=action(drink);collect.fn();collect.fn();action(ticket).fn();
   if(globalThis.HospitalityReview){assert(d.can.children.every(m=>!m.visible));power(true);}
   assert.equal(player.hp,96);assert.equal(player.cash,6);
   assert.equal(d.ticket,null);assert.equal(d.elapsed,null);
  }
  assert.equal(d.number,globalThis.HospitalityReview?4:3);
  assert.equal(d.counter.children[0].geometry.drawRange.count,globalThis.HospitalityReview?60:66);
  power(false);assert(!d.counter.children[0].visible);power(true);assert(d.counter.children[0].visible);
  assert.equal(d.stock,21);
  for(const m of d.rack.children)assert.equal(m.geometry.drawRange.count,m.geometry.index.count*21/24);
  if(isEast){
   for(const m of west.root.userData.rack.children)assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
   player.cash=48;
   for(let j=0;j<21;j++){
    const cash=player.cash;
    action(drink).fn();
    if(globalThis.HospitalityReview){
     checkTray();CivicLobby.update(.80);checkTray();
     power(false);const level=d.tray.position.y;CivicLobby.update(2.4);
     assert.equal(d.tray.position.y,level);power(true);
    }
    CivicLobby.update(1.55);
    if(globalThis.HospitalityReview)checkTray();
    action(drink).fn();assert.equal(player.cash,cash-2);
   }
   assert.equal(action(drink).label,'SOLD OUT');
   action(drink).fn();assert.equal(player.cash,6);
   if(globalThis.HospitalityReview){
    assert.equal(PALM_CORNER.receipts.length,16);
    assert(d.can.children.every(m=>!m.visible)&&d.lastScreen.includes('Empty'));
    assert.equal(west.root.userData.stock,24);
    for(let i=0;i<96;i++){action(ticket).fn();CivicLobby.update(1);action(ticket).fn();}
    assert.equal(d.number,1);assert.equal(d.stock,0);assert.equal(player.cash,6);
   }
   for(const m of d.rack.children)assert.equal(m.geometry.drawRange.count,0);
  }
  // Normal nudges on the task chair and oak table use the same solver and
  // sleeping state as street props. Re-enter the room after their bodies leave.
  physBox(x-17.31,x+17.31,0,.156,z-20.79,z+20.79);
  updProps(.36,x,z);
  for(const f of d.loose){
   const p=PROPS.list.find(p=>p.node===f.node);
   assert(p.body&&p.body.mass===f.mass);
   const before=p.renderPosition.clone();
   p.body.wakeUp();p.body.applyImpulse(new CV(isEast?-12:12,0,1),new CV(0,.11,0));
   let travel=0;
   for(let t=0;t<120;t++){
    physStep(t===2?.12:1/30);updProps(1/30,x,z);
    travel=Math.max(travel,p.renderPosition.distanceTo(before));
   }
   const after=p.renderPosition.clone();
   if(globalThis.HospitalityReview&&f.name==='seat'){
    const q=root.worldToLocal(after.clone());
    assert(Math.hypot(q.x-2.39,q.z-13.39)>1,'displaced chair clears low approach');
   }
   assert(travel>.02&&travel<.65,'bounded movement '+after.distanceTo(before)+' '+f.name+' '+f.x);
   assert.equal(p.node.position.distanceTo(after),0);
   assert.equal(p.body.sleepState,CANNON.Body.SLEEPING);
   updProps(.4,x+200,z);assert.equal(p.body,null);
   updProps(.4,x,z);assert(p.body&&p.renderPosition.equals(after));
  }
 }
 exercise(east,true);exercise(west,false);
`);
console.log('Both St. Mary lobbies passed entrance, window, circulation, stairs, stock, utility and Workshop checks.');
