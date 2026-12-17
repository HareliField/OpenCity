/* Stock suit, actual clips, on-foot controller and packed body. The test
 * plane matches the Lighthouse Cove walk. No camera or renderer required. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'),V=T.Vector3;
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const main=read('js/main.js'),html=read('index.html'),source=read('js/residents/stock-stride.js');
const ctx=vm.createContext({THREE:T,V3:V,CV:V,URLSearchParams,TextDecoder,window:{},self:{URL},console,
 scene:new T.Scene(),LOWSHADOW:false,cars:[],autoMove:null,state:'play',play:true,W:1024,
 carHitsBody:()=>null,collideWorld:()=>false,groundY:()=>.15});
const run=s=>vm.runInContext(s,ctx);
for(const [hostname,search] of [['localhost',''],['example.org','?stride=review'],['localhost','?stride=review&study=player']]){
 ctx.location={hostname,search};run(source);assert(!ctx.StockStride);
}
ctx.location={hostname:'127.0.0.1',search:'?stride=review'};
run(read('js/core.js').match(/const clamp=.*lerp=.*?;/)[0]);
for(const f of ['lib/GLTFLoader','lib/SkeletonUtils','js/residents/chars','js/residents/stock-stride'])run(read(f+'.js'));
const review=ctx.StockStride;
assert(review&&html.indexOf('js/residents/stock-stride.js')>html.indexOf('js/residents/chars.js'));
assert(main.indexOf('StockStride?.unpose()')>0&&main.indexOf('StockStride?.unpose()')<main.indexOf('Fitness?.step('));
function section(start,end){
 const i=main.indexOf(start),j=main.indexOf(end,i);
 assert(i>0&&j>i);return main.slice(i,j);
}
const advance=run('(function(player,dt,jy,jx,sprint){globalThis.StockStride?.unpose();'+
 section('const yawTarget=Math.abs(jx)','if(play&&!player.jump)globalThis.PierReview')+'})');
const loop=run('(function(elapsed,callback){'+section('const dt=Math.min(elapsed,.10)','step(dt/steps,window.commonstreetAgent')+'callback(dt/steps)}})');
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new T.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
function actor(){
 const c=run("makeChar('Male_Adult_07',{shadow:true})"),pos=new V(1043.3959,.15,838.742);
 ctx.scene.remove(c.root);c.root.position.copy(pos);
 return {pos,c,yaw:1.5708,guardT:0,hp:100};
}
// Decode independent copies for r128 CPU skinning. Use a fixed heel and
// toe on each shoe for slip, and every outsole vertex for ground clearance.
function soles(c){
 let mesh;
 c.model.traverse(o=>{if(o.material?.name==='m013_body')mesh=o;});
 const attrs={...mesh.geometry.attributes};
 for(const [name,scale] of [['position',32767],['skinWeight',255]]){
  const a=attrs[name];
  if(!a.normalized)continue;
  const data=Array.from({length:a.count*a.itemSize},(_,i)=>
   a[['getX','getY','getZ','getW'][i%a.itemSize]](Math.floor(i/a.itemSize))/scale);
  attrs[name]=new T.Float32BufferAttribute(data,a.itemSize);
 }
 const copy=Object.create(mesh);copy.geometry={attributes:attrs};
 return ()=>{
  c.root.updateMatrixWorld(true);
  return [431,575].map(start=>{
   const points=Array.from({length:30},(_,i)=>copy.boneTransform(start+i,new V()).applyMatrix4(copy.matrixWorld));
   const gap=points.map(v=>v.y-ctx.groundY(v.x,v.z));
   assert(Math.min(...gap)>=-.003,'penetration '+Math.min(...gap));
   return {flat:Math.max(Math.min(...gap.slice(0,11)),Math.min(...gap.slice(20)))<.01,
    low:Math.min(...gap)<.01,heel:points[0],toe:points[28]};
  });
 };
}
const slip=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function trial(hz,input,grade=0,turn=0,stall=false,sprint=false){
 ctx.groundY=(x,z)=>.15+grade*(x-1043.3959+.3*(z-838.742));
 const p=actor(),ref=actor(),feet=soles(p.c);
 let prev,duration=0,heel=0,toe=0,air=0,travel=0,cycles=0,phase;
 function tick(elapsed,drive,steer){
  let time=0;
  loop(elapsed,dt=>{
   ctx.StockStride=null;advance(ref,dt,drive,steer,sprint);
   ctx.StockStride=review;advance(p,dt,drive,steer,sprint);
   assert.deepEqual(p.pos,ref.pos);assert.equal(p.yaw,ref.yaw);assert.equal(p.pace,ref.pace);
   time+=dt;
  });
  return time;
 }
 for(let i=0;i<hz;i++){tick(1/hz,input,0);feet();}
 const {walk,run}=p.c.acts;
 for(let i=0;travel<(sprint?15:5)&&i<15*hz;i++){
  const last=p.pos.clone(),dt=tick(stall&&i%17===8?.22:1/hz,input,i<hz/2?turn:0),next=feet();
  const f=walk.time/walk.getClip().duration;
  assert(Math.abs(f-run.time/run.getClip().duration)<1e-6);
  if(prev){
   cycles+=(1+Math.sign(input)*(f-phase))%1;
   for(let k=0;k<2;k++)if(prev[k].flat&&next[k].flat){
    duration+=dt;toe+=slip(next[k].toe,prev[k].toe);heel+=slip(next[k].heel,prev[k].heel);
   }
  }
  if(!next.some(f=>f.low))air+=dt;
  travel+=p.pos.distanceTo(last);
  phase=f;prev=next;
 }
 assert(travel>=5&&duration>.07,'support '+[input,hz,grade,turn,duration]);
 assert(Math.max(toe,heel)/duration<.065,'slip '+[input,hz,grade,turn,toe/duration,heel/duration]);
 if(input===.343)assert(air===0&&cycles>3&&cycles<3.6);
 if(input===.586)assert(air>0&&cycles>2.15&&cycles<2.6&&run.getEffectiveWeight()>.8);
 for(let i=0;i<hz;i++){tick(1/hz,0,0);feet();}
 assert(feet().every(f=>f.flat)&&Math.abs(p.pace)<.0001);
}
// At the same point in twelve consecutive strides the upper body should
// vary a little. Measure the angle between the real arm roots and hip roots.
function shoulders(input){
 const p=actor(),B=p.c.bones,crossings=[];
 const angles=part=>{
  const line=B['Left'+part].getWorldPosition(new V()).sub(B['Right'+part].getWorldPosition(new V()));
  return Math.atan2(line.x,-line.z);
 };
 let last,previous,sum=0,hips=0,arms=0,count=0;
 for(let i=0;i<450&&crossings.length<13;i++){
  advance(p,1/30,input,0,false);
  if(i<60)continue;
  const a=p.c.acts.walk,f=a.time/a.getClip().duration;
  const arm=angles('Arm'),hip=angles('Thigh');
  if(last<.5&&f>=.5)crossings.push(previous+(arm-previous)*(.5-last)/(f-last));
  last=f;previous=arm;
  sum+=arm*hip;hips+=hip;arms+=arm;count++;
 }
 assert.equal(crossings.length,13);
 const variation=Math.max(...crossings)-Math.min(...crossings);
 assert(variation>.035&&variation<.17,'shoulder variation '+variation);
 assert(sum*count<hips*arms,'shoulders and hips should counter-rotate');
}
function interruptions(){
 const p=actor(),feet=soles(p.c);
 for(let i=0;i<40;i++)advance(p,1/30,.586,0,false);
 const at=p.pos.clone();
 ctx.collideWorld=pos=>{pos.copy(at);return true;};
 for(let i=0;i<24;i++)advance(p,1/30,.586,0,false);
 assert.equal(p.pace,0);assert(feet().every(f=>f.flat));
 ctx.collideWorld=()=>false;
 for(const input of [.343,0,-1,.586]){
  for(let i=0;i<25;i++){advance(p,1/30,input,0,false);feet();}
  ctx.Handling={held:true};advance(p,1/30,input,0,false);
  assert(p.c.acts.walk.timeScale!==0&&p.c.model.position.y===0);
  ctx.Handling=null;
 }
 review.unpose();
}
async function test(){
 ctx.anim=await asset('anim_x');ctx.actor=await asset('Male_Adult_07');
 run("Math.random=()=>.3185;addAnimSource('x',anim,0,null);addTemplate('Male_Adult_07',actor,'player','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'})");
 for(const hz of [24,30,60]){
  for(const input of [.343,.586,1,-1]){
   trial(hz,input);trial(hz,input,0,.5,true);
  }
  trial(hz,.343,.09);trial(hz,.586,-.09);trial(hz,1,0,0,false,true);
 }
 shoulders(.343);shoulders(.586);interruptions();
 const p=actor();
 for(const blocked of [{car:{}},{down:1},{hp:0},{c:{name:'other'}}])
  assert(!review.begin({...p,...blocked},.03,p.pos.x,p.pos.z,true));
 for(const attr of ['held','busy']){
  ctx.Handling={[attr]:true};assert(!review.begin(p,.03,p.pos.x,p.pos.z,true));
 }
 ctx.Handling=null;ctx.PierReview={};p.pos.z=ctx.W*.42;
 assert(!review.begin(p,.03,p.pos.x,p.pos.z,true));
 console.log('Stock stride passed. Packed suit, five-metre support, motion parity, release, turn, stalls and grades at 24/30/60 Hz.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
