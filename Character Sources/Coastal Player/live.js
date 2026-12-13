/* Stream actual Three.js skinned vertex coordinates to live.py. One frame
 * at a time. No browser, renderer, server or in-memory movie is needed. */
const fs=require('node:fs');
const {once}=require('node:events');
const {THREE,wardrobe}=require('../../commonstreet/tests/player-wardrobe-test.js');
const motions=require('./clips.json');
const point=new THREE.Vector3();
async function write(data) {
  if(!process.stdout.write(data))await once(process.stdout,'drain');
}
function state(lab,jacket) {
  lab.dress({shirt:true,jacket});
  const meshes=[];
  lab.root.traverseVisible(m=>{
    if(!m.isSkinnedMesh)return;
    const index=m.geometry.index.array, seen=new Uint8Array(m.geometry.attributes.position.count);
    for(const id of index)seen[id]=1;
    const ids=[];
    for(let j=0;j<seen.length;j++)if(seen[j])ids.push(j);
    const map=new Uint32Array(seen.length);
    ids.forEach((id,j)=>map[id]=j);
    const triangles=new Int32Array(index.length);
    for(let i=0;i<index.length;i++)triangles[i]=map[index[i]];
    meshes.push({m,ids,triangles});
  });
  return meshes;
}
async function main() {
  const jacket=!process.argv.includes('--shirt');
  const focus=process.argv.includes('--focus');
  const seams=process.argv.includes('--seams');
  const lab=await wardrobe.preview();
  const meshes=state(lab,jacket);
  const records=[];
  for(const name of ['walk','run','idle','agree','headshake','sneak_pose','sad_pose']) {
    if(focus && name!=='walk' && name!=='run')continue;
    const duration=lab.clips[name].duration;
    const times=new Set();
    if(!seams)for(let i=0;i<duration*60;i++)times.add(i/60);
    if(!name.endsWith('_pose')){
      const last=(motions[name].frames.length-1)/24;
      for(let j=0;j<=12;j++)times.add(last+(duration-last)*j/12);
      for(let j=0;j<=3;j++)times.add(duration+j/60);
      for(let j=0;j<3;j++)times.add(last-j/60);
    }
    if(name.endsWith('_pose')){times.add(duration);times.add(4.5);}
    times.add(0);
    for(const t of [...times].sort((a,b)=>a-b))records.push({name,t,duration});
  }
  if(!focus&&!seams)for(const name of Object.keys(motions)) {
    if(!name.includes('-to-'))continue;
    for(let i=0;i<=30;i++)records.push({name,t:i/60,duration:.5});
  }
  const mover=new THREE.Group();
  if(process.argv.includes('--drive')){
    mover.add(lab.root);
    records.length=0;
    records.push(...require('./ground.js').path(lab,process.argv.includes('--city')?'city':'step'));
  }
  if (process.argv.includes('--loops')){
    records.length=0;
    for (const [name,count] of [['walk',118],['run',128],['headshake',160],['idle',156]]) {
      for(let i=0;i<count;i++)records.push({name,t:i/60,duration:lab.clips[name].duration});
    }
  }
  if(process.argv.includes('--detail')){
    records.length=0;
    for(const [name,t] of [['walk',.963],['run',.445],['run',.683],['idle',.584],['headshake',1.03]])records.push({name,t});
  }
  const layout=meshes.map(({m,ids,triangles})=>[m.name,ids.length,triangles.length]);
  await write(JSON.stringify({layout,records,sha256:lab.digest})+'\n');
  for(const {triangles} of meshes)await write(Buffer.from(triangles.buffer));
  for(const {name,t,speed,x,z,yaw} of records) {
    if(name==='drive') {
      mover.position.set(x,0,z);
      mover.rotation.y=yaw;
      lab.advance(1/60,speed);
      mover.updateMatrixWorld(true);
    }
    else if(name.includes('-to-')){
      const [a,b]=name.split('-to-');
      lab.transition(a,(motions[a].frames.length-1)/24,b,t/.5);
    }else lab.pose(name,t);
    lab.root.updateMatrixWorld(true);
    for(const {m,ids} of meshes){
      const positions=new Float32Array(ids.length*3);
      for(let j=0;j<ids.length;j++){
        m.boneTransform(ids[j],point);
        point.applyMatrix4(m.matrixWorld).toArray(positions,3*j);
      }
      await write(Buffer.from(positions.buffer));
    }
  }
  lab.dispose();
}
main().catch(e=>{console.error(e);process.exitCode=1;});
