/* Default suit in Seabright Court. The mixer, rig, compressed skin, exercise
 * models, clocks and action resolver are live. No renderer or room fixtures. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {THREE:T}=require('./player-wardrobe-test.js'),V=T.Vector3;
const src=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const events=[],ctx=vm.createContext({THREE:T,window:{},console,URLSearchParams,
 location:{hostname:'localhost',search:'?exercise=review'},commonstreetAgentEvent:(_,e)=>events.push(e)});
const run=(src,id)=>vm.runInContext(src,ctx,{filename:id});
run(`const V3=THREE.Vector3,CV=V3,clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const scene=new THREE.Scene(),LOWSHADOW=false,weather={hour:11},toast=()=>{};
 let power=true;const cityPowerAt=()=>power;`);
for(const file of ['residents/chars','scenery/assemblies','places/exercise-fit','places/fitness'])
 run(src('js/'+file+'.js'),file);
const F=ctx.Fitness,fit=ctx.ExerciseFit;
const min=(arr,f)=>Math.min(...arr.map(f));
const metrics={};
function check(label,v,lo,hi){
 assert(v>=lo&&v<=hi,label+' '+v+' outside ['+lo+', '+hi+']');
 const m=metrics[label]??=[Infinity,-Infinity];
 m[0]=Math.min(m[0],v);m[1]=Math.max(m[1],v);
}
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
   attrs[key]=new T.Float32BufferAttribute(data,a.itemSize);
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
// Centerlines of the actual high-detail swept tubes, sampled on the same
// uniform arc intervals as THREE.TubeBufferGeometry.
function tube(points,radius){
 const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p))),pt=curve.getSpacedPoints(14);
 const lines=pt.slice(1).map((v,i)=>new T.Line3(pt[i],v)),out=new V();
 return v=>min(lines,line=>line.closestPointToPoint(v,true,out).distanceTo(v))-radius;
}
const horns=[-1,1].map(s=>tube([[s*.118,1.046,-.222],[s*.225,1.049,-.152],[s*.242,1.08,-.267],
 [s*.231,1.125,-.352],[s*.21,1.218,-.428]],.022));
const rails=[-1,1].map(s=>tube([[s*.4,1.156,-.514],[s*.386,1.18,-.28],[s*.375,1.18,.071],[s*.367,1.151,.18]],.04));
const adjuster=new V(0,.801,-.208);
const stem=new T.Line3(new V(0,.839,-.296),new V(0,1.065,-.222));
const nearest=new V();
function obstructions(site,skin){
 const o=site.model.position;
 for(const [i,side] of ['L_','R_'].entries()){
  if(site.id==='spin-bike'){
   const knee=skin(o,side+'Thigh',side+'Calf');
   check('adjuster clearance',min(knee,v=>v.distanceTo(adjuster)-.038),.025,2);
   check('stem clearance',min(knee,v=>stem.closestPointToPoint(v,true,nearest).distanceTo(v)-.034),.015,2);
  }else if(site.id==='treadmill'){
   const digits=[0,1,2,3,4].flatMap(i=>['','1','2'].map(j=>side+'Finger'+i+j));
   const arm=skin(o,side+'Forearm',side+'Hand',...digits);
   check('handrail clearance',min(arm,rails[i]),.005,2);
   check('hood clearance',min(skin(o,side+'Foot',side+'Toe0'),v=>v.z+.5565),.1,3);
  }
 }
}
function seatedReach(site,skin){
 const o=site.model.position;
 for(const side of ['L_','R_']){
  const hip=skin(o,'Pelvis',side+'Thigh','Spine');
  const reach=skin(o,side+'Hand',side+'Forearm',side+'Finger02',side+'Finger12',side+'Finger22');
  check('seated reach clearance',min(reach,v=>min(hip,w=>v.distanceTo(w))),.035,.6);
 }
}
const down=new V(0,-1,0);
function measure(site,skin,actor){
 const bike=site.id==='spin-bike',origin=site.model.position;
 const bar=site.model.getObjectByName('Linear carriage')?.position;
 if(bike){
  const saddle=site.model.getObjectByName('Saddle and height clamp surfaces');
  const gaps=[];
  for(const v of skin(origin,'Pelvis','L_Thigh','R_Thigh')){
   if(Math.abs(v.x)>.099||v.z<.302||v.z>.43)continue;
   const from=new V(v.x,1.2,v.z).add(origin);
   const hit=new T.Raycaster(from,down).intersectObject(saddle)[0];
   if(hit)gaps.push(v.y+origin.y-hit.point.y);
  }
  check('seat',Math.min(...gaps),-.009,.006);
 }else{
  check('head',min(skin(origin,'Head').filter(v=>v.z>-.64&&v.z<-.4),v=>v.y-.485),-.004,.004);
  check('hips',min(skin(origin,'Pelvis').filter(v=>Math.abs(v.x)<.13),v=>v.y-.485),-.005,.005);
 }
 for(const [i,prefix] of ['L_','R_'].entries()){
  const d=i?1:-1;
  const feet=skin(origin,prefix+'Foot',prefix+'Toe0');
  if(bike){
   const pedal=site.model.getObjectByName('Toe cage '+d).getWorldPosition(new V()).sub(origin);
   const sole=feet.map(v=>v.clone().sub(pedal));
   const patch=sole.filter(v=>Math.abs(v.x)<.076&&Math.abs(v.z)<.063);
   check('pedal',min(patch,v=>v.y-(Math.abs(Math.abs(v.z)-.05)<.0065?.015:.0105)),-.002,.002);
   // Cast from the shoe against the actual return and arch of the band.
   const cage=site.model.getObjectByName('Toe cage '+d);
   for(const nose of [true,false]){
    const dir=nose?new V(0,0,-1):new V(0,1,0);
    const patch=sole.filter(v=>v.y>.043&&(nose?Math.abs(v.x)<.011:Math.abs(v.z)<.015));
    const clearance=min(patch,v=>{
     const from=v.clone().add(pedal).add(origin).addScaledVector(dir,-.03);
     const hit=new T.Raycaster(from,dir,0,.08).intersectObject(cage,true)[0];
     return hit?hit.distance-.03:Infinity;
    });
    check(nose?'toe cage':'strap clearance',clearance,-.002,.007);
   }
  }else{
   const joint=k=>actor.bones[(i?'Right':'Left')+k].getWorldPosition(new V());
   const wrist=joint('Hand'),forearm=wrist.clone().sub(joint('ForeArm'));
   const flex=forearm.angleTo(joint('Knuckle').sub(wrist));
   check('wrist degrees',flex*180/Math.PI,0,20);
   check('forearm degrees',forearm.angleTo(new V(0,1,0))*180/Math.PI,0,38);
   const back=skin(origin,'Spine2').filter(v=>v.x*d>.06&&v.x*d<.14&&v.z<-.2&&v.z>-.4);
   check('shoulder',min(back,v=>v.y-.485),-.005,.005);
   const sleeve=skin(origin,prefix+'UpperArm',prefix+'Forearm');
   check('rail clearance',min(sleeve,v=>Math.hypot(v.x+d*.515,v.z-bar.z)-.024),.01,.45);
   for(const heel of [true,false])for(const edge of [true,false]){
    const patch=feet.filter(v=>(v.z<.67)===heel&&(Math.abs(v.x)>.33)===edge);
    check('sole edges',min(patch,v=>v.y),-.002,.004);
   }
  }
  const gap=bike?horns[i]:v=>Math.hypot(v.y-bar.y,v.z-bar.z)-.018;
  for(const key of ['Hand','Finger02','Finger12','Finger22','Finger32','Finger42'])
   check(bike?'horn':'bar',min(skin(origin,prefix+key),gap),-.002,.002);
  for(const finger of [0,1,2,3,4])for(const part of ['','1'])
   assert(min(skin(origin,prefix+'Finger'+finger+part),gap)>-.002);
 }
}
async function test(){
 const loader=new T.GLTFLoader(),name='Male_Adult_07';
 ctx.addAnimSource('x',await loader.loadAsync('models/anim_x.json'),0,null);
 ctx.addTemplate(name,await loader.loadAsync('models/'+name+'.json'),'player','x',{idle:'idle',walk:'walk',run:'run'});
 const c=ctx.makeChar(name,{shadow:true}),p={c,pos:new V(),hp:100};
 const skin=sample(c.model),local=ctx.nodeMap(c.model);
 const original=ctx.location;
 for(const [hostname,search] of [['localhost',''],['localhost','?exercise=on'],['commonstreet.example','?exercise=review'],
  ['127.0.0.1','?exercise=review&study=player']]){
  ctx.location={hostname,search};assert.equal(fit.prepare(c),null);assert.equal(fit.cage({},1),false);
 }
 ctx.location=original;
 assert.equal(fit.prepare({...c,name:'other'}),null);
 for(const hostname of ['localhost','127.0.0.1','[::1]']){
  ctx.location={...original,hostname};assert(fit.prepare(c));
 }
 const sites=[['press-bench',942.1,0,1.34,12],['spin-bike',935.1,.81,.18,20],['treadmill',932.3,0,1.48,20]];
 for(const [id,x,dx,dz,duration] of sites){
  const z=337.37,stance={x:x+dx,z:z+dz};
  F.sites.push({id,x,z,stance,duration,elapsed:0,total:0});
 }
 const tracking=['Head','LeftFoot','RightFoot','LeftHand','RightHand','LeftCalf','RightCalf','LeftForeArm','RightForeArm'];
 const positions=()=>tracking.map(key=>c.bones[key].getWorldPosition(new V()));
 for(const site of F.sites){
  const belt=site.id==='treadmill',bike=site.id==='spin-bike';
  const tick=(dt,moving=0)=>{const active=F.step(dt,p,true,moving);c.root.updateMatrixWorld(true);return active;};
  const begin=(yaw,offset=0)=>{
   p.pos.set(site.stance.x+offset,.17,site.stance.z);
   p.yaw=c.yaw=yaw;
   c.root.position.copy(p.pos);ctx.updChar(c,0,0,true);
   tick(0);
   F.interaction(p).fn();
   assert(F.active);assert.equal(site.elapsed,0);
   return p.pos.clone();
  };
  const yaw=bike?-Math.PI/2:Math.PI;
  for(const rate of [24,30,60])for(const stalled of [false,true]){
   c.mixer.setTime(.37);
   const start=begin(yaw),count=events.length;
   let prev=positions(),frames=0,previousTime=0;
   const last={};
   while(F.active){
    assert(++frames<rate*(site.duration+6));
    const dt=stalled&&frames%37===7?.127:1/rate;
    if(!tick(dt))break;
    const now=positions();
    for(let i=0;i<now.length;i++)check(site.id+' speed',now[i].distanceTo(prev[i])/dt,0,6);
    prev=now;
    const t=site.elapsed,origin=site.model.position;
    if(rate===60&&(t<=1||t===site.duration))obstructions(site,skin);
    if(!t){
     assert(F.interaction(p).label.includes(belt?'0.0 m':bike?'0 turns':'0 reps'));
     if(bike)assert(site.model.getObjectByName('Crankset').rotation.x===0);
     if(!bike&&!belt&&!stalled&&frames/rate>=1.2&&frames/rate<=1.45)seatedReach(site,skin);
     continue;
    }
    if(t===site.duration)continue;
    if(!previousTime)assert(frames/rate>1);
    previousTime=t;
    site.model.updateMatrixWorld(true);
    if(!belt){if(t<=2||frames%rate===0)measure(site,skin,c);continue;}
    const map=site.model.getObjectByName('Endless tread').material.map;
    const length=2*(.946+.748)+2*Math.PI*.055;
    assert(Math.abs(map.offset.y+((t*1.8/length)%1))<1e-7);
    for(const [index,key] of ['L_','R_'].entries()){
     const phase=(t+.019+(index?0:.4))%.8;
     const sole=skin(origin,key+'Foot',key+'Toe0');
     const gap=min(sole,v=>v.y-.231);
     if(phase<.438)check('belt gap',gap,-.003,.003);
     else assert(gap>=-.002);
     const foot=local['Bip01_'+key+'Foot'].getWorldPosition(new V());
     if(last[key]&&phase>.097&&phase<.305&&phase>dt+.097)
      check('belt speed',(foot.z-last[key].z)/dt,1.79,1.81);
     last[key]=foot;
    }
   }
   assert.equal(events.length,count+1);assert.equal(events.at(-1).seconds,site.duration);
   assert.equal(events.at(-1).reason,'Set complete');
   assert(p.pos.equals(start));assert.equal(c.root.rotation.x,0);
  }
  for(const byAction of [false,true])for(const early of [false,true]){
   const start=begin(yaw+.29,.08),count=events.length;
   for(let i=0;i<(early?19:93);i++)assert(tick(1/30));
   const elapsed=site.elapsed;
   assert.equal(!elapsed,early);
   if(byAction)F.interaction(p).fn();
   let height=site.model.getObjectByName('Linear carriage')?.position.y;
   for(let i=0;F.active;i++){
    assert(i<100);tick(1/30,byAction?0:1);
    if(F.active){assert.equal(site.elapsed,elapsed);obstructions(site,skin);}
    if(height!==undefined){
     const bar=site.model.getObjectByName('Linear carriage');
     assert(bar.position.y>=height-1e-7&&bar.position.y-height<.025);
     height=bar.position.y;
     if(height<1.17)measure(site,skin,c);
    }
   }
   assert.equal(events.length,count+1);assert.equal(events.at(-1).seconds,elapsed);
   assert.equal(events.at(-1).reason,'Stopped');
   assert(p.pos.equals(start));assert.equal(c.root.rotation.x,0);assert(F.interaction(p));
   assert.equal(p.yaw,yaw+.29);
   for(const b of [local.Bip01_L_Finger02,local.Bip01_R_Finger32])
    assert(b.quaternion.angleTo(run('TPL.Male_Adult_07.scene').getObjectByName(b.name).quaternion)<.002);
  }
  if(belt){
   begin(yaw);tick(.2);run('power=false');assert(!tick(.1));assert(!F.active);
   assert.match(events.at(-1).reason,/offline/);
  }
 }
 console.log('Seabright stock exercise, 24/30/60 Hz, 127 ms stalls, entry, exit and early stops passed.');
 for(const [label,[a,b]] of Object.entries(metrics)){
  const speed=label.includes('speed'),degrees=label.includes('degrees'),factor=speed||degrees?1:1000;
  console.log(label,(a*factor).toFixed(2),(b*factor).toFixed(2),speed?'m/s':degrees?'°':'mm');
 }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
