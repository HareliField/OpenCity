/* Quantitative gait test under translated and yawed parents.
 * The commands and smoothing rates match the opt-in mover in main.js.
 */
const {THREE,wardrobe}=require('../../commonstreet/tests/player-wardrobe-test.js');
const fs=require('node:fs');
const assert=require('node:assert/strict');
function path(lab,mode='city') {
  const trajectory=[];
  let x=0,z=0,yaw=0,turn=0,speed=0;
  const dt=1/60, city=mode!=='step',turns=mode==='city';
  for(let i=0;i<450;i++) {
    const command=i<20?0:i<120?lab.travel.walk.speed:i<230?lab.travel.run.speed:i<300?(city?lab.travel.walk.speed:1.35):i<352?0:i<400?(city?-1.4:-.9):0;
    const steering=turns?i>=67&&i<101?.54:i>=141&&i<180?-.42:i>=234&&i<278?.49:i>=367&&i<391?-.5:0:0;
    turn+=(steering*2.28-turn)*(1-Math.exp(-14*dt));yaw+=dt*turn;
    speed=city?speed+(command-speed)*(1-Math.exp(-(command?8:14)*dt)):command;
    x+=Math.sin(yaw)*speed*dt;z+=Math.cos(yaw)*speed*dt;
    trajectory.push({name:'drive',t:i*dt,speed,x,z,yaw,command,turn});
  }
  return trajectory;
}
const summary=(values)=>{
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b);
  return {n:a.length,median:a[Math.floor(.5*a.length)],p95:a[Math.floor(.95*a.length)],max:a.at(-1)};
};
function inspect(lab,mode){
  const actor=new THREE.Group();actor.add(lab.root);
  const sole=lab.root.getObjectByName('Sole');
  const count=sole.geometry.attributes.position.count;
  const point=new THREE.Vector3();
  const dt=1/60;
  const records=path(lab,mode);
  let last;
  for(const [i,r] of records.entries()){
    actor.position.set(r.x,0,r.z);actor.rotation.y=r.yaw;
    const result=lab.advance(dt,r.speed);
    actor.updateMatrixWorld(true);
    const p=new Float64Array(count*3);
    let minimum=Infinity,low=0,stable=0,minSum=Infinity;
    const nearest=[0,0],heights=[Infinity,Infinity];
    let nearFloorMax=0;
    for(let j=0;j<count;j++){
      sole.boneTransform(j,point);
      point.applyMatrix4(sole.matrixWorld).toArray(p,3*j);
      const side=j<count/2?0:1;
      if(point.y<heights[side]){heights[side]=point.y;nearest[side]=3*j;}
      if(last&&Math.min(last[3*j+1],point.y)<.01){
        nearFloorMax=Math.max(nearFloorMax,1e3*Math.hypot(point.x-last[3*j],point.z-last[3*j+2]));
      }
      if(point.y<minimum){minimum=point.y;low=j*3;}
      if(last&&last[3*j+1]+point.y<minSum){minSum=last[3*j+1]+point.y;stable=3*j;}
    }
    const slide=id=>1e3*Math.hypot(p[id]-last[id],p[id+2]-last[id+2]);
    r.motion=result.motion;r.clipTime=result.time;r.transition=result.transition;r.flight=minimum>.002;
    r.lowMM=minimum*1000;r.foot=low<count*1.5?'left':'right';
    if(last&&!r.flight){r.slide=slide(low);if(minSum<.008)r.stableSlide=slide(stable);}
    r.nearFloorMaxMM=nearFloorMax;
    r.heightMM=heights.map(v=>v*1e3);
    r.displacementMM=last?nearest.map(slide):[0,0];
    last=p;
  }
  const result={};
  for(const [key,a,b,target] of [['start',20,43,'walk'],['walking',60,115,'walk'],['acceleration',120,144,'run'],['running',153,226,'run'],['braking',230,256,'walk'],['stop',300,330,'idle'],['reverse',352,378,'walk'],['reverseStop',400,430,'idle']]){
    const frames=records.slice(a,b), first=records.findIndex((x,i)=>i>=a&&x.motion===target);
    result[key]={requested:a,first,delay:first<0?null:first-a,lowestPointMM:summary(frames.map(x=>x.slide)),sameSupportedPointMM:summary(frames.map(x=>x.stableSlide))};
  }
  return {mode,summary:result,nearFloorMaxMM:summary(records.map(r=>r.nearFloorMaxMM)),records};
}
// Test both cold idle and the stance left by braking in reverse. Inspect
// actual world matrices after rotating the owner group in place.
function pivot(lab,sign,afterBraking){
  const owner=new THREE.Group();
  owner.add(lab.root);
  lab.resetDrive();
  const sole=lab.root.getObjectByName('Sole'),bones=sole.skeleton.bones;
  const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
  if(afterBraking){
    for(const r of path(lab,'city')){
      owner.position.set(r.x,0,r.z);owner.rotation.y=r.yaw;
      lab.advance(1/60,r.speed);
    }
  }
  const start=owner.rotation.y,rate=2.85;
  let angular=0;
  const states=[];
  const ticks=afterBraking?133:70;
  for(let i=0;i<ticks+70;i++){
    const active=i<ticks?rate*sign:0;
    angular=afterBraking?active:angular+(active-angular)*(1-Math.exp(-14/60));
    owner.rotation.y+=angular/60;
    lab.advance(1/60,0);owner.updateMatrixWorld(true);
    inverse.copy(owner.matrixWorld).invert();
    const mm=[75,79].map(j=>bones[j].getWorldPosition(point).applyMatrix4(inverse).x*1000);
    assert(mm[0]>=50&&mm[1]<=-50,'crossed stance '+JSON.stringify({i,sign,afterBraking,mm}));
    states.push({tick:i,degrees:(owner.rotation.y-start)*180/Math.PI,leftMM:mm[0],rightMM:mm[1]});
  }
  const closest=states.reduce((a,b)=>a.leftMM-a.rightMM<b.leftMM-b.rightMM?a:b);
  const atAngle=angle=>states.find(s=>Math.abs(s.degrees)>=angle);
  assert(atAngle(afterBraking?360:180));
  return {sign,afterBraking,closest,halfTurn:atAngle(180),fullTurn:atAngle(360),settled:states.at(-1)};
}
if(require.main===module)(async()=>{
 for(const mode of ['step','straight','city']){
   const test=await wardrobe.preview();
   const result=inspect(test,mode);
   console.log(mode,Object.entries(result.summary).map(([name,val])=>[name,val.delay,+val.lowestPointMM.median?.toFixed(2),+val.lowestPointMM.p95?.toFixed(1)]));
   const folder=process.argv[2]||__dirname;
   fs.writeFileSync(folder+'/ground-'+mode+'.json',JSON.stringify(result,null,2)+'\n');
   for(const [event,m] of Object.entries(result.summary)){
     if(['start','acceleration','braking','stop','reverse','reverseStop'].includes(event)){
       assert(m.delay!==null&&m.delay<=(mode==='step'?10:16),mode+' delayed '+event);
     }
     assert(m.lowestPointMM.median<2,mode+' drift during '+event);
     assert(m.sameSupportedPointMM.median<2.5,mode+' unstable support during '+event);
   }
   if(mode==='city'){
     const turns=[];
     for(const braking of [false,true])for(const sign of [-1,1])turns.push(pivot(test,sign,braking));
     fs.writeFileSync(folder+'/ground-turns.json',JSON.stringify(turns,null,2)+'\n');
     for(const tick of [51,109,299]){
       const r=result.records[tick];
       assert(r.heightMM[1]>20&&r.displacementMM[1]<78,'rear toe snap at '+tick);
     }
   }
   assert(result.nearFloorMaxMM.max<80,mode+' near-floor toe displacement');
   assert(result.records.every(r=>r.lowMM>-.01));
   assert(result.records.some(r=>r.flight&&r.motion==='run'));
   test.dispose();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={path,inspect};
