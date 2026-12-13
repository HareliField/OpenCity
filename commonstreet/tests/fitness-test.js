// Exercise the shipped models and actual Seabright Court floor plan. Only the
// surrounding city, room finishes, power switch and HUD are stand-ins.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const T=require('../lib/three.min.js');
const base=path.resolve(__dirname,'..');
const src=file=>fs.readFileSync(path.join(base,file),'utf8');
const ctx=vm.createContext({THREE:T,window:{},assert,console});
const run=s=>vm.runInContext(s,ctx);
const load=file=>run(src(file));
load('lib/cannon.js');
run('const CANNON=window.CANNON,V3=THREE.Vector3;');
for(const id of ['vehicles/phys','scenery/assemblies','places/fitness'])load('js/'+id+'.js');
const {Fitness:F,StreetAssembly:A}=ctx;
assert.throws(()=>F.build('bad'),/Unknown/);
assert.throws(()=>F.build('spin-bike',{lod:3}),/detail/);
assert.throws(()=>F.build('treadmill',{variant:.1}),/variant/);
const V=(...p)=>new T.Vector3(...p);
const near=(x,y,d=.00001)=>assert(Math.abs(x-y)<d,x+' != '+y);
for(const [id,item] of Object.entries(F.items)){
 let signature;
 for(const variant of [0,1,2]){
  const counts=[];
  for(const lod of [0,1,2]){
   const model=F.build(id,{lod,variant}),bounds=new T.Box3().setFromObject(model);
   near(bounds.min.y,0);
   bounds.getSize(V()).toArray().forEach((size,i)=>near(size,item.size[i],.064));
   const parts=A.describe(model);
   const spec=JSON.stringify(parts.map(p=>[p.name,p.mass,p.strength,p.boxes]));
   assert.equal(signature??=spec,spec);
   assert.equal(parts.reduce((n,p)=>n+p.mass,0),item.mass);
   for(const p of parts){
    const b=new T.Box3().setFromObject(p.node);
    for(const shape of p.boxes){
     const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(...(shape.rotation||[])));
     m.setPosition(...shape.center);
     const c=new T.Box3().setFromCenterAndSize(V(),V(...shape.size)).applyMatrix4(m);
     assert(c.intersectsBox(b),p.name+' collider does not touch visible geometry');
     assert(c.min.y>-.001&&c.max.y<item.size[1]+.04);
    }
   }
   let n=0;
   model.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry,{position,normal,uv}=g.attributes;
    assert(m.material.isMeshStandardMaterial);
    assert.equal(normal.count,position.count);assert.equal(uv.count,position.count);
    assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite)&&uv.array.every(Number.isFinite));
    const index=g.index.array;
    const a=V(),b=V(),c=V();
    for(let i=0;i<index.length;i+=3){
     a.fromBufferAttribute(position,index[i]);b.fromBufferAttribute(position,index[i+1]);c.fromBufferAttribute(position,index[i+2]);
     assert(b.sub(a).cross(c.sub(a)).length()>1e-10,m.name+' collapsed triangle');
    }
    n+=index.length/3;
   });
   assert(n<([20000,5700,2500][lod]));
   if(lod)assert(n<counts[lod-1]);
   counts.push(n);
   F.dispose(model);
  }
  if(!variant)console.log(id,'LOD triangles',counts);
 }
 for(const fps of [24,30,60]){
  ctx.physInit();run('PH.accumulator=0');
  const root=F.build(id,{lod:2}),scene=new T.Scene();
  scene.add(root);root.position.set(.083,.22,-.074);root.rotation.z=.07;
  const rig=A.create(root);
  for(let i=0;i<fps*2;i++){
   ctx.physStep(i===7?.121:1/fps);rig.update();
   assert.equal(rig.chunks.reduce((n,c)=>n+c.body.mass,0),item.mass);
   for(const c of rig.chunks){
    assert(c.root.position.toArray().every(Number.isFinite));
    assert(c.body.position.y>-.15);
   }
  }
  F.dispose(root);rig.dispose();assert.equal(scene.children.length,0);
 }
}
ctx.document={createElement(){
 const lines=[];
 const noop=()=>{};
 return {lines,getContext:()=>({fillRect:()=>{lines.length=0;},fillText:text=>lines.push(text),
  save:noop,restore:noop,scale:noop,translate:noop,beginPath:noop,arc:noop,fill:noop,stroke:noop,moveTo:noop,lineTo:noop,bezierCurveTo:noop})};
}};
const first=F.build('treadmill'),second=F.build('treadmill');
const belt=m=>m.getObjectByName('Endless tread').material.map;
F.preview(first,.378);assert.notEqual(belt(first).offset.y,belt(second).offset.y);
const screen=m=>m.getObjectByName('Pace display').material;
assert.notEqual(screen(first),screen(second));
F.preview(first,6.5);
assert.deepEqual(screen(first).map.image.lines,['6.5','KM/H','0:06','TIME','11.7','METRES']);
F.preview(first,0,false);assert.equal(screen(first).emissiveIntensity,0);
assert.deepEqual(screen(first).map.image.lines,[]);
let disposed=0;
for(const asset of [belt(first),screen(first)])asset.addEventListener('dispose',()=>disposed++);
F.dispose(first);F.dispose(first);assert.equal(disposed,2);
F.dispose(second);
const spin=F.build('spin-bike'),press=F.build('press-bench');
F.preview(spin,2);
assert.deepEqual(spin.getObjectByName('Cadence').material.map.image.lines,['60','RPM']);
for(const lod of [0,1,2]){
 const model=F.build('spin-bike',{lod});
 const frame=model.getObjectByName('Welded trainer frame and belt guard');
 const hub=model.getObjectByName('Flywheel hub');
 const vertices=hub.children[0].geometry.attributes.position;
 const point=V();
 model.updateMatrixWorld(true);
 const hit=(origin,dir)=>new T.Raycaster(origin,dir).intersectObject(frame,true)[0];
 const floorRail=hit(V(0,.121,hub.position.z),V(0,-1,0));
 const shoe=hit(hub.position.clone().addScaledVector(V(0,.92,.39),.15),V(0,.92,.39).normalize());
 assert(shoe&&shoe.point.distanceTo(hub.position)>.233);
 const fork=hit(V(.136,hub.position.y,hub.position.z),V(-1,0,0));
 assert(fork&&fork.point.x>.075);
 let clearance=Infinity;
 for(let n=0;n<80;n++){
  F.preview(model,n/280);model.updateMatrixWorld(true);
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(hub.matrixWorld);
   clearance=Math.min(clearance,point.y-floorRail.point.y);
  }
 }
 near(clearance,.039,.001);
 console.log('Bike LOD',lod,'minimum wheel-to-rail and shoe gaps in mm',Math.round(1000*clearance),Math.round(1000*(shoe.point.distanceTo(hub.position)-.232)));
 F.dispose(model);
}
for(let n=0;n<=240;n++){
 const t=n/60;
 F.preview(spin,t);spin.updateMatrixWorld(true);
 const a=spin.getObjectByName('Toe cage 1'),b=spin.getObjectByName('Toe cage -1');
 const midpoint=a.getWorldPosition(V()).lerp(b.getWorldPosition(V()),.5);
 near(midpoint.distanceTo(spin.getObjectByName('Crankset').getWorldPosition(V())),0);
 near(a.getWorldPosition(V()).setX(0).distanceTo(midpoint),.164);
 near(a.getWorldQuaternion(new T.Quaternion()).x,0);
 near(spin.getObjectByName('Flywheel hub').rotation.x,-7*Math.PI*t);
 F.preview(press,t);
 const y=press.getObjectByName('Linear carriage').position.y;
 assert(y>=.847-1e-8&&y<=1.171+1e-8);
}

run(`
 const LOWSHADOW=false,N=16,CELL=64,HALF=8,W=1024,SW=4,ROAD_SECTIONS={local:{parking:4}};
 const weather={hour:10},scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry();
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const drawings=[];
 const noop=()=>{},plainBox=noop,addGeo=(mat,g)=>drawings.push({mat,g}),rememberShopGlass=noop,facadePlane=noop,signQuad=noop,atlasSlot=noop,cyl=noop;
 const placeScenery=noop,detailFallback=noop,STREET={materials:{}},MAT={metal:new THREE.MeshStandardMaterial()};
 const messages=[],events=[];
 const toast=s=>messages.push(s),commonstreetAgentEvent=(type,data)=>events.push([type,data]);
 globalThis.commonstreetAgentEvent=commonstreetAgentEvent;
 let power=true,obstructed=false;
 const cityPowerAt=()=>power,visitPropFootprints=(x0,x1,z0,z1,y,cb)=>{if(obstructed)cb();};
 const walkVehicleParts=noop,collideCove=noop,collideGradeRails=noop,collideProps=noop,inFreightPort=noop,inDockYard=noop;
 const harborWalkingLimit=noop,freightGateAt=noop,dockYardGateAt=noop;
 const groundY=(x,z,y)=>worksFloorAt(x,z,y,.15);
 const player={pos:new V3(),hp:100,c:{root:new THREE.Group()},cash:10,yaw:Math.PI};
 let updChar=()=>{};
`);
const world=src('js/world.js'),game=src('js/game.js');
run(world.slice(world.indexOf('const blocks='),world.indexOf('function districtOf')));
run(world.slice(world.indexOf('const SIDEANG='),world.indexOf('const PASTEL=')));
run(game.slice(0,game.indexOf('function blockOf(')));
run(game.slice(game.indexOf('function pushOut('),game.indexOf('function indexStatic(')));
run(game.slice(game.indexOf('function collideWorld('),game.indexOf('\n}',game.indexOf('function collideWorld('))+2));
load('js/buildings/access.js');load('js/buildings/interiors.js');load('js/city-works.js');
run(`
 CITY_WORKS.m={lamp:new THREE.MeshStandardMaterial(),panel:MAT.metal};
 makeFixture=()=>new THREE.Group();
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[]});
 const B=blocks[14*N+5];
 assert(buildWorksBlock(B));
 Fitness.install(B,CITY_WORKS.walkups[0]);
 assert.equal(Fitness.sites.length,3);
 const clock=drawings.find(d=>d.mat?.map?.image?.width===256).mat;
 assert(drawings.some(d=>d.mat?.map?.image?.lines?.includes('SEABRIGHT   /   CARDIO')));
 B.residual=STATIC;
 const entrance=Fitness.destination(),door=ACCESS.doors.find(d=>Math.abs(d.ox-entrance.x)<.01);
 assert(door&&Math.abs(door.oz-369.96)<.001);
 const curb={x:entrance.x,z:entrance.z,y:.15};
 assert.equal(doorInteraction(curb,1.83).label,'OPEN DOOR');
 assert(collideWorld(new V3(door.ox,.17,door.oz),.36));
 door.phase=door.target=1;
 const corridor=[[curb.x,curb.z],[door.ox,367.1],[938,366],[938,340.5]];
 function walk(path){
  for(let k=1;k<path.length;k++){
   const [a,b]=path[k-1],[c,d]=path[k];
   const n=Math.ceil(Math.hypot(a-c,b-d)/.047);
   for(let j=0;j<=n;j++){
    const x=lerp(a,c,j/n),z=lerp(b,d,j/n),point=new V3(x,.17,z);
    assert(!collideWorld(point,.36),'route blocked at '+[x,z]);
    if(z<369.9)assert.equal(groundY(x,z,.17),.17);
   }
  }
 }
 walk(corridor);
 walk([[938,350],[920.1,350],[920.1,343.1]]);
 walk([[938,350],[916.9,350],[916.9,337],[911.2,337],[911.2,338]]);
 const [tread,bike,bench]=Fitness.sites;
 for(const site of Fitness.sites){
  walk([[938,340.5],[site.stance.x,340.5],[site.stance.x,site.stance.z]]);
  assert(collideWorld(new V3(site.x,.17,site.z),.36));
  player.pos.set(site.stance.x,4.25,site.stance.z);assert(!Fitness.interaction(player));
 }
 const step=(dt,jy=0)=>Fitness.step(dt,player,true,0,jy);
 const visit=site=>{player.pos.set(site.stance.x,.17,site.stance.z);step(0);return Fitness.interaction(player);};
 const start=site=>visit(site).fn();
 for(const rate of [24,30,60])for(const site of Fitness.sites){
  start(site);
  let total=0;
  for(let j=0;j<rate*site.duration;j++){
   const dt=j===9?.149:1/rate;total+=dt;
   if(!step(dt))break;
  }
  assert(total>=site.duration-1e-6&&total<site.duration+.15);
  assert.equal(events.at(-1)[1].reason,'Set complete');
  assert.equal(events.at(-1)[1].seconds,site.duration);
  assert.equal(player.pos.x,site.stance.x);assert.equal(player.pos.z,site.stance.z);
 }
 assert.equal(player.cash,10);assert.equal(player.hp,100);
 weather.hour=5.999;assert(visit(tread).label.includes('closed'));
 weather.hour=6;start(tread);assert(step(.4));assert.equal(clock.map.image.lines[0],'06:00');power=false;
 assert(!step(.01));assert(messages.at(-1).includes('offline'));
 assert.equal(clock.emissiveIntensity,0);assert.equal(clock.map.image.lines.length,0);
 assert(visit(tread).label.includes('offline'));start(bike);assert(step(1.3));
 assert.equal(Fitness.interaction(player).label,'STOP · 1 turn');
 Fitness.interaction(player).fn();assert(!step(.02));
 start(bench);assert(step(2.1));assert.equal(Fitness.interaction(player).label,'STOP · 1 rep');assert(!step(.1,1));
 power=true;start(tread);assert(step(.3));weather.hour=22;
 assert(!step(.01));assert(messages.at(-1).includes('closed'));
 walk(corridor.slice().reverse());
 weather.hour=13;obstructed=true;assert(visit(bike).label.includes('Clear'));
 obstructed=false;start(bench);assert(step(.2));obstructed=true;assert(!step(.05));obstructed=false;
 visit(tread);const live=tread.model,seconds=tread.total;
 player.pos.set(948,.17,337);step(.01);assert.equal(tread.model.userData.lod,1);
 player.pos.set(965,.17,337);step(.01);assert.equal(tread.model.userData.lod,2);
 player.pos.set(820,.17,337);step(.01);assert(!tread.model&&!live.parent);
 visit(tread);assert(tread.model===live);assert.equal(tread.total,seconds);
 console.log('Seabright walk-up, lift and stair approach, door, exercise, stop, outage and stream return passed.');
`);

// Check the actual avatar and retargeted walk, plus wrist and ankle trajectories
// over a complete press and two pedal revolutions. Textures do not affect IK.
const {fileURLToPath,pathToFileURL}=require('node:url');
const baseURI=pathToFileURL(base+path.sep).href;
T.FileLoader.prototype.load=function(name,done,progress,fail){
 queueMicrotask(()=>{
  try{
   const url=new URL(name,baseURI);
   const b=url.protocol==='data:'?Buffer.from(url.href.split(',')[1],'base64'):fs.readFileSync(fileURLToPath(url));
   done(this.responseType==='arraybuffer'?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b.toString());
  }catch(error){fail(error);}
 });
};
T.TextureLoader.prototype.load=function(name,done){
 const texture=new T.Texture();queueMicrotask(()=>done(texture));return texture;
};
Object.assign(ctx,{self:ctx,URL,Blob,TextDecoder,document:{baseURI},navigator:{userAgent:'node'}});
load('lib/GLTFLoader.js');load('lib/SkeletonUtils.js');
run(src('js/residents/chars.js').replace('function updChar(','function realChar('));
run(`
 (async()=>{
  const loader=new THREE.GLTFLoader();
  addAnimSource('x',await loader.loadAsync('models/anim_x.json'),0,null);
  updChar=realChar;
  // Decode a reference copy for measurement. Never change the compressed
  // attributes seen by the runtime's live shoe support calculation.
  function surface(mesh){
   const attributes={...mesh.geometry.attributes};
   for(const [k,scale] of [['position',32767],['skinWeight',255]]){
    const attr=attributes[k];
    if(!attr.normalized)continue;
    const fields=['getX','getY','getZ','getW'];
    const data=Array.from({length:attr.count*attr.itemSize},(_,j)=>attr[fields[j%attr.itemSize]](Math.floor(j/attr.itemSize))/scale);
    attributes[k]=new THREE.Float32BufferAttribute(data,attr.itemSize);
   }
   const copy=Object.create(mesh);
   copy.geometry={attributes};
   return copy;
  }
  const local=(o,site)=>o.getWorldPosition(new V3()).sub(site.model.position);
  for(const stock of [true,false]){
   const url=stock?'models/Male_Adult_07.json':'assets/residents/coastal-player/player.glb';
   const gltf=await loader.loadAsync(url);
   addTemplate('player',gltf,null,'x',{idle:'idle',walk:'walk',run:'run'});
   const actor=player.c=makeChar('player',{shadow:true});
   actor.mixer.setTime(0);
   const skin=surface(actor.model.getObjectByName(stock?'m013_hipoly_81_bones_opacity_1':'Body'));
   const shoe=stock?skin:actor.model.getObjectByName('Sole');
   const ids={Left:[],Right:[],shoe:[]};
   const joints=skin.geometry.attributes.skinIndex;
   for(let k=0;k<joints.count;k++){
    const name=skin.skeleton.bones[joints.getX(k)].name;
    if(/L_(Hand|Finger)/.test(name))ids.Left.push(k);
    if(/R_(Hand|Finger)/.test(name))ids.Right.push(k);
    if(stock&&/_(Foot|Toe0)$/.test(name))ids.shoe.push(k);
   }
   if(!stock)ids.shoe=Array.from({length:shoe.geometry.attributes.position.count},(_,i)=>i);
   assert(ids.Left.length>100&&ids.Right.length>100&&ids.shoe.length>40);
   const pt=new V3();
   const vertex=(m,k,site)=>{
    m.boneTransform(k,pt);return pt.applyMatrix4(m.matrixWorld).sub(site.model.position);
   };
   for(const site of Fitness.sites){
    start(site);
    let minRadius=1,maxRadius=0,maxGap=0;
    for(let i=1;i<=120;i++){
     assert(step(1/60));actor.root.updateMatrixWorld(true);
     if(site===tread){
      let low=Infinity;
      for(const k of ids.shoe)low=Math.min(low,vertex(shoe,k,site).y);
      maxGap=Math.max(maxGap,Math.abs(low-.231));
      continue;
     }
     for(const name of ['Left','Right']){
      const s=(name==='Left'?1:-1)*(site===bike?-1:1);
      const wrist=local(actor.bones[name+'Hand'],site),ankle=local(actor.bones[name+'Foot'],site);
      if(site===bike){
       const pedal=local(site.model.getObjectByName('Toe cage '+s),site);
       let gap=Infinity;
       for(const k of ids.shoe){
        const point=vertex(shoe,k,site).sub(pedal);
        if(Math.abs(point.x)>.076||Math.abs(point.z)>.063)continue;
        const surface=Math.abs(Math.abs(point.z)-.05)<.0065?.015:.0105;
        gap=Math.min(gap,point.y-surface);
       }
       maxGap=Math.max(maxGap,Math.abs(gap));
       assert(wrist.distanceTo(new V3(s*.224,1.091,-.151))<.003);
      }else{
       const y=site.model.getObjectByName('Linear carriage').position.y;
       assert(wrist.distanceTo(new V3(s*.304,y-(stock?.0602:.071),stock?-.497:-.485))<.003);
       assert(ankle.distanceTo(new V3(s*.298,.13,stock?.531:.596))<.003);
       if(stock){
        const hand=actor.bones[name+'Hand'];
        const digit=id=>local(hand.getObjectByName('Bip01_'+name[0]+'_Finger'+id),site);
        assert(digit('02').y<y-.018&&digit('21').y>y+.018,'thumb opposes fingers');
        assert(digit('2').z<-.45&&digit('22').z>-.415,'fingers curl over bar');
       }
       let radius=Infinity,close=0;
       for(const k of ids[name]){
        const point=vertex(skin,k,site);
        const distance=Math.hypot(point.y-y,point.z+.432);
        radius=Math.min(radius,distance);
        if(distance<.022)close++;
       }
       assert(close>=10);
       minRadius=Math.min(minRadius,radius);maxRadius=Math.max(maxRadius,radius);
      }
     }
    }
    if(site===bench){
     console.log(url,'minimum hand skin radius across poses in mm',minRadius*1000,maxRadius*1000);
     assert(minRadius>.012&&maxRadius<.02);
    }else{
     console.log(url,site.id,'peak sole gap in mm',maxGap*1000);assert(maxGap<.004);
    }
    Fitness.leave(player);
    assert.equal(actor.root.rotation.x,0);
   }
   scene.remove(actor.root);
  }
 })()
`).catch(e=>{console.error(e);process.exitCode=1;});
