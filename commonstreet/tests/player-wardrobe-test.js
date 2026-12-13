/* Feed the real glTF loader and mocap retargeter from disk. No renderer is required. */
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path'), {pathToFileURL,fileURLToPath}=require('node:url');
const base=path.resolve(__dirname,'..'), baseURI=pathToFileURL(base+path.sep).href;
const THREE=require(path.join(base,'lib/three.min.js'));
THREE.FileLoader.prototype.load=function(name,done,progress,fail){
  queueMicrotask(()=>{
    try{
      const url=new URL(name,baseURI);
      const b=url.protocol==='data:' ? Buffer.from(url.href.split(',')[1],'base64') : fs.readFileSync(fileURLToPath(url));
      done(this.responseType==='arraybuffer' ? b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) : b.toString());
    }catch(error){fail(error);}
  });
};
THREE.TextureLoader.prototype.load=function(name,done){
  const texture=new THREE.Texture();
  queueMicrotask(()=>done(texture));
  return texture;
};
const ctx=vm.createContext({THREE,crypto:require("node:crypto").webcrypto, URL, Blob, TextDecoder, document:{baseURI}, navigator:{userAgent:'node'},console,window:{}});
ctx.self=ctx;
vm.runInContext('const V3=THREE.Vector3, CV=THREE.Vector3;',ctx);
for(const file of ['lib/GLTFLoader.js','lib/SkeletonUtils.js','js/residents/chars.js','js/residents/player-wardrobe.js'])
  vm.runInContext(fs.readFileSync(path.join(base,file),'utf8'),ctx);
async function inspect(url,save) {
  const lab=await ctx.PlayerWardrobe.preview({url,native:!save});
  const meshes=[];
  lab.root.traverse(o=>{ if(o.isSkinnedMesh) meshes.push(o); });
  assert.deepEqual(Object.keys(lab.clips).sort(),['agree','headshake','idle','run','sad_pose','sneak_pose','walk']);
  assert.deepEqual(meshes.map(m=>m.name).sort(),['Body','Collar','Crew','Eyelets','Field','Laces','Leather','Socks','Sole','Twill']);
  const attempts=[];
  const fallback=await ctx.PlayerWardrobe.load('Male_Adult_01',async name=>{attempts.push(name);return name;});
  assert.deepEqual(attempts,['models/Male_Adult_01.json']);
  assert.equal(fallback,attempts[0]);
  const skeleton=meshes[0].skeleton;
  assert.equal(skeleton.bones.length,81);
  const samples={};
  const sole=meshes.find(o=>o.name==='Sole');
  const jacket=meshes.find(o=>o.name==='Field');
  const skin=meshes.find(o=>o.name==='Body');
  let cache,meta;
  if(!save) {
    const path0=path.join(base,'assets/residents/coastal-player');
    const bytes=fs.readFileSync(path.join(path0,'fabric.bin'));
    const size=bytes.readUInt32LE(0);
    meta=JSON.parse(bytes.toString('utf8',4,4+size));
    cache=new Int16Array(bytes.buffer,bytes.byteOffset+4+size);
    const digest=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(path0,'player.glb'))).digest('hex');
    assert.equal(meta.sha256,digest);
  }
  const loaded=skin.geometry.index.count;
  lab.dress({shirt:false,jacket:false,pants:false,socks:false,shoes:false});
  assert(skin.geometry.index.count>loaded);
  assert.equal(skin.geometry.index.count,240000*3);
  assert(meshes.every(m=>m===skin||!m.visible));
  lab.dress({shirt:true,jacket:true,pants:true,socks:true,shoes:true});
  assert.equal(skin.geometry.index.count,loaded);
  assert(meshes.every(m=>m.visible));
  function groundContact(){
    const point=new THREE.Vector3();
    let min=Infinity;
    for (let id=0;id<sole.geometry.attributes.position.count;id++){
      sole.boneTransform(id,point);
      min=Math.min(min,point.applyMatrix4(sole.matrixWorld).y);
    }
    return min;
  }
  for (const m of meshes) {
    const {skinWeight:w,skinIndex:j}=m.geometry.attributes;
    for(let i=0;i<w.count;i++){
      const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
      assert(Math.abs(sum-1)<1e-5);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<skeleton.bones.length);
    }
  }
  let count=0;
  const bench=[];
  if (!save) {
    for (const rate of [24,30,60,120]) {
      const values=[],times=[];
      for(let t=0;t<rate;t++) {
        const start=performance.now();
        lab.pose('walk',t/rate);
        times.push(performance.now()-start);
        lab.root.updateMatrixWorld(true);
        values.push(groundContact()*1000);
      }
      times.sort((a,b)=>a-b);
      bench.push({rate,minMm:Math.min(...values),maxMm:Math.max(...values),medianMs:times[Math.floor(rate/2)],maxMs:times.at(-1)});
    }
    for (const result of bench) {
      assert(result.minMm > -3);
      assert(result.maxMm < .01);
    }
    console.table(bench);
    assert(lab.travel.walk.speed>1.2 && lab.travel.walk.speed<2.1);
    assert(lab.travel.run.speed>2.9 && lab.travel.run.speed<4.8);
    // A runner must have both a supported phase and a real aerial phase.
    const heights=[];
    for(let i=0;i<84;i++) {
      lab.pose('run',i/120);
      lab.root.updateMatrixWorld(true);
      heights.push(groundContact());
    }
    assert(heights.some(y=>y>.045));
    assert(heights.some(y=>Math.abs(y)<.0001));
    assert(Math.min(...heights)>-.003);
    for(let i=0;i<12;i++) {
      lab.transition('walk',.93,'run',i/12);
      lab.root.updateMatrixWorld(true);
      assert(Math.abs(groundContact())<.003);
    }
    lab.pose('idle',.665);
    assert(lab.closure>.9);
    lab.pose('idle',.85);
    assert.equal(lab.closure,0);
    lab.pose('idle',.4);
    lab.root.updateMatrixWorld(true);
    const hand=lab.root.getObjectByName('Bip01_L_Hand');
    const rest=hand.matrixWorld.clone();
    lab.pose('idle',.4);
    lab.root.updateMatrixWorld(true);
    assert(rest.elements.every((v,i)=>Math.abs(v-hand.matrixWorld.elements[i])<1e-6));
    const layers=['shirt','jacket','pants','shoes','socks'];
    for(let bits=0;bits<32;bits++){
      const flags=Object.fromEntries(layers.map((name,i)=>[name,Boolean(bits&(1<<i))]));
      lab.dress(flags);
      lab.pose('walk',.41);
      for(const part of meshes){
        if(part.userData.layer) assert.equal(part.visible,flags[part.userData.layer]||(part.userData.layer==='shirt'&&flags.jacket));
        assert(part.geometry.index.count>0);
      }
    }
    lab.dress({shirt:true,jacket:true,pants:true,socks:true,shoes:true});
    // Simulation resumes after a long gap, then switches to a different clip.
    const fabric=jacket.geometry.attributes.position.array;
    lab.pose('idle',0);
    const start=fabric.slice(0,1470);
    lab.pose('idle',.28);
    lab.pose('idle',.32);
    assert(fabric.every(Number.isFinite));
    assert(start.some((v,i)=>Math.abs(v-fabric[i])>1e-5));
  }
  const frameRate=Number(process.env.COASTAL_FPS || 24);
  const order=['idle','walk','run','agree','headshake','sneak_pose','sad_pose'];
  function record(entry){
    lab.root.updateMatrixWorld(true);
    skeleton.update();
    if(!save){
      // Exercise the actual post-solve surface, including the root bind.
      const point=new THREE.Vector3();
      for(const part of ['Field','Lining','Collar']){
        const [base,countVertices]=meta.parts[part];
        const mesh=meshes.find(m=>m.name===(part==='Lining'?'Crew':part));
        for(const id of [0,Math.floor(countVertices/2),countVertices-1,...(part==='Field'?[1393,1433]:[])]) {
          mesh.boneTransform(id,point);point.applyMatrix4(mesh.matrixWorld);
          const j=base+3*(count*countVertices+id);
          assert(point.distanceTo(new THREE.Vector3(cache[j],cache[j+1],cache[j+2]).divideScalar(meta.units))<.00001,part+' sample '+count);
        }
      }
    }
    count++;
    const data=Array.from(skeleton.boneMatrices);
    assert(data.every(Number.isFinite));
    if(!save)return;
    entry.hem.push(Array.from(jacket.geometry.attributes.position.array.slice(0,49*10*3),n=>Math.round(n*1e6)*1e-6));
    entry.frames.push(data.map(n=>Math.round(n*1e7)*1e-7));
    entry.eyes.push(lab.closure);
  }
  function create(duration,speed=0) {return {duration,frames:[],hem:[],eyes:[],speed,fps:frameRate};}
  for (const [i,key] of order.entries()) {
    const clip=lab.clips[key];
    const end=Math.ceil(clip.duration*frameRate);
    const take=samples[key]=create(clip.duration,lab.travel[key]?.speed);
    for(let j=0;j<end;j++) {
      lab.pose(key,j/frameRate);
      record(take);
    }
    if (key.endsWith('_pose')) {
      const hold=Array.from(skeleton.boneMatrices);
      lab.pose(key,4.5);
      lab.root.updateMatrixWorld(true);skeleton.update();
      assert(hold.every((v,i)=>Math.abs(v-skeleton.boneMatrices[i])<.0001),'A held pose may not alternate');
    }
    if(i+1<order.length){
      const bridge=samples[key+'-to-'+order[i+1]]=create(.5);
      for(let j=1;j<=frameRate/2;j++) {
        lab.transition(key,(end-1)/frameRate,order[i+1],j/(1+frameRate/2));
        record(bridge);
      }
    }
  }
  if (!save) {
    const capture=require('../../Character Sources/Coastal Player/clips.json');
    const anchor=new THREE.Vector3();
    const report={};
    for(const native of [true,false]) {
      const name=native?'runtime':'capture';
      report[name]={};
      const instance=native?lab:await ctx.PlayerWardrobe.preview({native:false});
      const sk=instance.root.getObjectByName('Body').skeleton;
      for(const key of order.slice().reverse()){
        let worst=0;
        for(const [i,expected] of capture[key].frames.entries()){
          instance.pose(key,i/24);
          instance.root.updateMatrixWorld(true);sk.update();
          for(let j=0;j<expected.length;j++)worst=Math.max(worst,Math.abs(expected[j]-sk.boneMatrices[j]));
        }
        report[name][key]=worst;
        assert(worst<1e-6,name+' direct-start mismatch in '+key);
      }
      if(!native)instance.dispose();
    }
    console.log('Independent clip maximum matrix errors',report);
    for(const key of order){
      lab.pose(key,0);lab.root.updateMatrixWorld(true);skeleton.update();
      const state=Float32Array.from(skeleton.boneMatrices);
      const index=order.indexOf(key);
      if(index) {
        const prev=order[index-1];
        lab.transition(prev,(capture[prev].frames.length-1)/24,key,12/13);
      } else lab.pose('run',.21);
      lab.pose(key,0);lab.root.updateMatrixWorld(true);skeleton.update();
      assert(state.every((v,i)=>Math.abs(v-skeleton.boneMatrices[i])<1e-6));
    }
    const flags=lab.dress({shirt:false,jacket:true});
    assert.equal(flags.shirt,true);
    const diagnostic=await ctx.PlayerWardrobe.preview({allowUnsupported:true});
    assert.equal(diagnostic.dress({shirt:false,jacket:true}).shirt,false);
    diagnostic.dispose();
    // Matrix playback must also work away from the stage origin.
    lab.pose('run',.67);
    jacket.boneTransform(1433,anchor);anchor.applyMatrix4(jacket.matrixWorld);
    lab.root.rotation.y=.736;lab.root.position.set(71.023,3.817,-91.31);
    lab.pose('run',.67);
    const moved=new THREE.Vector3();
    jacket.boneTransform(1433,moved);moved.applyMatrix4(jacket.matrixWorld);
    assert(anchor.applyMatrix4(lab.root.matrixWorld).distanceTo(moved)<1e-5);
    lab.root.rotation.y=0;lab.root.position.set(0,0,0);
    const visited=new Set();
    for(const speed of [0,1.64,3.5,1.2,0,-.9,0]) {
      for(let i=0;i<75;i++){
        const state=lab.advance(1/60,speed);
        visited.add(state.motion);
        assert(Number.isFinite(state.time)&&Number.isFinite(state.rate));
      }
    }
    for(const name of ['idle','walk','run','idle-to-walk','walk-to-run'])assert(visited.has(name));
    // Brake, spin in place, then teleport. Neither old pivot should cross
    // the character midline or persist when a new owner restarts the drive.
    for(const direction of [1,-1]){
      for(let i=0;i<134;i++){
        lab.root.rotation.y+=direction*2.85/60;
        lab.advance(1/60,0);
        for(const [bone,sign] of [[75,1],[79,-1]]){
          skeleton.bones[bone].getWorldPosition(moved);
          lab.root.worldToLocal(moved);
          assert(sign*moved.x>.05,'stationary pivot crossed the centreline');
        }
      }
      lab.root.position.set(direction*100,0,0);
      lab.resetDrive();
      const initial=lab.advance(0,0);
      assert.equal(initial.motion,'idle');assert.equal(initial.time,0);
    }
  }
  console.log('World speeds',lab.travel.walk.speed,lab.travel.run.speed);
  if(save)fs.writeFileSync(save,JSON.stringify(samples));
  if(frameRate===24)assert.equal(count,376);
  console.log('Player rig',skeleton.bones.length,meshes.map(m=>m.name),Object.keys(samples));
  console.log("Samples",count);lab.dispose();
}
if(require.main===module)inspect(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1;});

// Share the shipped local-loader VM with the numerical playback audit.
module.exports = { THREE, wardrobe:ctx.PlayerWardrobe };
