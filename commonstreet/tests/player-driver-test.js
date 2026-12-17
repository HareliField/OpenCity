/* Validate the delivered driver binding, both steering limits, every key
 * and every half interval against the live seat and articulated wheel. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fixture,world}=require('./player-actions-test.js');
const {drive,inspect}=require('./player-equipment-test.js');
const T=require('../lib/three.min.js'),V=T.Vector3;
const file=path.resolve(__dirname,'../assets/residents/coastal-player/driver.bin');
const buffer=fs.readFileSync(file);
const meta=JSON.parse(buffer.toString('utf8',4,4+buffer.readUInt32LE(0)));
const raw=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
const indices=new Uint32Array(raw,4+buffer.readUInt32LE(0),meta.ids);
const samples=[];
function fingertips(lab){
 const skin=lab.root.getObjectByName('Body'),result=new Float32Array(3*indices.length),v=new V();
 skin.updateWorldMatrix(true,false);
 for(let i=0;i<indices.length;i++)skin.boneTransform(indices[i],v).applyMatrix4(skin.matrixWorld).toArray(result,3*i);
 return result;
}
async function main(){
 const x=await fixture(),{lab,ctx,study,p}=x;
 const report={actor:lab.digest,tracks:{}};
 const visible=lab.root.getObjectByName('Body'),skeleton=visible.skeleton;
 const handPoint=()=>world(skeleton.bones[45]);
 const original=visible.geometry.attributes.position.array.slice();
 const metrics=inspect(x);
 try{
  const check=await ctx.PlayerDriver.load(lab,raw);
  assert(check);report.table=check.digest;
  const bad=raw.slice(0);new Uint8Array(bad)[bad.byteLength-1]^=1;
  const messages=[];ctx.console={warn:(...args)=>messages.push(args)};
  assert.equal(await ctx.PlayerDriver.load(lab,bad),null);
  assert.equal(await ctx.PlayerDriver.load({...lab,digest:'different'},raw),null);
  assert.equal(messages.length,2);
  assert.equal(await ctx.PlayerDriver.load(lab,new ArrayBuffer(0)),null);
  ctx.console=console;
  for(const [name,{half,limit}] of Object.entries(meta.tracks)){
   const seat=drive(x,name),track=report.tracks[name]={samples:0,midpoints:0,ranges:{}};
   try{
    for(let i=-2*half;i<=2*half;i++){
     const angle=limit*i/(2*half);
     seat.pose(angle);
     study.tick(1/60,p,{play:true});
     assert(study.info().recordedDriver&&study.info().active);
     assert(!p.car.seatedDriver.model.visible);
     seat.root.updateMatrixWorld(true);
     samples.push({name,angle,midpoint:i%2!==0,shape:fingertips(lab)});
     for(const row of metrics({name,t:track.samples/60,props:[seat.root],dt:1/60})){
      for(const [key,value] of Object.entries(row)){
       assert(Number.isFinite(value),key);
       const range=track.ranges[key]??=[value,value];
       range[0]=Math.min(value,range[0]);range[1]=Math.max(value,range[1]);
      }
     }
     for(const b of skeleton.bones)assert(b.matrix.elements.every(Number.isFinite));
     track.samples++;if(i%2)track.midpoints++;
    }
    assert.equal(track.midpoints,half*2);
    const r=track.ranges;
    assert(r.knuckle[1]-r.knuckle[0]<1,'knuckle drift');
    assert(r.hand[0]>-1.5&&r.hand[1]<3,'hand/rim distance '+r.hand);
    assert(r.gap[0]>-2&&r.gap[1]<2,'floor contact');
    assert(r.wrist[1]<60&&r.elbow[0]>20&&r.knee[0]>25);
    const a=handPoint(),head=skeleton.bones[6],pose=head.matrix.clone();
    let blink=false;
    for(let i=0;i<240;i++){study.tick(1/60,p,{play:true});blink||=lab.closure>.8;}
    assert(blink&&!pose.equals(head.matrix),'head and blink remain live at lock');
    assert(a.distanceTo(handPoint())<.00001,'hold drift');
   }finally{study.detach();seat.leave();}
   x.frame(1/60);
   assert(study.info().active&&!study.info().recordedDriver);
   const attr=visible.geometry.attributes.position.array;
   for(let i=0;i<attr.length;i+=3)if(original[i+1]<1.48)
    assert.deepEqual(attr.subarray(i,i+3),original.subarray(i,i+3),'hand geometry was not restored');
   study.detach();
  }
 }finally{x.dispose();}
 const fallback=await fixture({analytic:true});
 try{
  for(const [name,track] of Object.entries(report.tracks)){
   const live=drive(fallback,name);
   const error=track.surfaceErrorMM={key:0,midpoint:0};
   try{
    for(const row of samples){
     if(row.name!==name)continue;
     live.pose(row.angle);fallback.study.tick(0,fallback.p,{play:true});
     assert(fallback.study.info().active&&!fallback.study.info().recordedDriver);
     assert(!fallback.p.car.seatedDriver.model.visible);
     live.root.updateMatrixWorld(true);
     const actual=fingertips(fallback.lab);
     const kind=row.midpoint?'midpoint':'key';
     for(let j=0;j<actual.length;j+=3)
      error[kind]=Math.max(error[kind],1000*Math.hypot(actual[j]-row.shape[j],actual[j+1]-row.shape[j+1],actual[j+2]-row.shape[j+2]));
    }
    assert(error.key<.12,'recorded key drift '+error.key);assert(error.midpoint<.6,'driver midpoint drift '+error.midpoint);
   }finally{fallback.study.detach();live.leave();}
  }
 }finally{fallback.dispose();}
 console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(4):v,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
