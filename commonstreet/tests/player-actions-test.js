/* One player, the shipped collision solver and the fitted performance.
 * The city and renderer are absent. Texture decoding is stubbed by the
 * wardrobe loader. The same frames are available to the geometry audit. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {THREE:T,wardrobe}=require('./player-wardrobe-test.js');
const V=T.Vector3,world=node=>node.getWorldPosition(new V());
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
async function fixture({analytic=false}={}){
 const ctx=vm.createContext({THREE:T,window:{},console,PlayerWardrobe:wardrobe,TextDecoder,crypto:require('node:crypto').webcrypto});
 const run=(src,name)=>vm.runInContext(src,ctx,{filename:name});
 const load=name=>run(read(name),name);
 const section=(file,start,end)=>{
  const text=read('js/'+file+'.js'),i=text.indexOf(start),j=text.indexOf(end,i+1);
  assert(i>=0&&j>i,file+' '+start);
  run(text.slice(i,j),file);
 };
 load('lib/cannon.js');
 run(`
 const CANNON=window.CANNON,scene=new THREE.Scene(),QUALITY={level:2},LOWSHADOW=false;
 const INTERIORS={fixtures:[]},FREIGHT={},peds=[],events=[],PoliceDepartment={touch(){}};
 const blocks=Array.from({length:256},()=>({bld:[],residual:[]}));
 const lin=h=>new THREE.Color(h),groundY=(x,z)=>0,traceCove=()=>1,toast=()=>{};
 `);
 section('core','const rnd=','const isMobile=');
 section('core','function mergeGeos(','function flushBuckets(');
 section('buildings/access','const ACCESS=','function initializeDoorMeshes(');
 section('buildings/access','function syncDoorRegion(','function updateDoorModels(');
 section('buildings/access','function doorOverlap(','function updateDoorMeshes(');
 section('game','function pushOut(','const los=');
 section('places/freight','function dockCarton(','function dockPalletLoad(');
 section('scenery/scenery','function syncPropMesh(','const heroModels=');
 for(const name of ['vehicles/phys','residents/chars','scenery/assemblies','scenery/props','scenery/esplanade',
  'scenery/street-furniture','scenery/handling','residents/player-transfers','residents/player-actions','residents/player-study'])load('js/'+name+'.js');
 if(!analytic)load('js/residents/player-driver.js');
 const loader=new T.GLTFLoader();
 ctx.anim=await loader.loadAsync('models/anim_x.json');
 ctx.avatar=await loader.loadAsync('models/Male_Adult_07.json');
 run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'});
 physInit();
 globalThis.player={pos:new V3(),yaw:0,c:makeChar('Male_Adult_07',{shadow:true}),down:0,car:null,pace:0};
 player.c.mixer.setTime(0);
 `);
 const p=ctx.player,study=ctx.PlayerStudy,h=ctx.Handling;
 let lab;
 await study.prepare(new URLSearchParams('study=player'),{preview:async options=>lab=await wardrobe.preview(options)});
 assert(study.info()?.loaded);
 const {PH,PROPS}=run('({PH,PROPS})');
 function frame(dt,pace=0){
  h.unpose();ctx.physStep(dt);
  p.pace=pace;p.pos.z+=pace*dt;
  p.c.yaw=p.yaw;
  if(!p.c.body)p.c.root.position.copy(p.pos);
  ctx.updChar(p.c,Math.abs(pace),dt,true);
  h.tick(dt,p,true);
  ctx.updProps(dt,p.pos.x,p.pos.z);
  study.tick(dt,p,{play:true});
 }
 function carton(){
  ctx.dockCarton(p.pos.x,0,p.pos.z+.68,[.463,.34,.353],.31,4.2);
  run('streamProp(PROPS.list.at(-1))');
  return PROPS.list.at(-1);
 }
 function bottle(){
  if(!ctx.Soundings)load('js/scenery/soundings.js');
  const noop=()=>{};
  ctx.document={createElement:()=>({getContext:()=>({
   fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,
   fill:noop,save:noop,restore:noop,translate:noop,scale:noop,fillText:noop,measureText:s=>({width:22*s.length})
  })})};
  const node=ctx.Soundings.build();
  delete ctx.document;
  node.position.set(0,.001,.58);
  ctx.registerLooseFixture(node,'sealed-bottle',0,.001,.58,0,ctx.Soundings.size,ctx.Soundings.mass);
  const row=PROPS.list.at(-1);
  ctx.streamProp(row);
  return row;
 }
 function dispose(){study.detach();lab.dispose();}
 return {p,ctx,h,run,section,load,PH,PROPS,study,lab,frame,carton,bottle,dispose};
}
module.exports={fixture,world};

// Begin each independent take on the floor. Inside each take playback is
// uninterrupted, including the reach, release and return to locomotion.
async function* daily(x,fps,{names=['walk','carton','toss','cup','receipt','gesture','gloves','fall','bottle'],stall=false}={}){
 const {p,ctx,h,study,frame,carton,PROPS}=x;
 const dt=1/fps;
 let bin;
 for(const name of names){
  study.detach();
  p.pos.setScalar(0);p.c.yaw=p.yaw=0;p.down=p.c.hands=p.c.talk=0;p.gloves=false;
  p.c.mixer.setTime(0);frame(dt);
  let row,duration=2;
  if(name==='carton'||name==='toss'){
   row=carton();duration=name==='carton'?4.8:2.7;
  }else if(name==='bottle'){row=x.bottle();duration=2.7;
  }else if(name==='cup'||name==='receipt'){
   bin??=ctx.StreetFurniture.register(ctx.Esplanade,{type:'bin',x:20,z:8,variant:0,site:'fit-bin'});
   p.pos.set(20,0,9);p.yaw=Math.PI;frame(.4);
   row=bin.loose.find(r=>r.t.toLowerCase()===name);
   p.pos.set(row.body.position.x,0,row.body.position.z+.53);duration=2.7;
   study.detach();frame(dt);
  }else if(name==='walk')duration=5.4;
  else if(name==='fall')duration=3.4;
  else if(name==='gesture')duration=4;
  let phase=0,pace=0;
  for(let i=0;i<Math.round(fps*duration);i++){
   const t=i/fps;
   if(row&&phase===0&&t>=.16){h.interaction(p).fn();phase=1;}
   if(row&&phase===1&&t>=(name==='carton'?3.25:1.65)){
    assert(h.held&&h.status().phase==='hold',name);
    h.interaction(p).fn(name!=='carton');phase=2;
   }
   if(name==='gesture'){p.c.talk=t>.2&&t<1.85?1:0;p.c.hands=t>=2.1&&t<3.5?1:0;}
   if(name==='gloves')p.gloves=t>=.3&&t<1.8;
   if(name==='fall'&&phase===0&&t>=.25){
    ctx.ragdoll(p.c,1.1,.25,-1.55);p.down=2.6;phase=1;
   }
   if(name==='fall'&&phase===1)p.down=2.85-t;
   if(name==='fall'&&phase===1&&t>=2.85){
    p.pos.copy(p.c.root.position);p.pos.y=0;
    ctx.releaseRagdoll(p.c);p.down=0;phase=2;
   }
   const target=name==='walk'?(t<.5?0:t<1.7?1.6421:t<3?3.4961:t<3.65?0:t<4.7?-1.4:0):
    name==='carton'&&t>=1.5&&t<2.6?1.6421:0;
   const step=stall&&i===Math.round(fps*.68)?.14:dt;
   if(name==='walk'&&t<.45)p.yaw+=dt*2.4;
   pace+=(target-pace)*(1-Math.exp(-step*(target?8:14)));
   if(name==='walk'){
    p.pos.x+=Math.sin(p.yaw)*pace*step;
    p.pos.z+=(Math.cos(p.yaw)-1)*pace*step;
   }
   frame(step,pace);
   yield {name,t,dt:step,row,props:row?[row.node||row.body?.assembly?.parts[0].node]:[],center:p.pos.clone().add(new V(0,.92,0))};
  }
  if(row){
   h.drop();
   if(!row.fragment){
    if(row.body)ctx.physRemove(row.body);
    PROPS.active.delete(row);PROPS.list.splice(PROPS.list.indexOf(row),1);
   }
  }
 }
}
module.exports.daily=daily;

const angle=(a,b,c)=>a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI;
async function measure(fps,stall){
 const x=await fixture();
 const {lab,p,h,study}=x,body=lab.root.getObjectByName('Body'),sole=lab.root.getObjectByName('Sole');
 const sk=body.skeleton,at=i=>world(sk.bones[i]);
 const hands=[[],[]],v=new V();
 const {skinIndex:j,skinWeight:w}=body.geometry.attributes;
 for(const id of new Set(body.geometry.index.array)){
  let bone,weight=0;
  for(let k=4*id;k<4*id+4;k++)if(w.array[k]>weight){bone=j.array[k];weight=w.array[k];}
  if(bone>=38&&bone<=53)hands[0].push(id);
  if(bone>=57&&bone<=72)hands[1].push(id);
 }
 const stats={};
 let previous;
 try{
  for await(const {name,t,row} of daily(x,fps,{stall})){
   const state=study.info();
   assert(state.active&&lab.root.parent===p.c.root&&!p.c.model.visible,name+' changed visible actor');
   const take=stats[name]??={frames:0,states:[],range:{}};
   take.frames++;
   if(!take.states.includes(state.motion))take.states.push(state.motion);
   function record(key,value){
    assert(Number.isFinite(value),name+' '+key+' '+t);
    const r=take.range[key]??=[value,value];
    r[0]=Math.min(r[0],value);r[1]=Math.max(r[1],value);
   }
   const tracked=[0,5,37,38,56,57,74,75,78,79].map(at);
   if(take.frames>1){
    const travel=Math.max(...tracked.map((q,i)=>q.distanceTo(previous[i])))*1000;
    if(!take.peakTravel||travel>take.peakTravel.mm)take.peakTravel={mm:+travel.toFixed(3),seconds:+t.toFixed(4)};
   }
   previous=tracked;
   assert.equal(body.material.vertexColors,!!p.gloves);
   let floor=Infinity;
   for(const i of sole.userData.sole)
    floor=Math.min(floor,sole.boneTransform(i,v).applyMatrix4(sole.matrixWorld).y);
   record('soleMM',floor*1000);
   const held=h.status()?.phase==='hold';
   for(const [side,arm,leg] of [[0,36,73],[1,55,77]]){
    record('elbowDegrees',angle(at(arm),at(arm+1),at(arm+2)));
    record('kneeDegrees',angle(at(leg),at(leg+1),at(leg+2)));
    if(!held||(!side&&row.t!=='receiving-carton'))continue;
    const b=row.body,{x,y,z}=b.shapes[0].halfExtents;
    const inv=new T.Quaternion().copy(b.quaternion).multiply(new T.Quaternion().copy(b.shapeOrientations[0])).invert();
    const center=new V().copy(b.shapeOffsets[0]).applyQuaternion(b.quaternion).add(b.position);
    let gap=Infinity;
    for(const i of hands[side]){
     body.boneTransform(i,v).applyMatrix4(body.matrixWorld).sub(center).applyQuaternion(inv);
     if(name==='bottle'){
      if(Math.abs(v.y)<.069)gap=Math.min(gap,Math.hypot(v.x,v.z)-x);
      continue;
     }
     const a=Math.abs(v.x)-x,b=Math.abs(v.y)-y,c=Math.abs(v.z)-z;
     gap=Math.min(gap,Math.min(0,Math.max(a,b,c))+Math.hypot(Math.max(0,a),Math.max(0,b),Math.max(0,c)));
    }
    record('heldSkinMM',gap*1000);
    const original=world(p.c.bones[side?'RightKnuckle':'LeftKnuckle']);
    record('knuckleOffsetMM',at(arm+9).distanceTo(original)*1000);
    // The two-hand carry grips the lower near edge instead of the
    // legacy centre. The contact must still be on that same side.
    const q=at(arm+9).sub(center).applyQuaternion(inv);
    record('knuckleSideMM',((side?-1:1)*q.x-x)*1000);
    if(name==='bottle'){
     record('centerYMM',q.y*1000);
     assert(Math.abs(q.y)<.02,'grip below bottle');
     assert(at(45).distanceTo(center)>.19,'free hand followed bottle');
    }
    if(row.t==='receiving-carton')assert(Math.abs(q.y)<y&&Math.abs(q.z)<z,'carton edge');
   }
  }
  assert(stats.walk.states.includes('run')&&stats.walk.states.includes('walk'));
  assert(stats.gesture.states.includes('agree')&&stats.gesture.states.includes('hands'));
  assert(stats.fall.states.includes('fall'));
  for(const [name,take] of Object.entries(stats)){
   const r=take.range;
   assert(r.elbowDegrees[0]>10&&r.kneeDegrees[0]>10,name+' joint angle');
   assert(r.soleMM[0]>-3,name+' below ground');
   if(r.heldSkinMM)assert(r.heldSkinMM[0]>-3&&r.heldSkinMM[1]<5,name+' grip gap '+r.heldSkinMM);
   if(r.knuckleSideMM)assert(r.knuckleSideMM[0]>5&&r.knuckleSideMM[1]<70,name+' wrong side '+r.knuckleSideMM);
   for(const key of Object.keys(r))r[key]=r[key].map(v=>+v.toFixed(4));
  }
  return {fps,stall,stats};
 }finally{x.dispose();}
}
if(require.main===module)(async()=>{
 const results=[];
 for(const [fps,stall] of [[24,false],[30,false],[60,false],[30,true]]){
  results.push(await measure(fps,stall));
  if(!process.argv.includes('--json'))console.log('Fitted walking, handling, gestures and fall passed',fps,stall?'with stall':'');
 }
 if(process.argv.includes('--json'))console.log(JSON.stringify({
  method:'Actual player and street solver. Knee and elbow angles include both sides. Floor uses the lowest outsole point. Held hand distance uses visible skinned hand vertices vs the oriented physics box or the nominal 33.5 mm bottle radius over the middle 138 mm. Negative values indicate penetration. KnuckleOffsetMM is the intentional offset of the fitted middle knuckle from the original target so the actual palm surface reaches the object. Peak travel covers 10 landmarks over one tick. Stall is 140 ms.',
  results},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
