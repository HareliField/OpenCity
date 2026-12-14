/* Measure triangle contours in the studio's orthographic front view.
 * Uses the shipped skinning matrices and CPU boneTransform. No renderer. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {THREE:T,wardrobe}=require('./player-wardrobe-test.js');
const ctx=vm.createContext({THREE:T});
for(const file of ['player-anatomy','player-shoulders'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/residents/'+file+'.js'),'utf8'),ctx);
const V=T.Vector3,mm=x=>+x.toFixed(3);
const skin=(mesh,i,p)=>mesh.boneTransform(i,p).applyMatrix4(mesh.matrixWorld);
function patch(body,corrected){
 const {index,attributes:{position:p}}=body.geometry;
 const points=new Map(),weld=new Map(),seams=[],edges=[],faces=[];
 const rest=i=>new V().fromBufferAttribute(p,i);
 function vertex(i){
  if(points.has(i))return points.get(i);
  const base=rest(i),key=base.toArray().join(','),row={i,base,world:new V(),changed:base.y!==corrected.getY(i)};
  if(weld.has(key))seams.push([row,weld.get(key)]);
  weld.set(key,row);points.set(i,row);
  return row;
 }
 const a=new V(),b=new V(),cross=(x,y,z)=>a.subVectors(y,x).cross(b.subVectors(z,x)).length();
 for(let k=0;k<index.count;k+=3){
  const i=index.array[k];
  if(p.getY(i)<1.31||p.getY(i)>1.59||Math.abs(p.getX(i))>.29)continue;
  const tri=[vertex(i),vertex(index.array[k+1]),vertex(index.array[k+2])];
  const area=cross(tri[0].base,tri[1].base,tri[2].base);
  if(area>1e-9&&tri.some(q=>q.changed))faces.push([...tri,area,new V()]);
  for(let j=0;j<3;j++){
   const u=tri[j],v=tri[(j+1)%3],d=u.base.distanceTo(v.base);
   if(d>.0001)edges.push([u,v,d]);
  }
 }
 assert(faces.length>15000&&seams.length>500);
 const neck=new V(),pitch=.055,s=Math.sin(pitch),c=Math.cos(pitch);
 return (baseline=false)=>{
  neck.setFromMatrixPosition(body.skeleton.bones[5].matrixWorld);
  for(const row of points.values()){
   const v=skin(body,row.i,row.world).sub(neck).multiplyScalar(1000);
   row.x=(Math.abs(v.x)-80)/5;
   row.h=v.y*c-v.z*s;
  }
  for(const [u,v] of seams)assert(u.world.distanceTo(v.world)<.001,'split UV seam');
  // At each abscissa, the upper boundary of a projected triangle is
  // attained on one of its edges. Sample both sides every 5 mm.
  const lines=[new Float64Array(21).fill(-Infinity),new Float64Array(21).fill(-Infinity)];
  let low=Infinity,high=0,areaMin=Infinity;
  for(const [u,v,d] of edges){
   const ratio=u.world.distanceTo(v.world)/(d*1000);
   if(u.changed||v.changed){
    low=Math.min(low,ratio);high=Math.max(high,ratio);
   }
   if(u.x===v.x)continue;
   const line=lines[u.world.x<0?0:1],stop=Math.min(20,Math.max(u.x,v.x));
   for(let k=Math.max(0,Math.ceil(Math.min(u.x,v.x)));k<=stop;k++){
    const h=u.h+(v.h-u.h)*(k-u.x)/(v.x-u.x);
    line[k]=Math.max(line[k],h);
   }
  }
  for(const [u,v,w,d,normal] of faces){
   areaMin=Math.min(areaMin,cross(u.world,v.world,w.world)/(1e6*d));
   if(baseline)normal.copy(a);
   else assert(a.dot(normal)>0,'reversed shoulder triangle '+u.i);
  }
  // Length and area ratios are relative to the original bind scan.
  // This is a sampled guard on the adjusted patch, not a collision test.
  assert(low>.2&&high<2.25&&areaMin>.18,'excess shoulder strain');
  let bend=0,peak=0;
  for(const line of lines)for(let j=2;j<line.length-2;j++){
   const delta=Math.abs(line[j-2]+line[j+2]-2*line[j]);
   bend+=delta*delta;peak=Math.max(peak,delta);
  }
  return {low,high,areaMin,lines,bend:Math.sqrt(bend/34),peak};
 };
}

async function inspect(){
 const lab=await wardrobe.preview({native:true});
 const body=lab.root.getObjectByName('Body'),g=body.geometry,{bones}=body.skeleton;
 const anatomy=ctx.PlayerAnatomy.fit(lab),fit=ctx.PlayerShoulders.fit(lab);
 assert.throws(()=>ctx.PlayerShoulders.fit({...lab,digest:'bad'}),/verified/);
 lab.dress({shirt:false,jacket:false,pants:false,socks:false,shoes:false});
 const topology=g.index,uv=g.attributes.uv,report={};
 let measure;
 assert.equal(topology.count,720000);
 const reset=()=>{fit.restore();anatomy.restore();};
 function sample(motion,time,manual=false){
  reset();lab.pose(motion,time);anatomy.update(0,{motion},{manual});
 }
 function compare(motion,time){
  const src={...g.attributes},raw=measure(true),matrices=bones.map(b=>b.matrixWorld.clone());
  fit.update(0,{motion,time});
  assert(fit.report().active);
  assert.equal(g.index,topology);assert.equal(g.attributes.uv,uv);
  for(const [i,b] of bones.entries())assert(b.matrixWorld.equals(matrices[i]));
  const adjusted=measure();
  fit.restore();
  for(const key of Object.keys(src))assert.equal(g.attributes[key],src[key]);
  return [raw,adjusted];
 }
 try{
  sample('run',.43);
  const before={...g.attributes};
  fit.update(0,{motion:'run'});
  report.fit=fit.report();
  const {position:p,normal:n,skinIndex:j,skinWeight:w}=g.attributes;
  const v=new V();
  for(let i=0;i<p.count;i++){
   let total=0,head=false;
   for(let k=4*i;k<4*i+4;k++){
    assert(w.array[k]>=0&&w.array[k]<=1&&j.array[k]<81);
    total+=w.array[k];
    const bone=before.skinIndex.array[k];
    if(bone>=6&&bone<=34&&before.skinWeight.array[k]>0)head=true;
   }
   assert(Math.abs(total-1)<1e-6);
   if(head||p.getY(i)<1.339||Math.abs(p.getX(i))>.258){
    for(const key of ['position','normal','skinWeight','skinIndex']){
     const a=before[key],b=g.attributes[key];
     for(let k=i*a.itemSize;k<(i+1)*a.itemSize;k++)assert.equal(b.array[k],a.array[k],key+' '+i);
    }
   }else assert(Math.abs(v.fromBufferAttribute(n,i).length()-1)<.001);
  }
  fit.restore();
  measure=patch(body,p);
  const [raw,adjusted]=compare('run',.43);
  report.run43=[raw,adjusted].map(r=>({leftMM:mm(r.lines[0][6]),rightMM:mm(r.lines[1][6]),peakMM:mm(r.peak)}));
  assert(adjusted.lines[1][6]<raw.lines[1][6]-15);
  assert(adjusted.peak<.7*raw.peak);
  for(const motion of ['run','walk','idle']){
   const stats=[0,1].map(()=>({bend:0,peak:0,min:Infinity,max:0,area:Infinity}));
   const frames=motion==='idle'?4:32;
   for(let i=0;i<frames;i++){
    const t=i*lab.clips[motion].duration/frames;
    sample(motion,t);
    compare(motion,t).forEach((r,j)=>{
     const a=stats[j];
     a.bend+=r.bend/frames;a.peak+=r.peak/frames;
     a.min=Math.min(a.min,r.low);a.max=Math.max(a.max,r.high);a.area=Math.min(a.area,r.areaMin);
    });
   }
   report[motion]=stats.map(a=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,mm(v)])));
   assert(stats[1].bend<.9*stats[0].bend&&stats[1].peak<.9*stats[0].peak,motion+' contour');
   assert(stats[1].area>.9*stats[0].area&&stats[1].max<1.05*stats[0].max,motion+' strain');
  }
  // Pose edits act on the fitted skeleton after the manual bind is set.
  sample('idle',0,true);
  body.skeleton.pose();
  lab.root.updateMatrixWorld(true);
  compare('a',0);
  for(const [i,m] of [[5,new T.Matrix4().makeRotationX(.29)],[35,new T.Matrix4().makeRotationY(-.21)],
   [36,new T.Matrix4().makeRotationY(-.56)],[55,new T.Matrix4().makeRotationZ(-.33)]])bones[i].matrix.multiply(m);
  lab.root.updateMatrixWorld(true);
  const edited=compare('manual',0);
  report.manual=edited.map(r=>({min:mm(r.low),max:mm(r.high),area:mm(r.areaMin)}));
  // Animation can change the source position buffer after the first fit.
  for(const motion of ['ride','run']){
   reset();lab.pose('run',.43);lab.blink(motion==='ride'?1:0);
   anatomy.update(0,{motion});
   const src={...g.attributes};
   fit.update(0,{motion});
   for(let i=0;i<p.count;i++)if(src.position.getY(i)>1.58||src.position.getY(i)<1){
    assert.equal(g.attributes.position.getY(i),src.position.getY(i));
    for(let k=4*i;k<4*i+4;k++)assert.equal(g.attributes.skinWeight.array[k],src.skinWeight.array[k]);
   }
  }
  for(const jacket of [false,true]){
   reset();lab.dress({shirt:true,jacket});sample('walk',.4);
   const src={...g.attributes},indices=g.index;
   fit.update(0,{motion:'walk'});
   assert(!fit.report().active);
   assert.equal(g.index,indices);
   for(const key of Object.keys(src))assert.equal(g.attributes[key],src[key]);
  }
  console.log('Player shoulder profiles and strain',JSON.stringify(report));
 }finally{
  fit.dispose();anatomy.dispose();lab.dispose();
 }
}
inspect().catch(e=>{console.error(e);process.exitCode=1;});
