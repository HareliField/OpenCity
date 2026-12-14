/* Run the same bind and motion model used in the studio, without WebGL. */
const assert=require('node:assert/strict');
const {ctx,THREE:T}=require('./player-studio-test.js');
async function check(){
 const lab=await ctx.PlayerWardrobe.preview(),rig=ctx.PlayerStudio.create(lab);
 const {root,state,joints,editor}=rig,body=root.getObjectByName('Body');
 const sample=(motion,time=0)=>{Object.assign(state,{motion,time});rig.sample();};
 const point=i=>new T.Vector3().setFromMatrixPosition(joints[i].bone.matrixWorld);
 sample('a');
 const view=ctx.AnatomyView.create(body),g=view.mesh.geometry;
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
    assert(Math.abs(point(81).distanceTo(point(35))-.179)<.004);
    if(name==='run'){
     const ahead=point(6).z-(point(36).z+point(55).z)/2;
     assert(ahead>0&&ahead<.077,'running neck balance '+ahead);
    }
   }
  }
  console.log('Studio anatomy passed. Both shoulder chains, isolated neck, arm lift, muscle attachments, added joints, fit reload and 64 moving poses.');
 }finally{view.dispose();rig.dispose();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
