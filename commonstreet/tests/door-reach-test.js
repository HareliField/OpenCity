// Keeper door trial. Actual suit, baked idle, fitted latch, collision and door clock.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({THREE,window:{},console,TextDecoder,navigator:{userAgent:'node'},self:{URL},
 qp:new URLSearchParams('beacon=review&reach=review'),location:{hostname:'127.0.0.1'},
 layout:JSON.parse(read('models/scenery/cove-layout.json'))});
const run=src=>vm.runInContext(src,ctx);
function section(file,start,end){
 const text=read('js/'+file+'.js'),i=text.indexOf(start),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i,file+' '+start);run(text.slice(i,j));
}
for(const name of ['cannon','GLTFLoader','SkeletonUtils'])run(read('lib/'+name+'.js'));
run(`
 const CANNON=window.CANNON,scene=new THREE.Scene(),QUALITY={level:2},LOWSHADOW=false;
 const peds=[],PoliceDepartment={touch(){}},noise=()=>{},lin=h=>new THREE.Color(h);
 const groundY=(x,z,y)=>coveFloorAt(x,z,y,.02);
 const state='play',shopOpen=false,robbing=false,worksAction=()=>null;
`);
section('main','function actionCtx(','function carDoorSpot(');
section('core','const rnd=','const isMobile=');
section('world','const lpt=','const PASTEL=');
section('game','function pushOut(','function indexStatic(');
section('buildings/access','const ACCESS=','function buildAccessibleShell(');
for(const name of ['vehicles/phys','residents/chars','buildings/shop-geometry','places/lighthouse'])run(read('js/'+name+'.js'));
const html=read('index.html'),entry=read('js/main.js');
assert(html.indexOf('js/places/door-reach.js')>html.indexOf('js/places/lighthouse.js'));
assert(entry.indexOf('DoorReach?.unpose()')>=0&&entry.indexOf('DoorReach?.unpose()')<entry.indexOf('Handling?.unpose()'));
assert(entry.indexOf('DoorReach?.tick(')>entry.indexOf('ground?.actors('));
const source=read('js/places/door-reach.js');
ctx.location.hostname='example.org';run(source);assert(!ctx.DoorReach);
ctx.location.hostname='127.0.0.1';ctx.qp.delete('reach');run(source);assert(!ctx.DoorReach);
ctx.qp.set('reach','review');ctx.qp.delete('beacon');run(source);assert(!ctx.DoorReach);
ctx.qp.set('beacon','review');ctx.qp.set('study','player');run(source);assert(!ctx.DoorReach);
ctx.qp.delete('study');run(source);
const h=ctx.DoorReach;
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
const world=o=>o.getWorldPosition(new V());
// r128's CPU skinning path needs normalized attributes decoded first.
// Leave the live buffers alone and group vertices by dominant bone.
function sample(model){
 const groups={};
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const attrs={...mesh.geometry.attributes};
  for(const [key,scale] of [['position',32767],['skinWeight',255]]){
   const a=attrs[key];
   if(!a.normalized)continue;
   const data=Array.from({length:a.count*a.itemSize},(_,i)=>
    a[['getX','getY','getZ','getW'][i%a.itemSize]](Math.floor(i/a.itemSize))/scale);
   attrs[key]=new THREE.Float32BufferAttribute(data,a.itemSize);
  }
  const copy=Object.create(mesh);
  copy.geometry={attributes:attrs};
  for(let i=0;i<attrs.skinIndex.count;i++){
   const name=mesh.skeleton.bones[attrs.skinIndex.getX(i)].name.slice(6);
   (groups[name]??=[]).push({copy,i,point:new V()});
  }
 });
 return (origin,...names)=>names.flatMap(name=>groups[name].map(({copy,i,point})=>{
  copy.boneTransform(i,point);
  return point.applyMatrix4(copy.matrixWorld).sub(origin);
 }));
}
async function main(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'});
 physInit();prepareCove(layout);coveBody();
 const M=new THREE.Matrix4().makeRotationY(-Math.PI/2);
 M.setPosition(COVE.x+layout.door.x,0,COVE.z);
 const d=COVE.door=registerDoor(M,0,.285,layout.door.floor,layout.door.width,layout.door.height,'wood');
 fitKeeperDoor(d);
 globalThis.player={pos:new V3(1055.36,.17,839.16),yaw:Math.PI/2,c:makeChar('Male_Adult_07',{shadow:true}),hp:100,down:0,car:null};
 syncDoorRegion(player.pos.x,player.pos.z);
 player.c.mixer.setTime(0);
 `);
 const p=ctx.player,c=p.c,B=c.bones,d=run('d'),lever=d.model.getObjectByName('Latch spindle');
 const skin=sample(c.model),names=[];
 B.RightHand.traverse(b=>names.push(b.name.slice(6)));
 assert.equal(ctx.collideCove(p.pos,.36,p.pos.y),null);
 assert(!ctx.doorOverlap(d,0,p.pos,.36));
 assert.equal(run('groundY(player.pos.x,player.pos.z,player.pos.y)'),d.base);
 const press=()=>ctx.useContextAction(),mark=p.pos.clone();
 const tracked=[B.Spine2,B.RightArm,B.RightForeArm,B.RightHand];
 B.RightHand.traverse(b=>{if(b!==B.RightHand)tracked.push(b);});
 const summary={samples:0,bar:1,boards:1,contact:0,follow:0,pads:[0,0,0]};
 let last,base;
 const same=()=>tracked.every((b,i)=>b.quaternion.equals(base[i]));
 function frame(dt=1/30,play=true){
  h.unpose();if(base)assert(same(),'return exact mixer pose before advancing');
  ctx.physStep(dt);ctx.updateDoorMeshes();
  c.yaw=p.yaw;c.root.position.copy(p.pos);c.back=p.pace<0;ctx.updChar(c,c.back?1.2:p.pace||0,dt,true);
  base=tracked.map(b=>b.quaternion.clone());
  const initial=[p.pos.clone(),c.root.position.clone(),d.phase,d.target,d.body?.position.clone()];
  h.tick(dt,p,play);
  assert(initial[0].equals(p.pos)&&initial[1].equals(c.root.position)&&d.phase===initial[2]&&
   d.target===initial[3]&&(initial[4]?initial[4].distanceTo(d.body.position)===0:!d.body));
  c.root.updateMatrixWorld(true);d.model.updateMatrixWorld(true);
  const inv=lever.matrixWorld.clone().invert();
  const points=skin(new V(),...names).map(v=>v.applyMatrix4(inv));
  if(p.pos.x>d.ox)for(const point of points)point.z*=-1;
  const min=f=>Math.min(...points.map(f));
  const radial=v=>Math.hypot(v.z-.073,v.y,Math.max(0,v.x,-.154-v.x))-.012;
  const gap=min(radial);
  // A separating tangent plane across all sampled hand vertices also clears
  // their triangle interiors, including those straddling several fingers.
  const bar=Math.max(...Array.from({length:35},(_,i)=>i*Math.PI/64).map(a=>
   min(v=>(v.z-.073)*Math.cos(a)+v.y*Math.sin(a)-.012)));
  const boards=min(v=>v.z-.042);
  if(boards<.08){
   assert(min(v=>Math.max(-v.x-.016,v.z-.078))>0,'spindle clearance');
   assert(min(v=>Math.max(v.x+.15,v.z-.087,v.y-.014))>0,'end clearance');
  }
  summary.samples++;
  summary.bar=Math.min(summary.bar,bar);
  summary.boards=Math.min(summary.boards,boards);
  assert(boards>0&&bar>=0,'hand clearance '+JSON.stringify({gap,boards,bar,phase:d.phase,pos:p.pos,yaw:p.yaw}));
  last={gap,wrist:world(B.RightHand),elbow:world(B.RightForeArm),inv,radial};
  return last;
 }
 function touch(){
  assert(last.gap>=0&&last.gap<.001,'visible pad follows brass '+JSON.stringify(last));
  summary.contact=Math.max(summary.contact,last.gap);
  for(let i=1;i<=3;i++){
   const name='R_Finger'+i;
   const gap=Math.min(...skin(new V(),name,name+'1',name+'2').map(v=>last.radial(v.applyMatrix4(last.inv))));
   assert(gap>0&&gap<.0015,'finger '+i+' misses the bar '+gap);
   summary.pads[i-1]=Math.max(summary.pads[i-1],gap);
  }
 }
 function reset(time=0,phase=0){
  h.unpose();base=null;h.tick(0,p,false);
  p.pos.copy(mark);p.yaw=Math.PI/2;p.turn=p.pace=0;
  d.target=phase===0?0:1;d.phase=phase;ctx.syncDoorMesh(d);
  run('PH.accumulator=0');
  c.mixer.setTime(time);
 }
 function settle(hz=30){
  for(let i=0;i<Math.ceil(.54*hz);i++)frame(1/hz);
  touch();
 }
 // Only the live keeper opening gets a cosine travel curve. Test the
 // complete curve, closed and opposite-hinge exclusions and timing.
 reset();assert.equal(h.travel(d,1/90),undefined);
 d.target=1;assert.equal(h.travel({...d},1/90),undefined);
 d.hand=-1;assert.equal(h.travel(d,1/90),undefined);d.hand=1;
 for(let i=1;i<=86;i++){
  const step=h.travel(d,1/90);
  assert.equal(h.travel(d,1/90),step,'no hidden progress while blocked');
  assert(step>0&&step<=1.87/90);
  d.phase+=step;
  assert(Math.abs(d.phase-(1-Math.cos(Math.PI*Math.min(1,i/85.5)))*.5)<1e-10);
 }
 assert.equal(d.phase,1);
 reset();settle();press();
 const start=last.wrist;
 for(let i=1;i<=30;i++){
  const before=last;
  frame();
  if(i===1)assert(last.wrist.distanceTo(start)<.012,'soft onset');
  if(i<=4)touch();
  if(i===4)assert(lever.rotation.z>.215&&start.y-last.wrist.y>.016,'moving spindle depression');
  if(i===7)assert(last.wrist.y>start.y-.05&&last.wrist.x>start.x+.13,'controlled follow-through');
  assert(last.elbow.distanceTo(before.elbow)<.068&&last.wrist.distanceTo(before.wrist)<.065,'continuous travel');
 }
 assert.equal(d.phase,1);assert(same());press();frame();assert(Math.abs(d.phase-(1-1.87/30))<1e-8);
 for(const hz of [24,30,60,90]){
  reset(hz/37);
  settle(hz);
  const before=last.wrist;
  press();assert.equal(d.target,1);
  frame(1/hz);touch();assert(d.phase>0);
  summary.follow=Math.max(summary.follow,last.wrist.distanceTo(before));
  for(let i=0;i<hz;i++)frame(i===5?.18:1/hz);
  assert.equal(d.phase,1);assert(same());
  press();assert.equal(d.target,0);
  for(let i=0;i<Math.ceil(hz*.54);i++)frame(1/hz);
  assert.equal(d.phase,0);assert(last.gap>.24);
 }
 for(const near of [.449,.485,.545])for(const side of [.25,.36,.40])for(const yaw of [-.18,0,.18]){
  reset(near+side+yaw);
  p.pos.x=d.ox-near;p.pos.z=d.oz+side;p.yaw+=yaw;
  assert.equal(ctx.collideCove(p.pos,.36,p.pos.y),null);
  settle(60);press();
  frame(1/60);press();
  for(let i=0;i<26;i++)frame(1/60);
  assert.equal(d.phase,0);
 }
 // An early press, including one followed by a stalled frame, never waits
 // for the hand. Reversing a partly opened door cannot attract it again.
 for(const n of [0,2,7,12,18]){
  reset();
  for(let i=0;i<n;i++)frame();
  press();frame(.16);assert(d.phase>0&&d.phase<.02);
  press();frame();assert.equal(d.phase,0);
  for(let i=0;i<15;i++)frame();
  assert.equal(d.phase,0);
 }
 reset(0,.46);press();
 for(let i=0;i<6;i++){frame();assert(same());}
 press();frame();assert(same());
 // The existing solver rejects a visitor just behind the panel. Moving
 // them away resumes opening without replaying the hand preparation.
 reset();settle();press();
 run("peds.push({pos:new V3(d.ox+.3881,d.base,d.oz+.37)})");
 for(let i=0;i<14;i++)frame();
 assert.equal(d.phase,0);assert(same());
 run('peds.pop()');frame();assert(d.phase>0);assert(same());
 reset();
 const obstruction=ctx.physBox(d.ox-.22,d.ox-.21,1.0,1.45,d.oz+.58,d.oz+.64);
 for(let i=0;i<16;i++){frame();assert(same());}
 ctx.physRemove(obstruction);settle();
 // Hidden or unloaded fixtures, another activity or a failing guard must
 // hand back exactly the original post-mixer quaternions.
 function suppressed(o,k,value){
  const prior=o[k];o[k]=value;
  h.unpose();h.tick(1/30,p,true);assert(same(),k);o[k]=prior;
 }
 for(const [o,k,v] of [[p,'car',{}],[p,'down',1],[p,'hp',0],[p,'gloves',true],[p,'turn',1],
    [p,'pace',1.5],[p,'yaw',Math.PI],[c,'name','Male_Adult_03'],[c,'body',{}],
    [c,'hands',1],[c,'guard',1],[c,'punch',.2],[c,'aim',.2],[c,'talk',1],[c.root,'visible',false],
    [c.model,'visible',false],[d.model,'visible',false],[lever,'visible',false],[d,'hand',-1],
    [d,'opensOut',true],[ctx,'Handling',{busy:true}],[ctx,'Handling',{held:{}}],
    [ctx,'VerveSite',{ground:{busy:true}}]])suppressed(o,k,v);
 settle();h.unpose();h.tick(1/30,p,false);assert(same());
 settle();ctx.syncDoorRegion(64,64);assert.equal(d.body,null);
 frame();assert(same());ctx.syncDoorRegion(mark.x,mark.z);frame();assert(last.gap>.3);
 reset();p.pos.x-=.8;frame();assert(same());press();frame();assert(same()&&d.phase>0);
 reset();p.pos.x+=.99;frame();assert(same());
 reset();ctx.WashHouse={interaction:()=>({label:'USE FIXTURE'})};frame();assert(same());delete ctx.WashHouse;
 reset();settle();
 for(let i=0;i<12;i++){p.turn=2;p.yaw+=.065;frame();}
 assert(same());
 reset();settle();
 for(let i=0;i<10;i++){p.pace=-.65;p.pos.x-=.02;frame();}
 assert(same());
 console.log('Keeper reach (metres)',summary);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
