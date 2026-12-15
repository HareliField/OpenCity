// Maré collection with the ordinary actor, counter colliders and streamed prop.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
})})};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx=vm.createContext({THREE,window:{},console,performance,assert,document,noop,TextDecoder,navigator:{userAgent:'node'},self:{URL},URLSearchParams,
 location:{hostname:'127.0.0.1',search:'?pickup=review'}});
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
run(read('lib/cannon.js'));
run(read('js/buildings/shop-geometry.js'));
const fitting=read('js/buildings/coffee-pickup.js');
for(const location of [undefined,{hostname:'127.0.0.1',search:''},{hostname:'example.org',search:'?pickup=review'}]){
 const test={location,URLSearchParams};vm.runInNewContext(fitting,test);assert.equal(test.CoffeePickup,null);
}
run(fitting);
run(read('js/buildings/mare-coffee.js'));
run(`
 const exhibit=MareCoffee.layout.build();
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const LOWSHADOW=false,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(267,.174,364.3),cash:4,hp:88};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},weather={lamps:0,day:5},weatherCeilings=[];
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat},darkMetal:mat};
 const plainBox=noop,groundY=()=>.174,traceCove=()=>1,OUTDOOR_MODELS=[],BUILDING_FITTINGS={lamps:[]};
 const CITY_SERVICES={sectors:[{power:true},{power:true},{power:true},{power:true}]};
 const cityPowerAt=()=>CITY_SERVICES.sectors[0].power;
 const block={i:4,j:5,x0:264,x1:312,z0:328,z1:376,bld:[],residual:[]},blocks=[];
 blocks[4*N+5]=block;
 const CITY_WORKS={panels:[],lifts:[],grid:true},peds=[],toast=noop;
 let time=0;
`);
for(const name of ['GLTFLoader','SkeletonUtils'])run(read('lib/'+name+'.js'));

region('scenery/scenery','function syncPropMesh(','const heroModels=');
region('core','function mergeGeos(','function flushBuckets(');
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function sweepFootprint(','function collideWorld(');
region('game','function traceBox(','const los=');
region('city-works','function worksPanel(','function buildLift(');
region('city-works','function worksAction(','function liftDoorOccupied(');
for(const id of ['vehicles/phys','residents/chars','city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','scenery/props','scenery/handling','scenery/city-fixtures',
 'places/palm-corner','streets/streets'])run(read('js/'+id+'.js'));
run(`
 physInit();
 const M=sideFrame(block,'W');
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 createStoreys=()=>({levels:[]});buildUpperShopFront=noop;buildAccessibleShell=noop;
 planStairCore=noop;const facadeBox=noop,roofDressing=noop;
 globalThis.VerveSite={revision:'street'};
 shopFacade(block,RETAIL.cafe,M,3.1,21.5,22.2,false);
 const root=SHOP_ROOMS[0].mare,d=root.userData,pump=d.pump;
 for(const [l,r,f,b,lo,hi] of d.solids){
  const q=lrect(M,12.3+l,12.3+r,f,b);
  physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
 }
 const floor=block.shopFloors[0];
 physBox(floor.x0,floor.x1,floor.y0,floor.h,floor.z0,floor.z1);
 updProps(.34,268,364.3);
`);
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
const world=o=>o.getWorldPosition(new V());
async function main(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
 Object.assign(player,{yaw:Math.PI/2,c:makeChar('Male_Adult_07',{shadow:true}),down:0,car:null,cash:16});
 player.c.mixer.setTime(0);
 `);
 const {player:p,pump,PH,PROPS,updChar,physStep,updProps,worksAction,root,receipts,physBox,physRemove}=run(
 '({player,pump,PH,PROPS,updChar,physStep,updProps,worksAction,root,receipts:PALM_CORNER.receipts,physBox,physRemove})');
 const {Handling:h,MareCoffee:shop}=ctx;
 const head=new THREE.Quaternion();
 const fingers=run('nodeMap(player.c.model)');
 function flex(i){
  const base=fingers['Bip01_R_Finger'+i],mid=fingers[base.name+'1'],tip=fingers[base.name+'2'];
  return world(mid).sub(world(base)).angleTo(world(tip).sub(world(mid)));
 }
 let fps=60;
 function frame(dt=1/fps,move=0){
  shop.update(dt);h.unpose();physStep(dt);
  p.c.yaw=p.yaw;p.c.root.position.copy(p.pos);updChar(p.c,move,dt,true);
  p.c.bones.Head.getWorldQuaternion(head);
  h.tick(dt,p,true);
  updProps(dt,p.pos.x,p.pos.z);
 }
 function power(on){run('CITY_SERVICES.sectors[0].power='+on);shop.setPower(root,on);}
 const use=()=>h.interaction(p)||worksAction(p.pos);
 const stand=()=>{p.pos.set(270.94,.174,368.70);p.yaw=Math.PI/2;frame();};
 const peds=run('peds');
 const advance=t=>{for(let i=0;i<Math.ceil(fps*t);i++)frame();};
 const center=new V(271.51,1.2385,368.86);
 // The original avatar's normalized attributes use signed shorts for
 // position and unsigned bytes for weights. Three r128 boneTransform()
 // reads raw integer values, so decode them as the renderer does.
 const vertices=[],faces=[];
 p.c.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const hand=[];
  const {position,skinIndex,skinWeight}=m.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const bind=new V().fromBufferAttribute(position,i).multiplyScalar(1/32767).applyMatrix4(m.bindMatrix);
   const bones=[];
   for(const axis of 'XYZW'){
    const j=skinIndex['get'+axis](i),weight=skinWeight['get'+axis](i)/255;
    if(weight)bones.push({bone:m.skeleton.bones[j],point:bind.clone().applyMatrix4(m.skeleton.boneInverses[j]),weight});
   }
   const name=bones.sort((a,b)=>b.weight-a.weight)[0].bone.name;
   if(!/Bip01_R_(Hand|Finger|Forearm)/.test(name))continue;
   const v=hand[i]=new V();
   vertices.push({name,bones,v});
  }
  const index=m.geometry.index.array;
  for(let i=0;i<index.length;i+=3){
   const a=hand[index[i]],b=hand[index[i+1]],c=hand[index[i+2]];
   if(a&&b&&c)faces.push([a,b,c]);
  }
 });
 assert(vertices.length>400&&faces.length>800);
 let minimum=Infinity,clearance=Infinity;
 function carryArm(maxAngle){
  const B=p.c.bones,wrist=world(B.RightHand),elbow=world(B.RightForeArm);
  assert(wrist.y>elbow.y+.03,'elbow below wrist in carry');
  assert(wrist.clone().sub(elbow).angleTo(world(B.RightKnuckle).sub(wrist))<maxAngle,'avoid a sharp wrist bend in carry');
 }
 function hand(body,closed){
  p.c.root.updateMatrixWorld(true);
  const pad=[],tips=[Infinity,Infinity,Infinity,Infinity,Infinity];
  const inverse=new THREE.Quaternion().copy(body.quaternion).invert();
  const onSeat=body.position.distanceTo(center)<.002;
  function sample({x,y,z}){
   const r=Math.hypot(x,z),height=y+35.5;
   const radius=height>21?42+(height-21)*7/47.5:height>9?35+(height-9)*7/12:height>5?29+(height-5)*6/4:29;
   const gap=Math.max(-height,height-71,r-Math.min(49,radius));
   minimum=Math.min(gap,minimum);
   if(onSeat&&r<91)clearance=Math.min(clearance,height-Math.max(0,(r-52)*.279));
   assert(x<41||x>78||Math.abs(z)>6||height<16||height>65,'clear of handle');
   return gap;
  }
  for(const {name,bones,v} of vertices){
   v.setScalar(0);
   for(const {bone,point,weight} of bones)v.addScaledVector(point.clone().applyMatrix4(bone.matrixWorld),weight);
   assert(v.x<=271.332||v.y>=1.194,'above counter');
   assert(v.x<=271.358||v.y>=1.566||v.z>=368.623,'clear of till');
   assert(v.x<=271.554||v.y>=1.775||v.z<=369.12,'clear of machine');
   v.sub(body.position).applyQuaternion(inverse).multiplyScalar(1000);
   const gap=sample(v),height=v.y+35.5;
   // Require a patch on the distal thumb under the stripe. Count
   // coincident seam copies only once and reject a single grazing tip.
   if(closed&&/Finger02$/.test(name)&&gap<1.5&&height>=35&&height<61&&
      !pad.some(point=>point.distanceTo(v)<.1))pad.push(v);
   const distal=name.match(/Finger([0-4])2$/);
   if(distal)tips[distal[1]]=Math.min(tips[distal[1]],gap);
   // The top of the curled index can just crest the 71 mm lip.
   if(closed&&distal?.[1]==='1')assert(height<75,'index riding high over the rim');
  }
  // The flat faces between the knuckles can cross a curved wall even
  // with every vertex outside. Probe the edges and each face centre.
  const probe=new V();
  for(const [a,b,c] of faces){
   if(a.lengthSq()>140**2)continue;
   sample(probe.lerpVectors(a,b,.5));
   sample(probe.lerpVectors(b,c,.5));
   sample(probe.lerpVectors(c,a,.5));
   sample(probe.copy(a).add(b).add(c).multiplyScalar(1/3));
  }
  if(closed){
   assert(pad.length>=4&&pad.some(a=>pad.some(b=>a.distanceTo(b)>18)),'thumb pad against wall');
   assert(tips.every(gap=>gap<2),'all five fingertips against cup (mm) '+tips);
  }
 }
 function tip(row){
  const q=new THREE.Quaternion(),axis=new V(.7,0,-.3).normalize();
  const liquid=row.node.children[1],pos=liquid.geometry.attributes.position;
  const fill=angle=>row.coffee.settle(q.setFromAxisAngle(axis,angle));
  let level=.0611;
  for(const angle of [.08,.19,.46,.69,.94,1.13,1.32,1.39]){
   fill(angle);assert(liquid.visible);
   const rim=.0685*Math.cos(angle)-.0438*Math.sin(angle);
   const center=new V().fromBufferAttribute(pos,0).applyQuaternion(q);
   for(let i=0;i<pos.count;i++){
    const v=new V().fromBufferAttribute(pos,i);
    assert(Number.isFinite(v.length())&&v.y>=.02699&&v.y<.0685);
    assert(Math.hypot(v.x,v.z)<=.04+(v.y-.027)/11);
    v.applyQuaternion(q);
    assert(v.y<rim&&Math.abs(v.y-center.y)<.00061,'level inside lip');
   }
   fill(0);assert(pos.getY(0)<=level+.000001);level=pos.getY(0);
  }
  assert(level<.05);
  fill(Math.PI/2);assert(!liquid.visible);fill(0);assert(!liquid.visible);
 }
 assert(!run('exhibit.userData.pump.service'));
 stand();power(false);use().fn();assert.equal(receipts.length,0);
 power(true);p.cash=3;use().fn();assert.equal(receipts.length,0);p.cash=16;
 for(fps of [24,30,60]){
  stand();
  const billed=receipts.length,hp=p.hp;
  const pay=use();assert.equal(pay.label,'BUY COFFEE · $4');
  pay.fn();pay.fn();
  assert.equal(receipts.length,billed+1);assert.equal(p.cash,16-4*receipts.length);
  shop.update(.8);power(false);shop.update(20);assert.equal(pump.elapsed,.8);
  power(true);
  p.pos.set(432,.174,364);shop.update(4);
  const row=pump.order;assert(row&&!row.body);
  assert(pump.foot.value.length()<.001,'foot contact even before streaming');
  const glaze=pump.customer.children[0].material;
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  glaze.onBeforeCompile(sh);
  assert.equal(sh.uniforms.cupFoot,pump.foot);
  assert(sh.vertexShader.includes('wellPosition=position'));
  assert(sh.fragmentShader.includes('float contact=')&&!sh.fragmentShader.includes('undefined'));
  assert(pump.ready&&!pump.customer.children[0].visible);
  assert.equal(pump.crema.children[0].geometry.drawRange.start,pump.crema.children[0].geometry.index.count/2);
  p.pos.set(270.66,.174,368.45);advance(.5);
  const b=row.body;
  assert(b&&PH.w.bodies.includes(b)&&PROPS.active.has(row));
  assert.equal(use().label,'FACE CUP · STEP CLOSER');use().fn();
  assert(!h.held&&pump.ready);
  stand();power(false);
  const collect=use();assert.equal(collect.label,'COLLECT COFFEE');
  p.c.model.visible=false;
  collect.fn();assert(!h.held&&pump.ready,'skip a hidden source actor');
  p.c.model.visible=true;
  peds.push({pos:new V(271.12,.174,368.92)});
  collect.fn();assert(!h.held);
  peds[0].pos.z+=.75;
  collect.fn();advance(.43);assert(h.status()?.phase==='reach');
  peds[0].pos.z-=.75;advance(.18);
  assert(!h.held&&pump.ready&&b.position.distanceTo(center)<.001,'visitor entered during closure');
  peds[0].pos.z+=.75;
  if(fps===24)peds.length=0;
  const thin=()=>physBox(271.405,271.407,1.358,1.384,368.731,368.99);
  let obstacle=thin();collect.fn();assert(!h.held);physRemove(obstacle);
  collect.fn();advance(.27);obstacle=thin();advance(.5);assert(!h.held);physRemove(obstacle);
  assert(pump.ready&&b.position.distanceTo(center)<.001);
  collect.fn();advance(.1);p.yaw+=Math.PI;frame();
  assert(!h.held&&pump.ready);stand();
  collect.fn();advance(.15);p.pos.x-=1;frame();
  assert(!h.held&&pump.ready);stand();
  assert.equal(p.hp,hp);
  collect.fn();collect.fn();use().fn(true);
  assert(h.held===row);
  let prior=b.position.clone(),seen=false;
  const [bowl,liquid]=row.node.children;
  assert.equal(bowl.material,pump.customer.children[0].material);
  assert.equal(liquid.material,pump.crema.children[0].material);
  for(let i=0;i<fps*1.75;i++){
   frame(i===Math.floor(.58*fps)?.25:1/fps);
   assert(h.held===row);
   assert(b.position.distanceTo(prior)<.061,'bounded take through a stall');
   assert(row.node.visible&&bowl.visible&&liquid.visible);
   assert(!pump.customer.children[0].visible);
   assert(row.node.position.distanceTo(new V().copy(b.position).add(new V(0,-.0355,0)))<.0002);
   row.node.updateMatrixWorld(true);
   const surface=liquid.localToWorld(new V().fromBufferAttribute(liquid.geometry.attributes.position,0));
   assert(surface.distanceTo(row.node.localToWorld(new V(0,.061,0)))<.0001);
   const closed=h.status().phase!=='reach';
   const pitch=p.c.bones.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(head.clone().invert());
   // Facing east, a downward nod is rotation about -Z.
   if(i===Math.round(fps*.15))assert(pitch.z*Math.sign(pitch.w)<-.08,'early look toward cup');
   if(i===Math.round(fps*.31))assert(flex(4)>flex(1)+.1&&flex(3)>flex(2),'outer fingers gather first');
   if(i===Math.floor(.95*fps))assert(pitch.z*Math.sign(pitch.w)<-.1,'follow the rising cup');
   if(i>=1.65*fps)assert(Math.abs(pitch.z)<.06,'return gaze while carrying');
   if(h.status().phase==='hold')carryArm(.67);
   if(!closed)assert(b.position.distanceTo(center)<.001);
   else if(!seen){assert(b.position.distanceTo(center)<.01);seen=true;}
   hand(b,closed);prior.copy(b.position);
   if(i<.87*fps)use().fn(true);
   if(i===Math.floor(fps*.75))power(true);
  }
  assert(seen&&!h.busy&&p.hp===Math.min(100,hp+5)&&!pump.ready);
  assert.equal(receipts.length,billed+1);
  assert(b.position.distanceTo(new V(271.22,1.444,368.74))<.001);
  assert(pump.foot.value.y>.14,'no stationary cup shadow during a lift');
  use().fn();
  for(let i=0;i<fps*1.4;i++){
   frame();
   hand(b,!!h.held);
  }
  assert(!h.held&&b.position.distanceTo(center)<.002);
  assert(pump.foot.value.length()<.002,'contact returns with the demitasse');
  assert.equal(use().label,'PICK UP DEMITASSE');
  // Reach diagonally from farther away, near full arm extension.
  p.pos.set(270.89,.174,368.60);frame();
  use().fn();
  for(let i=0;i<fps*1.4;i++){
   frame();assert(h.held===row);
   hand(b,h.status().phase!=='reach');
   if(h.status().phase==='hold')carryArm(.77);
  }
  for(let i=0;i<fps;i++){
   p.pos.x-=1.45/fps;frame(1/fps,1.45);assert(h.held===row);hand(b,true);
  }
  advance(.2);use().fn();advance(2.3);
  assert(!h.held&&Math.abs(b.position.y-.2095)<.002);
  assert.equal(use().label,'PICK UP DEMITASSE');
  use().fn();advance(1.5);assert(h.held===row);
  // Permitted fast turn while carrying, then interrupt with a teleport.
  for(let i=0;i<fps;i++){p.yaw+=2.65/fps;frame();assert(h.held===row);hand(b,true);}
  if(fps===60)tip(row);
  p.pos.x-=2;frame();assert(!h.held);advance(3);
  const saved=row.renderPosition.clone();
  p.pos.set(405,.174,405);advance(.5);assert(!row.body);
  stand();advance(.5);assert(row.body&&row.renderPosition.distanceTo(saved)<.001);
  if(fps===60)assert(!liquid.visible,'a spilled cup stays empty after streaming');
  assert.equal(p.hp,Math.min(100,hp+5));assert.equal(receipts.length,billed+1);
  assert.equal(pump.rack.drawRange.count,pump.rack.index.count*(5-receipts.length)/5);
  peds.length=0;
  console.log(fps,'Hz · minimum sampled hand clearance (mm)',minimum.toFixed(2),'bowl',clearance.toFixed(2),'saucer');
 }
 assert(minimum>0&&clearance>0);
 // Only one loaded cup plus the five visible spares. No seventh
 // payment, even after walking back, a power cycle or repeated taps.
 p.cash=20;
 for(let i=3;i<6;i++){
  stand();use().fn();shop.update(4);const row=pump.order;
  use().fn();advance(1.4);assert(h.held===row);
  for(let j=0;j<fps;j++){p.pos.x-=1/fps;frame(1/fps,1);}
  p.pos.x-=2;frame();advance(1.1);
  assert.equal(receipts.length,i+1);
  assert.equal(pump.rack.drawRange.count,pump.rack.index.count*Math.max(0,4-i)/5);
 }
 stand();power(false);power(true);assert.equal(use().label,'OUT OF CUPS');
 use().fn();use().fn();assert.equal(p.cash,8);assert.equal(receipts.length,6);
 assert(!pump.customer.children[0].visible);
 assert.equal(PROPS.list.filter(row=>row.coffee).length,6);
}
main();
