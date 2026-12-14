/* Three.js CPU skinning of the verified GLB. No renderer or texture decoder.
 * Exercise the same bind and contact handoff used by the display actor. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {THREE:T,wardrobe}=require('./player-wardrobe-test.js');
const ctx=vm.createContext({THREE:T});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/residents/player-anatomy.js'),'utf8'),ctx);
const V=T.Vector3,M=T.Matrix4;
const skin=(m,i,p)=>m.boneTransform(i,p).applyMatrix4(m.matrixWorld);
function weights(mesh){
 const {skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
 const result=mesh.skeleton.bones.map(()=>({count:0,peak:0}));
 for(let i=0;i<j.count;i++){
  let sum=0;
  for(let k=4*i;k<4*i+4;k++){
   const value=w.array[k],row=result[j.array[k]];
   assert(row&&value>=0&&value<=1);
   sum+=value;
   if(value>.1)row.count++;
   row.peak=Math.max(row.peak,value);
  }
  assert(Math.abs(sum-1)<1e-6);
 }
 return result;
}
// For a closed scan, a point inside crosses the surface an odd number
// of times on each positive axis. Check all three rays independently.
function outside(mesh,inverses){
 const idx=mesh.geometry.index.array,p=mesh.geometry.attributes.position;
 const ray=new T.Ray(),a=new V(),b=new V(),c=new V(),hit=new V(),out=[];
 for(const [i,inverse] of inverses.entries()){
  ray.origin.setFromMatrixPosition(inverse.clone().invert());
  const parity=[];
  for(let axis=0;axis<3;axis++){
   ray.direction.setScalar(0).setComponent(axis,1);
   const d=(axis+1)%3,h=ray.origin.getComponent(d);
   let count=0;
   for(let k=0;k<idx.length;k+=3){
    const u=p.array[idx[k]*3+d],v=p.array[idx[k+1]*3+d],w=p.array[idx[k+2]*3+d];
    if(h<Math.min(u,v,w)||h>Math.max(u,v,w))continue;
    a.fromBufferAttribute(p,idx[k]);b.fromBufferAttribute(p,idx[k+1]);c.fromBufferAttribute(p,idx[k+2]);
    if(ray.intersectTriangle(a,b,c,false,hit))count++;
   }
   parity.push(count%2);
  }
  assert(parity.every(n=>n===parity[0]),'ambiguous bind pivot '+i);
  if(!parity[0])out.push(i);
 }
 return out;
}
function handEdges(mesh){
 const idx=mesh.geometry.index.array,p=mesh.geometry.attributes.position;
 const edges=[],points=new Map(),a=new V(),b=new V();
 for(let k=0;k<idx.length;k+=3)for(let d=0;d<3;d++){
  const i=idx[k+d],j=idx[k+(d+1)%3];
  if(i>=j||Math.abs(p.getX(i))<.4||p.getY(i)>.955)continue;
  const l=a.fromBufferAttribute(p,i).distanceTo(b.fromBufferAttribute(p,j));
  if(l<.0001)continue;
  if(!points.has(i))points.set(i,new V());
  if(!points.has(j))points.set(j,new V());
  edges.push([points.get(i),points.get(j),l]);
 }
 assert(edges.length>25000);
 return ()=>{
  for(const [i,v] of points)skin(mesh,i,v);
  let max=0;
  for(const [a,b,l] of edges)max=Math.max(max,a.distanceTo(b)/l);
  assert(Number.isFinite(max));
  return max;
 };
}
function jointAudit(lab,rig,body,report){
 const {bones}=body.skeleton,{position:p,skinIndex:j,skinWeight:w}=body.geometry.attributes;
 const v=new V(),reference=new V(),rot=new M(),base=new Float32Array(p.count*3);
 for(const [i,b] of bones.entries())b.matrix.copy(rig.neutral(i));
 lab.root.updateMatrixWorld(true);
 for(let k=0;k<p.count;k++){
  const b=skin(body,k,v);
  assert(b.distanceTo(reference.fromBufferAttribute(p,k).applyMatrix4(body.matrixWorld))<.000001,'bind drift '+k);
  b.toArray(base,k*3);
 }
 // Representatives in each independently separated fingertip shell.
 const tips=new Map();
 for(const hand of [38,57])for(let f=0;f<5;f++){
  const last=hand+3+3*f;
  let end=-1;
  for(let k=0;k<w.array.length;k++)if(j.array[k]===last&&w.array[k]>.99&&(end<0||p.getY(k>>2)<p.getY(end)))end=k>>2;
  assert(end>=0);tips.set(last,end);
 }
 const moved=new V(),direct=bones.map(()=>[]);
 for(let k=0;k<w.array.length;k++)if(w.array[k]>.1)direct[j.array[k]].push(k>>2);
 direct[0]=direct[1]; // The root carries the complete body via the pelvis.
 report.minResponseMM=Infinity;
 for(const [i,b] of bones.entries()){
  b.matrix.multiply(rot.makeRotationZ(i===9?.04:.15));
  lab.root.updateMatrixWorld(true);
  let max=0;
  for(const k of direct[i])max=Math.max(max,skin(body,k,v).distanceTo(moved.fromArray(base,k*3)));
  assert(Number.isFinite(max)&&max>.0001,b.name+' unresponsive');
  report.minResponseMM=Math.min(report.minResponseMM,max*1000);
  if(i>=39&&i<=53||i>=58&&i<=72){
   for(const [last,tip] of tips){
    const movement=skin(body,tip,v).distanceTo(moved.fromArray(base,tip*3));
    if(last>=i&&last-i<3)assert(movement>.001,b.name+' own tip');
    else assert(movement<1e-6,b.name+' moved another fingertip');
   }
  }
  b.matrix.copy(rig.neutral(i));
 }
}
function controls(lab,rig,body){
 const meshNames=['Body','Socks','Sole','Leather','Eyelets','Laces'];
 const v=new V(),a=new V();
 rig.restore();lab.pose('idle',0);rig.update(0,{}, {manual:true});
 const base=meshNames.map(name=>{
  const mesh=lab.root.getObjectByName(name),p=mesh.geometry.attributes.position;
  const coords=new Float32Array(p.count*3);
  for(let k=0;k<p.count;k++)skin(mesh,k,v).toArray(coords,k*3);
  return {mesh,p,coords};
 });
 const results={};
 for(const key of ['leftToe','rightToe','jaw','gazeX','gazeY']){
  const foot=key.endsWith('Toe'),sign=key==='leftToe'?1:-1;
  rig.update(0,{}, {manual:true,[key]:foot?.25:1});
  const row=results[key]={};
  for(const {mesh,p,coords} of base){
   let peak=0;
   for(let k=0;k<p.count;k++){
    const move=skin(mesh,k,v).distanceTo(a.fromArray(coords,k*3));
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    const local=foot?sign*x>0&&y<.16&&z>.035:
     key==='jaw'?y<1.63&&y>1.56&&z>.004:y>1.685&&y<1.707&&z>.05;
    if(!local)assert(move<1e-6,key+' moved '+mesh.name+' vertex '+k);
    peak=Math.max(peak,move);
   }
   if(foot||mesh===body){
    assert(peak>.0005&&peak<.03,key+' response on '+mesh.name+' '+peak);
    row[mesh.name]=peak*1000;
   }
  }
 }
 return results;
}
async function main(){
 const lab=await wardrobe.preview(),get=name=>lab.root.getObjectByName(name),body=get('Body'),sole=get('Sole');
 const {skinIndex:j,skinWeight:w,position:p,uv}=body.geometry.attributes;
 const inverses=body.skeleton.boneInverses,raw=weights(body),report={};
 const flags=Object.fromEntries(['shirt','jacket','pants','socks','shoes'].map(name=>[name,false]));
 lab.dress(flags);
 assert.equal(body.geometry.index.count,720000);
 assert.throws(()=>ctx.PlayerAnatomy.fit({...lab,digest:'bad'}),/verified/);
 const rig=ctx.PlayerAnatomy.fit(lab);
 try{
  const topology=body.geometry.index;
  report.outsideBefore=outside(body,inverses);
  assert.equal(report.outsideBefore.length,44);
  for(const i of [76,80,9,39,58])assert(raw[i].peak<.003);
  rig.update(0,{},{manual:true});
  assert.equal(body.geometry.index,topology);
  assert.equal(body.geometry.attributes.position,p);
  assert.equal(body.geometry.attributes.uv,uv);
  report.outsideAfter=outside(body,body.skeleton.boneInverses);
  assert.deepEqual(report.outsideAfter,[]);
  const counts=weights(body);
  for(const [i,row] of counts.entries())if(i)assert(row.count>=30&&row.peak>.4,'weight coverage '+i);
  lab.root.traverse(o=>{if(o.isSkinnedMesh&&o!==body)weights(o);});
  report.fit=rig.report();
  assert.equal(report.fit.joints,81);assert.equal(report.fit.bodyWeighted,80);assert.equal(report.fit.weighted,81);
  jointAudit(lab,rig,body,report);
  report.controlsMM=controls(lab,rig,body);
  rig.restore();lab.dress(Object.fromEntries(Object.keys(flags).map(k=>[k,true])));
  const stretch=handEdges(body),point=new V();
  const soleLow=()=>{
   let low=Infinity;
   for(let k=0;k<sole.geometry.attributes.position.count;k++)low=Math.min(low,skin(sole,k,point).y);
   return low;
  };
  report.handStretch={};
  for(const motion of Object.keys(lab.clips)){
   let before=0,after=0,left=0,right=0;
   const n=motion==='walk'||motion==='run'?48:8;
   for(let k=0;k<n;k++){
    rig.restore();lab.pose(motion,k*lab.clips[motion].duration/n);
    const floor=soleLow();
    before=Math.max(before,stretch());
    rig.update(1/60,{motion});
    after=Math.max(after,stretch());
    const ctrl=rig.report().controls;
    left=Math.max(left,ctrl.leftToe);right=Math.max(right,ctrl.rightToe);
    if(floor<.001)assert(Math.abs(soleLow()-floor)<1e-6,'loss of sole contact '+motion+' '+k);
    for(const b of body.skeleton.bones)assert(b.matrixWorld.elements.every(Number.isFinite));
   }
   report.handStretch[motion]={before,after,left,right};
   if(n===48)assert(before>after&&left>.05&&right>.05);
   assert(after<2.2,motion+' hand stretch '+after);
  }
  for(const motion of ['driver','ride','handle','press-bench','spin-bike','fall']){
   rig.restore();lab.pose('run',.16);
   const samples=[];
   for(let k=0;k<p.count;k++)if(Math.abs(p.getX(k))>.4&&p.getY(k)<.96)
    samples.push([k,skin(body,k,new V())]);
   rig.update(1/60,{motion});
   assert(rig.report().contact&&rig.report().refined===30);
   for(const [k,source] of samples)assert(skin(body,k,point).distanceTo(source)<1e-7,motion+' hand drift');
  }
 }finally{rig.dispose();lab.dispose();}
 assert.equal(body.geometry.attributes.skinIndex,j);assert.equal(body.geometry.attributes.skinWeight,w);
 assert.equal(body.skeleton.boneInverses,inverses);
 console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(4):v));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
