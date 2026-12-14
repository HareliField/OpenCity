/* Run the same bind and motion model used in the studio, without WebGL. */
const assert=require('node:assert/strict');
const {ctx,THREE:T}=require('./player-studio-test.js');
// Independent containment check. Cast rays through the actual triangles
// along X, perpendicular to the fitting pass. Include regions behind arms.
function leaks(body,view,centroids=false){
 const g=view.mesh.geometry,src=g.attributes.position.array,tri=g.index.array;
 const pts=centroids?new Float32Array(g.drawRange.count):src;
 if(centroids)for(let i=0;i<pts.length;i+=3)for(let d=0;d<3;d++)
  pts[i+d]=(src[3*tri[i]+d]+src[3*tri[i+1]+d]+src[3*tri[i+2]+d])/3;
 const next=new Int32Array(pts.length/3),heads=new Int32Array(512*512);
 const coords=new Float64Array(body.geometry.attributes.position.count*3);
 const hits=new Int16Array(next.length),v=new T.Vector3();
 heads.fill(-1);
 let total=0;
 for(let i=0;i<next.length;i++){
  const key=Math.floor(pts[i*3+1]*200+55)*512+Math.floor(pts[i*3+2]*200+250);
  next[i]=heads[key];heads[key]=i;total++;
 }
 for(let i=0;i<coords.length;i+=3)body.boneTransform(i/3,v).applyMatrix4(body.matrixWorld).toArray(coords,i);
 const ix=body.geometry.index.array;
 for(let k=0;k<ix.length;k+=3){
  const a=3*ix[k],b=3*ix[k+1],c=3*ix[k+2];
  const y=coords[a+1],z=coords[a+2],dy=coords[b+1]-y,dz=coords[b+2]-z,ey=coords[c+1]-y,ez=coords[c+2]-z;
  const det=dy*ez-dz*ey;
  if(!det)continue;
  const top=Math.floor((y+Math.max(0,dy,ey))*200+55),end=Math.floor((z+Math.max(0,dz,ez))*200+250);
  for(let h=Math.floor((y+Math.min(0,dy,ey))*200+55);h<=top;h++)
   for(let d=Math.floor((z+Math.min(0,dz,ez))*200+250);d<=end;d++)
    for(let i=heads[h*512+d];i>=0;i=next[i]){
     const j=i*3,u=pts[j+1]-y,w=pts[j+2]-z;
     const s=(u*ez-w*ey)/det,t=(w*dy-u*dz)/det;
     if(s>=0&&t>=0&&s+t<1&&coords[a]+(coords[b]-coords[a])*s+(coords[c]-coords[a])*t>pts[j])hits[i]+=det>0?1:-1;
    }
 }
 let out=0;
 for(let i=0;i<hits.length;i++)if(!hits[i]){
  // Check ambiguous crossings against an oblique ray with no spatial binning.
  // A second direction also distinguishes ambiguous edge contacts.
  const q=new T.Vector3().fromArray(pts,i*3);
  const ray=new T.Ray(q,new T.Vector3(.23,.38,.76).normalize());
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let n=0;
  for(let k=0;k<ix.length;k+=3){
    a.fromArray(coords,ix[k]*3);b.fromArray(coords,ix[k+1]*3);c.fromArray(coords,ix[k+2]*3);
    if(ray.intersectTriangle(a,b,c,true,v))n--;
    if(ray.intersectTriangle(c,b,a,true,v))n++;
  }
  if(!n)out++;
 }
 return {out,total};
}
async function check(){
 const lab=await ctx.PlayerWardrobe.preview(),rig=ctx.PlayerStudio.create(lab);
 const {root,state,joints,editor}=rig,body=root.getObjectByName('Body');
 const sample=(motion,time=0)=>{Object.assign(state,{motion,time});rig.sample();};
 const point=i=>new T.Vector3().setFromMatrixPosition(joints[i].bone.matrixWorld);
 sample('a');
 const view=rig.tissue,g=view.mesh.geometry;
 let samples=0,vertices=0,faces=0;
 function verify(){
  const stats=leaks(body,view),mid=leaks(body,view,true);
  assert.equal(stats.out,0,'exterior vertex at '+state.motion+' '+state.time);
  assert.equal(mid.out,0,'exterior face centre at '+state.motion+' '+state.time);
  assert(mid.total>g.index.count*.27,'lost too much anatomy');
  vertices+=stats.total;faces+=mid.total;samples++;
  assert.equal(view.mask.geometry,body.geometry);
  assert.equal(view.mask.skeleton,body.skeleton);
  assert.equal(view.mesh.material.stencilFunc,T.EqualStencilFunc);
  assert(view.mask.material.stencilWrite&&view.mask.renderOrder<view.mesh.renderOrder);
 }
 const surface=()=>g.attributes.position.array;
 try{
  assert.equal(joints.length,85);
  for(const [sc,ac,upper,roll] of [[35,81,36,83],[54,82,55,84]]){
   assert.equal(joints[sc].bone.parent,joints[4].bone);
   assert.equal(joints[upper].bone.parent,joints[ac].bone);
   assert.equal(joints[ac].bone.parent,joints[sc].bone);
   assert(joints[ac].count>500&&joints[roll].count>2000);
   assert(Math.abs(point(sc).distanceTo(point(ac))-.179)<.004);
  }
  const initial=point(38),neck=point(5);
  rig.turn(joints[5],joints[5].axes[0],12);
  assert(point(38).distanceTo(initial)<1e-6,'head motion displaced the arm');
  rig.reset();
  const elbow=point(37),blade=point(81);
  view.update(true);
  const before=surface().slice();
  editor.set(joints[36],'arm','lift',60);rig.sample();
  assert(point(5).distanceTo(neck)<1e-6);
  assert(point(37).y>elbow.y+.23 && point(81).y>blade.y+.01);
  assert(point(38).y>initial.y+.4 && Math.abs(point(38).y-point(57).y)<.004);
  view.update(true);
  const moved=new Set();
  for(let i=0;i<before.length;i++)if(Math.abs(before[i]-surface()[i])>.006)moved.add(g.attributes.region.getX(Math.floor(i/3)));
  for(const k of [0,2,3,4,5,8,9,10])assert(moved.has(k),'inactive '+ctx.AnatomyView.groups[k]);
  rig.reset();
  const m=editor.add(joints[36],joints[37],'Upper link');rig.sample();
  assert.equal(joints.length,87);assert(point(38).distanceTo(initial)<1e-6);
  assert.equal(joints[37].bone.parent,m.bone);
  rig.turn(m,m.axes[2],14);
  const after=point(38),data=JSON.parse(JSON.stringify(editor.save()));
  assert(after.distanceTo(initial)>.05);
  editor.remove(m);rig.sample();
  assert.equal(joints.length,85);assert(point(38).distanceTo(initial)<1e-6);
  editor.load(data);rig.sample();assert(point(38).distanceTo(after)<1e-6);
  assert.throws(()=>editor.load({links:[{id:1,end:-1}],edits:[]}));
  rig.sample();assert(point(38).distanceTo(after)<1e-6);
  editor.load({links:[],edits:[]});
  for(const name of ['walk','run']){
   for(let i=0;i<32;i++){
    sample(name,lab.clips[name].duration*i/32);view.update(true);
    assert(surface().every(Number.isFinite));
    verify();
    assert(Math.abs(point(81).distanceTo(point(35))-.179)<.004);
    if(name==='run'){
     const ahead=point(6).z-(point(36).z+point(55).z)/2;
     assert(ahead>0&&ahead<.077,'running neck balance '+ahead);
    }
   }
  }
  // Jump discontinuously without giving the solver any settling frames.
  for(const [motion,time,lift] of [['run',.43,0],['run',.083,0],['run',.641,0],['run',.283,0],['a',0,60],['a',0,135],['a',0,0],['t',0,0],['sneak_pose',1,0],['sad_pose',1,0],['run',.001,35],['a',0,0],['a',0,120],['walk',.417,0]]){
   editor.set(joints[37],'rotate','z',motion==='a'&&!lift?106:0);
   editor.set(joints[36],'arm','lift',lift);
   sample(motion,time);view.update(true);verify();
  }
  rig.reset();sample('a');
  const rest=body.geometry.attributes.position.array.slice();
  editor.set(joints[37],'rotate','z',90);
  rig.sample();
  const bent=body.geometry.attributes.position.array;
  let flex=0;
  for(let i=0;i<bent.length;i+=3)if(rest[i]>.17&&rest[i+1]>1.14&&rest[i+1]<1.43)
   flex=Math.max(flex,Math.hypot(bent[i]-rest[i],bent[i+1]-rest[i+1],bent[i+2]-rest[i+2]));
  assert(flex>.002&&flex<=.00601,'upper arm skin response');
  rig.reset();assert.deepEqual(body.geometry.attributes.position.array,rest);
  view.update(false);
  for(let i=0;i<g.drawRange.count;i++)assert.equal(g.attributes.region.getX(g.index.array[i]),0);
  // Alternating far-apart frames must restore matching buffers, with
  // an immediate miss if a manual edit changes the joint transforms.
  state.layer='muscles';
  function playback(time){
   state.motion='run';state.time=time;rig.sample(.025,false,true);
   view.update(true,0,state.playback);
   return surface().slice();
  }
  const cached=playback(.43),other=playback(.09);
  assert(!cached.every((v,i)=>v===other[i]));
  assert.deepEqual(playback(.43),cached);
  verify();
  editor.set(joints[36],'arm','lift',45);
  assert(!playback(.43).every((v,i)=>v===cached[i]));
  verify();
  console.log({samples,vertices,faces,flex});
  console.log('Studio anatomy passed. Both shoulder chains, isolated neck, arm lift, muscle attachments, added joints, fit reload and 64 moving poses.');
 }finally{rig.dispose();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
