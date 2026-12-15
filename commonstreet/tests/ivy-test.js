/* Exercise the shipped lease, rig, sleeve grip and wood contact without
 * rendering a city. Optionally record the live Three poses for the editor. */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL,fileURLToPath} = require('node:url');
const base = path.resolve(__dirname,'..');
const baseURI = pathToFileURL(base+path.sep).href;
const THREE = require(path.join(base,'lib/three.min.js'));
const read = file => fs.readFileSync(fileURLToPath(new URL(file,baseURI)));
let requests = 0, releases = 0, damaged = false;
function binary(url) {
  requests++;
  const data = read(url);
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
}
THREE.FileLoader.prototype.load = function(url, done, progress, fail) {
  queueMicrotask(()=>{
    try { done(binary(url)); } catch(error) { fail(error); }
  });
};
THREE.TextureLoader.prototype.load = function(url,done) {
  const map = new THREE.Texture();
  map.addEventListener('dispose',()=>releases++);
  queueMicrotask(()=>done(map));
  return map;
};
const ctx = vm.createContext({
  console, Blob, THREE, URL, URLSearchParams, TextDecoder, AbortController,
  location:{hostname:'localhost',search:''},
  document:{baseURI},navigator:{userAgent:'node'},window:{},
  fetch:async url=>{
    const data=binary(url);
    if (damaged) new Uint8Array(data)[1]^=1;
    return {ok:true,arrayBuffer:async()=>data};
  }
});
ctx.self=ctx;
for (const file of ['lib/GLTFLoader.js','js/residents/resident-assets.js','js/residents/ivy.js']) {
  vm.runInContext(read(file).toString(),ctx);
}
const ivy=ctx.IvyKnight;
const frame=new THREE.Vector3();
const samples=[];
async function lifecycle() {
  assert.equal(ivy.id,'AH-R0384');
  assert.equal(requests,0);
  const cancelled=ivy.acquire();
  assert.equal(ivy.acquire(),null);
  cancelled.release();
  cancelled.release();
  assert.equal(await cancelled.ready,null);
  assert.equal(cancelled.root.children.length,0);
  damaged=true;
  const retry=ivy.acquire();
  await assert.rejects(retry.ready,/matching performance/);
  assert.equal(retry.activity,'released');
  damaged=false;
}
function setup(root) {
  let total=0;
  root.traverse(m=>{
    if(!m.isSkinnedMesh) return;
    total+=m.geometry.index.count/3;
    const {skinWeight:w,skinIndex:j}=m.geometry.attributes;
    for(let i=0;i<w.count;i++){
      const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      assert(Math.min(...weights)>=0);
      assert(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.00001);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<m.skeleton.bones.length);
    }
  });
  assert(total<121842);
  console.log(total,'submitted triangles');
}
function lowest(mesh) {
  let bottom=Infinity;
  for(let j=0;j<mesh.geometry.getAttribute('position').count;j++){
    mesh.boneTransform(j,frame);
    bottom=Math.min(bottom,frame.y);
  }
  return bottom;
}
function eyeDirection(head,face) {
  const [,,down,eye]=face.morphTargetInfluences;
  // Approximate the deformed iris ray from the measured key offsets.
  const ray=new THREE.Vector3(eye*.0036,-down*.0063,.012).normalize();
  return ray.applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
}
function checkGlance(head,face,yaw) {
  const blink=face.morphTargetInfluences[0],ray=eyeDirection(head,face);
  assert(blink<.1&&Math.abs(Math.atan2(ray.x,ray.z)-yaw)<.055,'visitor bearing missed');
  assert(Math.abs(ray.y)<.085,'still looking at the cover');
}
function checkRead(head,face,inverse) {
  // Project from the bridge of the nose to the plane of the track list.
  const pupil=head.localToWorld(new THREE.Vector3(0,.084,.084)).applyMatrix4(inverse);
  const ray=eyeDirection(head,face).transformDirection(inverse);
  assert(pupil.z<0&&ray.z>0,'wrong side of the sleeve');
  const point=pupil.addScaledVector(ray,(-.0025-pupil.z)/ray.z);
  assert(Math.max(Math.abs(point.x),Math.abs(point.y))<.15,'eyes passed the edge of the sleeve');
}
async function exercise(hz,destination,interrupt=false,stall=false) {
  const actor = ivy.acquire();
  const scene = new THREE.Group();
  const root=actor.root;
  scene.add(root);
  assert.equal(await actor.ready,actor);
  assert.equal(actor.album.userData.title,'Landing Light');
  assert.equal(ivy.acquire(),null);
  if(hz===24 && !interrupt) setup(root);
  const body = root.getObjectByName('Ivy');
  const coat = root.getObjectByName('Windbreaker');
  const shirt = root.getObjectByName('RoseTee');
  const position = coat.geometry.attributes.position;
  const sole = root.getObjectByName('Soles');
  const skeleton = body.skeleton;
  const poses = [];
  if(destination && ctx.location.search){
    const {position,normal,color}=shirt.geometry.attributes;
    fs.writeFileSync(destination+'-knit.bin',Buffer.concat([position,normal,body.geometry.attributes.normal].map(a=>
      Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))));
    fs.writeFileSync(destination+'-fit.bin',Buffer.concat([body.geometry.attributes.position,color].map(a=>
      Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))));
  }
  const file = destination ? fs.openSync(destination+'.bin','w') : null;
  const actions = new Set();
  let floor=Infinity,raised=0,held=0,step=0;
  let last=position.array.slice();
  // Protect the photographic eye registration. Check the full iris span,
  // avoiding the earlier lower mask which stretched the iris on closure.
  const keys=body.geometry.morphAttributes.position;
  const attrs=body.geometry.attributes.position;
  assert.equal(keys.length,4);
  for(const sign of [-1,1]) {
    const open=[],closed=[];
    let drop=0;
    for(let j=0;j<attrs.count;j++){
      if(Math.abs(attrs.getX(j)-sign*.032)>.006 ||
         Math.abs(attrs.getY(j)-1.573)>.006 || attrs.getZ(j)<.052) continue;
      open.push(attrs.getY(j));
      closed.push(attrs.getY(j)+keys[0].getY(j));
      drop+=keys[2].getY(j);
    }
    assert(open.length>5);
    assert(drop/open.length<-.004);
    const ratio=(Math.max(...closed)-Math.min(...closed))/(Math.max(...open)-Math.min(...open));
    assert(ratio>.06 && ratio<.2);
  }
  const pads=[];
  // Named scan samples from the two pinches and the four retiring pads.
  // The old nearest-point search can select a ring finger on a depth tie.
  const anchors=[3557,2133,61726,62825]; // low thumb/index, high thumb/index
  const resting=[1870,2236,63488,63209]; // low ring/little, high ring/little
  const lifted=resting.map(()=>0);
  let gap=0,slip=0,firstTouch=null,firstLoose=null,secondLoose=null;
  let printLook=0,recovered=false;
  const raw=body.geometry.attributes.position;
  const review=ctx.location.search==='?vinyl=review';
  const fingers=['R','L'].map(side=>root.getObjectByName('Little'+side+'2'));
  const cuffs=['R','L'].map((side,i)=>{
    const hand=root.getObjectByName('Hand'+side),rim=[];
    for(let j=0;j<position.count;j++){
      if(position.getZ(j)>.22&&position.getX(j)*(i?1:-1)>0&&
        Math.round(coat.geometry.attributes.uv.getY(j)*1152)===1014)rim.push(j);
    }
    assert.equal(rim.length,33);
    if(review){
      const knit=shirt.geometry.attributes;
      const wrist=hand.getWorldPosition(new THREE.Vector3());
      const axis=wrist.clone().sub(hand.parent.getWorldPosition(new THREE.Vector3())).normalize();
      let lip=0;
      for(let j=0;j<knit.position.count;j++){
        if(Math.abs(knit.uv.getY(j)-1.2)>.00001)continue;
        shirt.boneTransform(j,frame);
        if(frame.distanceTo(wrist)>.05)continue;
        const depth=frame.sub(wrist).dot(axis);
        const radius=frame.addScaledVector(axis,-depth).length();
        assert(depth<-.010&&radius>.022&&radius<.027,'inner cuff left open');
        lip++;
      }
      assert.equal(lip,32);
    }
    return {rim,hand,ring:root.getObjectByName('Ring'+side+'2')};
  });
  let minRadius=Infinity,maxRadius=0,peakRingTurnRad=0,maxWristBend=0;
  const head=root.getObjectByName('Head');
  let readSamples=0,peakReversal=0,maxReadReach=0;
  const lastFinger=[0,0];
  if(review){
    const tee=shirt.geometry.attributes.position;
    let rear=0;
    for(let i=0;i<tee.count;i++)if(tee.getZ(i)<-.09)rear=Math.max(rear,tee.getY(i));
    assert(rear>1.451&&rear<1.453);
    const n=body.geometry.attributes.normal;
    for(let i=0;i<raw.count;i++){
      if(raw.getY(i)>=1.465||raw.getZ(i)>-.085||Math.abs(raw.getX(i))>.012)continue;
      assert(n.getZ(i)<-.9);
    }
  }
  for(const side of [-1,1]) for(const wall of [-1,1]){
    let best=Infinity,contact=-1;
    for(let j=0;j<raw.count;j++){
      const x=raw.getX(j)*side,z=wall*(raw.getZ(j)-.408);
      if(x<.123||x>.155||z<.0025||z>best) continue;
      best=z;
      contact=j;
    }
    assert(best<.004);
    pads.push(contact);
  }
  for(let i=0;i<=hz*9;i++){
    const t=i/hz;
    const near=interrupt ? t>=1.72 && t<4.2 : t>=4.91 && t<7.3;
    const late=stall&&[1.22,3.74,4.66].some(at=>i===Math.round(at*hz));
    const dt=late?.72:i?1/hz:0;
    actor.update(dt,{near,yaw:interrupt?-.62:.54,wind:2.7});
    root.updateMatrixWorld(true);
    skeleton.update();
    if(review&&interrupt&&t>=2.17&&t<2.29)checkGlance(head,body,-.62);
    actions.add(actor.activity);
    assert(skeleton.boneMatrices.every(Number.isFinite));
    const contact=lowest(actor.album);
    floor=Math.min(floor,contact);
    raised=Math.max(raised,contact);
    if (actor.activity==='offer') {
      assert(Math.abs(contact-.95)<1e-5);
      held++;
    }
    for(const [side,finger] of fingers.entries()){
      const turn=Math.abs(finger.rotation.y);
      if(!review||contact>.95001)assert(turn<1e-5,'released with unsupported sleeve');
      if(review&&actor.activity==='offer')assert(turn>.14);
      if(i)assert(Math.abs(turn-lastFinger[side])<.7*Math.min(.12,dt),'abrupt finger curl');
      lastFinger[side]=turn;
      if(review){
        const {rim,hand,ring}=cuffs[side];
        const wrist=hand.getWorldPosition(new THREE.Vector3());
        const arm=hand.parent.parent,reach=hand.position.length()+hand.parent.position.length();
        const extension=wrist.distanceTo(arm.getWorldPosition(frame))/reach;
        assert(extension<.99,'arm at full extension');
        if(actor.activity==='read')maxReadReach=Math.max(maxReadReach,extension);
        const axis=wrist.clone().sub(hand.parent.getWorldPosition(new THREE.Vector3())).normalize();
        maxWristBend=Math.max(maxWristBend,axis.angleTo(hand.getWorldDirection(new THREE.Vector3())));
        for(const id of rim){
          frame.fromBufferAttribute(position,id).sub(wrist);
          const r=frame.addScaledVector(axis,-frame.dot(axis)).length();
          minRadius=Math.min(minRadius,r);
          maxRadius=Math.max(maxRadius,r);
        }
        if(actor.phase>4.65&&contact>.95001)peakRingTurnRad=Math.max(peakRingTurnRad,Math.abs(ring.rotation.z));
      }
    }
    if(i%5===0) assert(Math.abs(lowest(sole))<1e-5);
    const inverse=actor.record.matrixWorld.clone().invert();
    const supported=contact<=.950001;
    if(review&&actor.phase>=2.08&&actor.phase<=2.66){
      // The low hand has overtaken its partner, carrying the top edge
      // forward and the back cover up. Keep this true during a glance.
      const [low,high]=cuffs.map(({hand})=>hand.getWorldPosition(frame).y);
      const normal=actor.record.getWorldDirection(frame);
      assert(low-high>.11&&normal.y<-.24&&contact>1.02,'missing diagonal read');
      peakReversal=Math.max(peakReversal,low-high);
      if(!readSamples){
        const previous=actor.record.matrixWorld.clone(),nylon=position.array.slice();
        actor.update(0,{near,yaw:interrupt?-.62:.54,wind:2.7});
        root.updateMatrixWorld(true);
        assert(actor.record.matrixWorld.equals(previous),'sleeve drifted while paused');
        assert.deepEqual(position.array,nylon,'coat drifted while paused');
      }
      readSamples++;
    }
    if(review&&!interrupt&&actor.phase>=1.35&&actor.phase<=3.98&&body.morphTargetInfluences[0]<.08)
      checkRead(head,body,inverse);
    if(review&&supported&&actor.phase>5&&firstTouch===null)firstTouch=t;
    if(review&&firstTouch!==null&&supported){
      const [closed,,down]=body.morphTargetInfluences;
      if(closed<.2)printLook=Math.max(printLook,down);
      if(printLook>.38&&actor.phase>.30&&actor.phase<.54&&down<.14&&closed<.2)
        recovered=true;
    }
    // Check every original load-bearing sample in the air. Only thumb
    // and index must stay on both faces when the counter takes the weight.
    for(const index of review?(supported?anchors:anchors.concat(pads)):pads) {
      body.boneTransform(index,frame);
      frame.applyMatrix4(inverse);
      assert(Math.abs(frame.x)<.1575 && Math.abs(frame.y)<.1575);
      gap=Math.max(gap,Math.abs(frame.z)-.0025);
      assert(Math.abs(frame.z)>.0024 && Math.abs(frame.z)<.0043);
      if(review&&anchors.includes(index))
        assert.equal(frame.z<0,index===3557||index===61726,'pinch lost its opposing face');
      if(review&&index===62825)slip=Math.max(slip,raw.getY(index)-1.1075-frame.y);
    }
    if(review)for(const [j,index] of resting.entries()){
      body.boneTransform(index,frame);
      const clearance=frame.applyMatrix4(inverse).z-.0025;
      assert(clearance>0&&clearance<.009,'pad crossed or lost the sleeve');
      if(!supported)assert(clearance<.0005,'finger free while carrying the record');
      lifted[j]=Math.max(lifted[j],clearance);
      if(actor.phase>5&&clearance>.001){
        if(j===3&&firstLoose===null)firstLoose=t;
        if(j===1&&secondLoose===null)secondLoose=t;
      }
    }
    for(let j=0;j<last.length;j++) step=Math.max(step,Math.abs(last[j]-position.array[j]));
    last.set(position.array);
    if(destination) {
      poses.push({matrices:Array.from(skeleton.boneMatrices),morphs:body.morphTargetInfluences.slice(),
                  phase:actor.phase,activity:actor.activity});
      fs.writeSync(file,Buffer.from(position.array.buffer,position.array.byteOffset,position.array.byteLength));
    }
  }
  if(destination){
    fs.closeSync(file);
    fs.writeFileSync(destination+'.json',JSON.stringify(poses));
  }
  console.log(hz,stall?'stall':interrupt?'interrupt':'show','support range',floor,raised,'max component step',step);
  assert(floor>.94999 && floor<.95001 && raised>1.03);
  assert(actions.has('read')&&actions.has('lift')&&actions.has('lower'));
  if(interrupt) assert(actions.has('acknowledge'));
  else assert(held>hz);
  assert(step<.034);
  if(review){
    assert(readSamples>=hz*.40&&peakReversal>.14,'read too brief or hands barely moved');
    assert(maxReadReach<.92,'arm near full extension during turn');
    assert(gap<.0012);
    assert(minRadius>.033&&maxRadius<.041,'elastic separated from the wrist');
    assert(maxWristBend<.86,'wrist folded sharply against the reading angle');
    assert(peakRingTurnRad>.025,'missing pressure change before landing');
    assert(firstTouch!==null&&firstLoose>firstTouch&&secondLoose>firstLoose+.08,'load transfer out of order');
    assert(recovered,'print check did not finish before the next lift');
    assert(lifted[3]>.006&&lifted[2]>.003&&lifted[1]>.003&&lifted[0]>.002);
    assert(slip>.010&&slip<.014,'high hand did not settle along the edge');
  }
  actor.update(.72,{near:true,yaw:-.64,wind:4});
  assert(Number.isFinite(actor.phase));
  const before=releases;
  actor.release();
  assert.equal(scene.children.length,0);
  assert.equal(actor.album,null);
  assert(releases>before);
  assert.equal(ctx.ResidentAssets.resourceCount(),0);
  samples.push({hz,interrupt,albumLowM:floor,albumHighM:raised,offerFrames:held,
    ...(review?{stall,nylonRadiusMM:[minRadius*1000,maxRadius*1000],peakRingTurnRad,
      maxWristBendDeg:maxWristBend*180/Math.PI,highHandSlideMM:slip*1000,
      maxReadReach,peakReversalMM:peakReversal*1000,readSamples,
      padReleaseMM:lifted.map(v=>v*1000),firstTouch,firstLoose,secondLoose}:{}),
    largestComponentStepM:step,maxSampledPadGapMM:gap*1000,activities:[...actions]});
}
async function visitorStudy(yaw,stay,hz){
  const actor=ivy.acquire();await actor.ready;
  const head=actor.root.getObjectByName('Head'),face=actor.root.getObjectByName('Ivy'),album=actor.album;
  let maxTurn=0,minEye=1,maxEye=-1,blink=0,returnEye=0,peakPitch=0,last=head.rotation.y;
  const onset=[];
  for(let i=0;i<Math.round((stay+1.2)*hz);i++){
    const t=i/hz,near=t<stay;
    actor.update(1/hz,{near,yaw:near?yaw:0,wind:1.1});
    actor.root.updateMatrixWorld(true);
    assert.equal(actor.album,album);
    assert(Math.abs(head.rotation.y)<=.61+1e-6);
    assert(Math.abs(head.rotation.y-last)*hz<4.5,JSON.stringify({t,last,yaw,stay,hz,current:head.rotation.y}));
    last=head.rotation.y;
    const [closed,,down,eye]=face.morphTargetInfluences;
    assert([closed,down,eye].every(Number.isFinite));
    if(t>=.40&&t<.50)checkGlance(head,face,yaw);
    if(t<.24)onset.push({lead:Math.abs(eye),yaw:Math.abs(head.rotation.y)});
    if(near&&t<.75)maxTurn=Math.max(maxTurn,Math.sign(yaw)*head.rotation.y);
    if(t>.6&&t<1.04)blink=Math.max(blink,closed);
    if(t>1.08&&t<1.45){
      peakPitch=Math.max(peakPitch,head.rotation.x);
      returnEye=Math.max(returnEye,down);
      if(stay>=2)assert.equal(actor.activity,'offer');
    }
    if(actor.activity==='offer'){
      assert(Math.abs(lowest(album)-.95)<1e-5);
      if(stay>=2&&t>.65&&t<1.14){
        const title=actor.record.getWorldDirection(new THREE.Vector3());
        assert(title.y>.075&&title.y<.11,'offer needs a supported tip');
        if(yaw)assert(Math.sign(yaw)*title.x>.09,'title turned away from guest');
      }
    }
    if(!near&&t>stay+.5&&actor.phase<.54)
      assert(actor.record.getWorldDirection(new THREE.Vector3()).z>.9999,'offer did not settle after departure');
    minEye=Math.min(minEye,eye);maxEye=Math.max(maxEye,eye);
  }
  if(Math.abs(yaw)>.2){
    assert(maxTurn>.26,'acknowledgment did not turn toward the visitor');
    assert(onset[0].lead>onset[0].yaw,'eyes must lead the neck');
  }
  if(stay>=2)assert(blink>.88&&returnEye>.48&&peakPitch>.085,'no visible break in eye contact');
  assert(maxEye<=1&&minEye>=-1);
  actor.release();
  assert.equal(ctx.ResidentAssets.resourceCount(),0);
}
(async()=>{
  await lifecycle();
  const dest=process.argv[2]==='--record' ? process.argv[3] : null;
  for(const review of dest?[process.argv.includes('--vinyl')]:[false,true]){
    ctx.location.search=review?'?vinyl=review':'';
    for(const hz of [24,30,60]) await exercise(hz,hz===24?dest:null);
    if(review)for(const hz of [24,30,60])await exercise(hz,null,false,true);
    for(const hz of review?[24,30,60]:[24])
      await exercise(hz,dest&&hz===24?dest+'-interrupt':null,true);
  }
  if(!dest){
    ctx.location.search='?vinyl=review';
    for(const hz of [24,30,60])for(const yaw of [-.63,0,.63])for(const stay of [.5,2,6])
      await visitorStudy(yaw,stay,hz);
    console.log('Ivy • 27 passes across three visitor angles, stays and frame rates');
  }
  if (dest && process.argv[4]) {
    fs.writeFileSync(process.argv[4], JSON.stringify({id:ivy.id,samples},null,2)+'\n');
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
