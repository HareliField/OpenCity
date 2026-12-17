// Real wardrobe, action rig, hand tool and Verve soil. No city or renderer.
// The hidden input is sampled AFTER the live controller has set its pose.
const assert=require('node:assert/strict');
const T=require('../lib/three.min.js'),V=T.Vector3,Q=T.Quaternion,M=T.Matrix4;
const {fixture,world}=require('./player-actions-test.js');
const direction=(a,b)=>b.clone().sub(a).normalize();
const sides=[[1,36,73],[-1,55,77]];
const segments=[1,2,3,4,5,35,36,37,54,55,56,73,74,77,78];
const mm=n=>Math.round(n*1e5)/100;
async function verify(){
 const x=await fixture({analytic:true}),{ctx,p,lab,study,load}=x,c=p.c;
 const get=name=>lab.root.getObjectByName(name),body=get('Body');
 const bones=body.skeleton.bones,source=bones.map(b=>c.model.getObjectByName(b.name));
 const at=i=>world(bones[i]),goal=i=>world(source[i]);
 const point=new V(),q=new V();
 const regions=[];
 for(const name of ['Body','Field','Twill','Collar','Sole','Leather']){
  const mesh=get(name),{position,skinIndex}=mesh.geometry.attributes,groups={};
  for(const i of new Set(mesh.geometry.index.array)){
   const key=name==='Body'?(skinIndex.getX(i)<36?'face':position.getX(i)>0?'left':'right'):
    name==='Field'&&i>=1357?'sleeve':name;
   (groups[key]??=[]).push(i);
  }
  for(const [key,ids] of Object.entries(groups))regions.push({mesh,key,ids});
 }
 for(const file of ['works-plan','ground-field','clay','dig-motion','recovery'])
  load('js/streets/verve/'+file+'.js');
 const clay=ctx.VerveClay.create(),grid=clay.grid;
 const height=(x,z)=>grid.height(x,z)??ctx.VerveWorksPlan.surface(x,z);
 const bed={height,ceiling:()=>Math.max(.16,grid.geo.boundingBox.max.y),
  sample:(x,z)=>({height:height(x,z),kind:grid.contains(x,z)?'mud':'asphalt'})};
 ctx.VerveSite={ground:{bed}};
 study.detach();
 c.root.add(lab.root);
 const actions=ctx.PlayerActions.bind(lab),stats={};
 const original=body.geometry.attributes.position.array.slice(),twill=get('Twill').geometry.attributes.position.array.slice();
 function take(motion,fps,yaw,sign,stalled){
  const name=motion+' '+fps+(stalled?' stall':''),slip=motion==='slip';
  const recovery=ctx.VerveRecovery.create(bed),dig=ctx.VerveDigMotion.create(bed);
  const actor=slip?recovery:dig;
  const start=slip?250.75:250.50;
  p.yaw=c.yaw=yaw;p.pos.set(start,height(start,350),350);c.root.position.copy(p.pos);
  p.hp=100;p.down=p.pace=p.spd=0;c.model.visible=true;
  c.mixer.setTime(sign>0?0:.47);ctx.updChar(c,0,0,true);
  recovery.ground(p);lab.resetDrive();lab.advance(0,0);
  const lengths=segments.map(i=>at(i).distanceTo(at(i+1)));
  const local=(x,z)=>new V(x,0,z).applyAxisAngle(new V(0,1,0),yaw).add(p.pos);
  const reach=sign>0?.76:.88,edge=local(0,reach),pile=local(sign*(sign>0?.53:.65),reach-.06);
  const target={x:edge.x,z:edge.z,y:p.pos.y-(sign>0?.025:.28),pileX:pile.x,pileY:p.pos.y,pileZ:pile.z,depth:.11};
  assert(actor.start(p,slip?{speed:sign>0?0:4.7,side:.23}:target));
  const stats0=stats[name]={},times=[],phases=new Set();
  function max(key,value){
   assert(Number.isFinite(value),name+' '+key);
   stats0[key]=Math.max(stats0[key]??-Infinity,value);
  }
  const lower=(key,value)=>max(key,-value);
  let t=0,frames=0,caught=0;
  while(actor.busy&&frames<fps*5){
   const dt=stalled&&[.36,1.07,2.05].some(a=>t<a&&t+1/fps>=a)?.117:1/fps;
   t+=dt;frames++;
   c.model.visible=true;
   actor.unpose();ctx.updChar(c,0,dt,true);actor.step(dt,p,{cut(){},tip(){}});
   if(!actor.busy)break;
   const state=actor.report();
   phases.add(state.phase);
   c.model.visible=false;
   const saved=source.map(b=>b&&b.matrixWorld.clone());
   const startMS=performance.now();
   const pose=actions.step(dt,p,c.model,{groundMotion:motion});
   times.push(performance.now()-startMS);
   assert.equal(pose.motion,motion);
   assert(lab.root.visible&&lab.root.parent===c.root&&body.visible&&!c.model.visible);
   for(let i=0;i<source.length;i++)if(source[i])assert(saved[i].equals(source[i].matrixWorld),'source mutated');
   segments.forEach((i,j)=>max('length',Math.abs(lengths[j]-at(i).distanceTo(at(i+1)))));
   for(const i of [0,4,5,6])max(i===6?'head':'torso',at(i).distanceTo(goal(i)));
   const tool=c.root.getObjectByName('Verve garden spade'),inverse=tool?.matrixWorld.clone().invert();
   const grips={};
   for(const [s,arm,leg] of sides){
    const hand=arm+2;
    max('wrist',at(hand).distanceTo(goal(hand)));
    max('elbow',at(arm+1).distanceTo(goal(arm+1)));
    max('ankle',at(leg+2).distanceTo(goal(leg+2)));
    max('knee',at(leg+1).distanceTo(goal(leg+1)));
    const along=direction(at(hand),at(hand+7));
    const across=direction(at(hand+4),at(hand+13)).multiplyScalar(s).projectOnPlane(along).normalize();
    const normal=across.clone().cross(along);
    const landmark=at(hand).addScaledVector(along,.081).addScaledVector(normal,.029);
    const reference=source[hand].localToWorld(new V(.081,.029,0));
    const rot=source[hand].getWorldQuaternion(new Q());
    max('palm',landmark.distanceTo(reference));
    max('axis',Math.max(along.angleTo(new V(1,0,0).applyQuaternion(rot)),normal.angleTo(new V(0,1,0).applyQuaternion(rot))));
    if(!tool||state.progress<.36)continue;
    const a=reference.applyMatrix4(inverse),cross=a.y>1.02;
    if(Math.hypot(cross?a.y-1.095:a.x,a.z+.058)>.003)continue;
    const g=landmark.applyMatrix4(inverse);
    max('grip',Math.hypot(cross?g.y-1.095:g.x,g.z+.058));
    grips[s>0?'left':'right']={cross};caught++;
   }
   // Sweep all visible hand vertices in contact and all ground-facing
   // clothing. An evenly spaced subset suffices for the dense head scan.
   if(frames%Math.ceil(fps/24)!==0)continue;
   for(const {mesh,key,ids} of regions){
    let low=Infinity,gap=Infinity;
    const grip=grips[key];
    for(let j=0;j<ids.length;j+=key==='face'?20:1){
     mesh.boneTransform(ids[j],point).applyMatrix4(mesh.matrixWorld);
     if(point.y<.3)low=Math.min(low,point.y-height(point.x,point.z));
     if(grip){
      q.copy(point).applyMatrix4(inverse);
      gap=Math.min(gap,Math.hypot(grip.cross?q.y-1.095:q.x,q.z+.058)-(grip.cross?.020:.0185));
     }
    }
    if(grip){max('gap',gap);lower('intrusion',gap);}
    if(low!==Infinity)lower('below'+key,low);
    if(key==='Sole')max('sole',low);
    if(slip&&t>.8&&t<1.13&&['left','right','Field','Collar'].includes(key))max('rest'+key,low);
   }
  }
  assert(!actor.busy&&frames>fps*2);
  if(slip)for(const phase of ['fall','catch','rest','roll','brace','kneel','rise','settle'])assert(phases.has(phase));
  else assert(caught>fps*3,'both hands must reach the tool');
  actor.cancel();actions.reset();
  assert.deepEqual(body.geometry.attributes.position.array,original,'skin edit persisted');
  assert.deepEqual(get('Twill').geometry.attributes.position.array,twill,'trouser edit persisted');
  times.sort((a,b)=>a-b);
  console.log(name,'frames',frames,'median action ms',times[times.length>>1].toFixed(2),
   'max mm',Object.fromEntries(Object.entries(stats0).map(([k,v])=>[k,k==='axis'?+(v*180/Math.PI).toFixed(2):mm(v)])));
 }
 try{
  for(const [fps,yaw,sign,stall] of [[24,0,1,false],[60,2.23,-1,true]])
   for(const motion of ['spade','slip'])take(motion,fps,yaw,sign,stall);
  lab.resetDrive();c.guard=1;c.model.visible=false;
  for(let i=0;i<28;i++){
   if(i===8)c.punch=0;
   if(i===20)c.guard=0;
   ctx.updChar(c,0,1/30,true);
   const state=actions.step(1/30,p,c.model);
   if(i>=4&&i<20){
    assert.equal(state.motion,c.punch>=0?'punch':'guard');
    for(const hand of [38,57]){
     assert(at(hand).distanceTo(goal(hand))<.015);
     assert(at(hand+9).distanceTo(at(hand))<.10,'fingers did not curl');
    }
   }
   if(i===27)assert.equal(state.motion,'idle');
  }
 }finally{actions.reset();lab.root.parent.remove(lab.root);x.dispose();}
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
