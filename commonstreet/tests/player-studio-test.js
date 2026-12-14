/* Exercise the studio against the served scripts, glTF and calibrated fabric.
 * Texture decoding, WebGL and browser input need a separate visual check. */
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path'), {pathToFileURL,fileURLToPath}=require('node:url');
const base=path.resolve(__dirname,'..'), baseURI=pathToFileURL(base+path.sep).href;
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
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
const ctx=vm.createContext({THREE,crypto:require('node:crypto').webcrypto,URL,Blob,TextDecoder,
  document:{baseURI},navigator:{userAgent:'node'},console,window:{}});
ctx.window=ctx; ctx.self=ctx;
for(const [,file,inline] of read('player-studio.html').matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
  if(file!=='lib/three.min.js') vm.runInContext(file ? read(file) : inline,ctx,{filename:file||'player-studio.html'});
}

// A point on the shoulder ridge, fingertips on both hands and both toe
// pads. The original-shoulder comparison keeps the other refinements.
function landmarks(body){
  return [102424,130323,1525,106395,11110].map(i=>
    body.boneTransform(i,new THREE.Vector3()).applyMatrix4(body.matrixWorld));
}
async function originalFrame(){
  const lab=await ctx.PlayerWardrobe.preview();
  const rig=ctx.PlayerStudio.create(lab,{originalShoulder:true});
  rig.state.motion='run'; rig.state.time=.43; rig.sample();
  const points=landmarks(rig.root.getObjectByName('Body'));
  rig.dispose();
  return points;
}
async function inspect(){
  const originalPoints=await originalFrame();
  const lab=await ctx.PlayerWardrobe.preview();
  const rig=ctx.PlayerStudio.create(lab);
  const {root,joints,state}=rig;
  rig.editor.mirror=false; // Exercise the independent editing path.
  const get=name=>root.getObjectByName(name);
  const body=get('Body'), jacket=get('Field');
  assert.equal(joints.length,85);
  assert.equal(new Set(joints.map(j=>j.bone.name)).size,85);
  assert.equal(joints.filter(j=>j.count>0).length,84);
  assert.equal(body.geometry.index.count,720000);
  const meshes=[];
  root.traverseVisible(o=>{if(o.isMesh)meshes.push(o.name);});
  assert.deepEqual(meshes,['Body']);

  // Verify actual deformed body points, including face, finger tips and
  // toe bases. Joint zero moves descendants and has no direct body weights.
  const {skinIndex:j,skinWeight:w}=body.geometry.attributes;
  const ids=joints.map(()=>new Set());
  for(let k=0;k<w.array.length;k++) if(w.array[k]>0) ids[j.array[k]].add(k>>2);
  const vertex=i=>{
    const p=new THREE.Vector3();
    body.boneTransform(i,p);
    return p.applyMatrix4(body.matrixWorld);
  };
  const point=bone=>bone.getWorldPosition(new THREE.Vector3());
  const neutral=joints.map(j=>j.bone.matrixWorld.clone());
  for(const [i,joint] of joints.entries()){
    assert.equal(joint.count,ids[i].size);
    assert(joint.axes.length && joint.peak<=1);
    const sample=[...(i===0?ids[6]:ids[i])];
    const initial=sample.map(vertex);
    const control=joint.axes[0];
    rig.turn(joint,control,control.max/2);
    assert(sample.some((id,k)=>vertex(id).distanceTo(initial[k])>1e-5),joint.bone.name);
    rig.reset(joint);
    assert(joint.bone.matrixWorld.equals(neutral[i]));
  }
  assert(joints.every((j,i)=>j.bone.matrixWorld.equals(neutral[i])));

  rig.dress({jacket:true,pants:true,shoes:true,socks:true});
  assert(state.flags.shirt && get('Crew').visible && jacket.visible);
  assert(body.geometry.index.count<720000);
  const left=joints.find(j=>j.bone.name==='Bip01_L_Forearm');
  const right=joints.find(j=>j.bone.name==='Bip01_R_Forearm');
  const wrist=get('Bip01_L_Hand'), other=get('Bip01_R_Hand');
  state.motion='walk'; state.time=.41; rig.sample();
  const initial=point(wrist), still=point(other);
  const p=jacket.geometry.attributes.position, original=p.array.slice();
  rig.turn(left,left.axes[0],52);
  assert(point(wrist).distanceTo(initial)>.12);
  assert(point(other).distanceTo(still)<1e-6);
  assert(p.array.some((v,i)=>Math.abs(v-original[i])>.045));
  const edited=p.array.slice();
  rig.sample();
  assert.deepEqual(p.array,edited);
  rig.turn(right,right.axes[0],31);
  rig.reset(right);
  assert.deepEqual(p.array,edited);
  rig.reset();
  assert.deepEqual(p.array,original);
  assert(point(wrist).distanceTo(initial)<1e-6);
  rig.dress({shirt:false});
  assert(!jacket.visible && !get('Crew').visible);
  rig.dress({pants:false,socks:false,shoes:false});
  assert.equal(body.geometry.index.count,720000);

  state.motion='a'; state.time=0; rig.sample();
  const lengths=[];
  for(const side of ['L','R']){
    const [a,b,c]=['UpperArm','Forearm','Hand'].map(k=>point(get('Bip01_'+side+'_'+k)));
    assert(a.y-c.y>.4);
    lengths.push([a.distanceTo(b),b.distanceTo(c)]);
  }
  state.motion='t'; rig.sample();
  for(const [i,side] of ['L','R'].entries()){
    const [a,b,c]=['UpperArm','Forearm','Hand'].map(k=>point(get('Bip01_'+side+'_'+k)));
    assert(Math.abs(a.y-b.y)<1e-6 && Math.abs(a.y-c.y)<1e-6);
    assert(Math.abs(a.z-c.z)<1e-6 && (i===0 ? c.x>.7 : c.x<-.7));
    assert(Math.abs(a.distanceTo(b)-lengths[i][0])<1e-6);
    assert(Math.abs(b.distanceTo(c)-lengths[i][1])<1e-6);
  }
  // Measure actual skinned points in the same camera as the narrow panel
  // and high-resolution PNG. Portrait includes the head and upper thighs.
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,20);
  function screenBounds(aspect,portrait=false,yaw=0){
    const chest=get('Bip01_Spine2');
    ctx.PlayerStudio.positionCamera(camera,aspect,state.motion,{portrait,chest,yaw});
    camera.updateMatrixWorld(true);
    const bounds=new THREE.Box3();
    for(let i=0;i<body.geometry.attributes.position.count;i++)
      bounds.expandByPoint(vertex(i).project(camera));
    return bounds;
  }
  const dimensions=portrait=>Array.from(ctx.PlayerStudio.pixels(state.motion,portrait));
  const panel=479/282;
  function full(){
    const [w,h]=dimensions(false);
    for(const aspect of [panel,w/h]){
      const {min,max}=screenBounds(aspect);
      assert(min.x>-.99 && min.y>-.99 && max.x<.99 && max.y<.99);
    }
  }
  assert.deepEqual(dimensions(false),[2048,2048]);
  full();
  state.motion='run'; state.time=.43; rig.sample();
  const corrected=landmarks(body);
  assert(corrected[0].y<originalPoints[0].y-.001);
  for(let i=1;i<corrected.length;i++) assert(corrected[i].distanceTo(originalPoints[i])<1e-6);
  rig.dress({shirt:true});
  const dressed=landmarks(body)[0];
  // The garment keeps its recorded shoulder surface. Head balance still
  // pulls the neck share of this vertex back with the clothed rig.
  assert(dressed.y>corrected[0].y+.014 && dressed.z<originalPoints[0].z-.005);
  assert(dressed.distanceTo(originalPoints[0])<.017);
  assert(Math.abs(dressed.y-originalPoints[0].y+.006)<.001 && Math.abs(dressed.z-.059)<.001);
  rig.dress({shirt:false});
  assert(landmarks(body)[0].distanceTo(corrected[0])<1e-6);
  assert.deepEqual(dimensions(false),[1536,2048]);
  assert.deepEqual(dimensions(true),[2048,1840]);
  full();
  for(const yaw of [0,Math.PI/2,Math.PI]){
    const {min,max}=screenBounds(2048/1840,true,yaw);
    assert(max.y>.62 && max.y<.9 && min.y< -1);
    assert(min.x>-.99 && max.x<.99);
  }
  rig.dress({jacket:true,pants:true,socks:true,shoes:true});
  for(const [motion,clip] of Object.entries(lab.clips)){
    state.motion=motion; state.time=clip.duration*.47; rig.sample();
    assert(joints.every(j=>j.bone.matrixWorld.elements.every(Number.isFinite)));
    assert(p.array.every(Number.isFinite));
  }
  // Measure the live surface in a plane perpendicular to each arm.
  // A frontal silhouette during a stride changes with arm rotation.
  rig.dress({jacket:false,shirt:false,pants:false,socks:false,shoes:false});
  state.motion='a';rig.sample();
  const spans=[];
  for(const side of [1,-1]){
    const i=side>0?36:55;
    const start=point(joints[i].bone);
    const direction=point(joints[i+1].bone).sub(start).normalize();
    const across=new THREE.Vector3(-direction.y*side,direction.x*side,0).normalize();
    const widths=[];
    for(let k=0;k<body.geometry.attributes.position.count;k++){
      const v=vertex(k).sub(start);
      if(Math.abs(v.dot(direction)-.17)<.006&&v.addScaledVector(direction,-.17).length()<.099)
        widths.push(v.dot(across));
    }
    widths.sort((a,b)=>a-b);
    assert(widths.length>25);
    spans.push(widths[Math.floor(widths.length*.98)]-widths[Math.floor(widths.length*.02)]);
  }
  assert(spans.every(w=>w>.087&&w<.10)&&Math.abs(spans[0]-spans[1])<.004,'upper arm balance');
  state.motion='idle';state.time=0;rig.sample();
  const shoulder=[];
  for(let i=0;i<body.geometry.attributes.position.count;i++){
    const v=vertex(i);
    if(Math.abs(v.y-1.415)<.005)shoulder.push(v.x);
  }
  const span=Math.max(...shoulder)-Math.min(...shoulder);
  assert(span>.46&&span<.485,'shoulder silhouette');
  // The outer shirt follows the upper arm rather than inheriting the
  // jacket lining's width. Cross-check the opening against each elbow.
  rig.dress({jacket:false,shirt:true,pants:true,socks:true,shoes:true});
  const tee=get('Crew');
  function ring(mesh,start,count=40){
    return Array.from({length:count},(_,k)=>mesh.boneTransform(start+k,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld));
  }
  function mean(points){return points.reduce((v,p)=>v.add(p),new THREE.Vector3()).divideScalar(points.length);}
  state.motion='idle';state.time=0;rig.sample();
  const waist=ring(tee,12*48,48).map(p=>p.x);
  const width=Math.max(...waist)-Math.min(...waist);
  assert(width>.325&&width<.343,'shirt waist');
  const hem=mean(ring(tee,0,48));
  assert(hem.y>.929&&hem.y<.96,'untucked shirt length');
  const teeRest=tee.geometry.attributes.position.array.slice();
  for(const m of ['walk','run','a']){
    state.motion=m;
    for(let i=0;i<16;i++){
      state.time=(lab.clips[m]?.duration||0)*i/16;
      if(m==='a')rig.editor.set(joints[36],'arm','lift',i*6);
      rig.sample();
      for(const [side,shoulder] of [[0,36],[1,55]]){
        const sleeve=ring(tee,1326+side*360+320);
        const center=mean(sleeve);
        const length=center.distanceTo(point(joints[shoulder].bone));
        assert(length>.185&&length<.202,'sleeve drift');
        assert(sleeve.every(p=>p.distanceTo(center)>.048&&p.distanceTo(center)<.105),'sleeve fold');
      }
    }
  }
  rig.reset();state.motion='idle';state.time=0;
  rig.dress({jacket:true});
  for(const h of jacket.userData.hoops){
    const cuff=ring(jacket,h.start+23*h.count),c=mean(cuff);
    const radius=cuff.reduce((sum,p)=>sum+p.distanceTo(c),0)/cuff.length;
    assert(radius>.036&&radius<.046,'jacket cuff width');
  }
  rig.dress({jacket:false});
  assert.deepEqual(tee.geometry.attributes.position.array,teeRest,'layer toggle accumulated fit');
  rig.dispose();
  console.log('Studio checked 85 joint motions, garment resets, A/T alignment, shoulder comparison, portrait and full-body framing, and seven clips.');
}
module.exports={ctx,THREE};
if (require.main===module) inspect().catch(error=>{console.error(error);process.exitCode=1;});
