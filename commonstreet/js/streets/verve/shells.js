/* The High review street streams two entire blocks at once. Keep the game's
 * live instance indices between draws, borrowing a compact prefix only while
 * rendering one eye. The original objects and order also sort the glass. */
// Shared by the shell and fitting passes. r128 rebinds instance attributes
// on every instanced draw, even when the program and geometry stay the same.
function verveInstanceViews(){
 const T=THREE,enabled=typeof qp==='undefined'||qp.get('instanceViews')!=='off';
 let eye,serial=0,bytes=0,packed=0,reused=0,totalBytes=0;
 function begin(camera){
  eye=camera.id;serial++;bytes=packed=reused=0;
 }
 // Scheduled bytes for compacted draws. Unmodified source buffers, the
 // separate shadow scene and Wash House grouping are outside this pass.
 function report(){return {enabled,eye,bytes,packed,reused,totalBytes};}
 function upload(a,array,count){
  a.array=array;a.updateRange.offset=0;a.updateRange.count=count*a.itemSize;
  a.needsUpdate=true;
  // WebGLAttributes.bufferData sends the entire allocation the first
  // time. Later bufferSubData calls send only the selected range.
  // The in-place comparison assumes the normal live-buffer warmup.
  const size=enabled&&a.version===1?array.byteLength:a.updateRange.count*array.BYTES_PER_ELEMENT;
  bytes+=size;totalBytes+=size;
 }
 function attribute(capacity,width){
  return new T.InstancedBufferAttribute(new Float32Array(capacity*width),width).setUsage(T.DynamicDrawUsage);
 }
 function init(s){
  const m=s.mesh;
  s.slots=[];
  // WebGLObjects attaches its dispose listener to whichever object owns
  // the two buffers at draw time. Give each pair its own event target.
  // Keep the mesh itself (and its ID, parent and glass sort order) in place.
  s.has=m.hasEventListener;s.add=m.addEventListener;s.dispose=m.dispose;
  s.hasView=(type,fn)=>type==='dispose'?s.current.hasEventListener(type,fn):s.has.call(m,type,fn);
  s.addView=(type,fn)=>{
   if(type==='dispose')s.current.addEventListener(type,fn);
   // The sun pass may also upload the live attribute via a shadow node.
   s.add.call(m,type,fn);
  };
  // A prewarmed mesh can have Three's listener before ours. Even a
  // disposal during render must let that listener see the live buffers.
  s.disposeView=()=>{restore(s);s.dispose.call(m);};
  function release(){
   m.removeEventListener('dispose',release);
   if(s.current)restore(s);
   for(const slot of s.slots)slot.dispatchEvent({type:'dispose'});
   s.slots=null;
  }
  m.addEventListener('dispose',release);
 }
 function acquire(s,count){
  if(!s.slots)init(s);
  const m=s.mesh,slots=s.slots;
  let slot,oldest;
  for(const v of slots){
   if(v.eye===eye){slot=v;break;}
   if(!oldest||v.used<oldest.used)oldest=v;
  }
  // Main, glass and wet road. A one-off warmup or test eye must not
  // retain more buffers, or the camera itself, for the life of the street.
  if(!slot&&slots.length===3)slot=oldest;
  if(!slot||slot.instanceMatrix.count<count||!!m.instanceColor!==!!slot.instanceColor){
   if(slot){slot.dispatchEvent({type:'dispose'});slots.splice(slots.indexOf(slot),1);}
   const capacity=Math.min(m.instanceMatrix.count,2**Math.ceil(Math.log2(count)));
   slot=new T.EventDispatcher();
   slot.instanceMatrix=attribute(capacity,16);
   slot.instanceColor=m.instanceColor?attribute(capacity,3):null;
   slot.members=[];slots.push(slot);
  }
  slot.eye=eye;slot.used=serial;
  return slot;
 }
 function pack(s,count,n,copy){
  const m=s.mesh,a=m.instanceMatrix,c=m.instanceColor;
  s.count=m.count;packed++;
  if(!enabled){
   s.packed??=new Float32Array(a.array.length);
   if(c)s.tints??=new Float32Array(c.array.length);
   copy(s,n,s.packed,c&&s.tints);
   s.original=a.array;s.colors=c?.array;
   upload(a,s.packed,count);s.uploads++;
   if(c)upload(c,s.tints,count);
  }else{
   const v=acquire(s,count);
   let changed=v.live!==m.count||v.count!==count||v.members.length!==n;
   for(let i=0;i<n&&!changed;i++)changed=v.members[i]!==s.selected[i];
   const poses=changed||v.a!==a||v.matrix!==a.array||v.version!==a.version;
   const tints=c&&(changed||v.c!==c||v.color!==c.array||v.tintVersion!==c.version);
   if(poses||tints){
    const matrix=poses&&v.instanceMatrix.array,color=tints&&v.instanceColor.array;
    copy(s,n,matrix,color);
    if(poses)upload(v.instanceMatrix,matrix,count);
    if(tints)upload(v.instanceColor,color,count);
    if(changed){
     v.members.length=n;
     for(let i=0;i<n;i++)v.members[i]=s.selected[i];
    }
    v.live=m.count;v.count=count;
    v.a=a;v.matrix=a.array;v.version=a.version;
    v.c=c;v.color=c?.array;v.tintVersion=c?.version;
   }else reused++;
   s.current=v;
   m.hasEventListener=s.hasView;m.addEventListener=s.addView;m.dispose=s.disposeView;
   m.instanceMatrix=v.instanceMatrix;m.instanceColor=v.instanceColor;
  }
  m.count=count;
 }
 function restore(s){
  const m=s.mesh;
  if(s.current){
   m.instanceMatrix=s.current.a;m.instanceColor=s.current.c;
   m.hasEventListener=s.has;m.addEventListener=s.add;m.dispose=s.dispose;
   s.current=null;
  }else if(!enabled&&s.original){
   m.instanceMatrix.array=s.original;m.instanceMatrix.updateRange.count=-1;
   m.instanceMatrix.needsUpdate=true;s.uploads++;
   if(s.colors){
    m.instanceColor.array=s.colors;m.instanceColor.updateRange.count=-1;
    m.instanceColor.needsUpdate=true;
   }
   s.original=null;
  }
  m.count=s.count;
 }
 return {enabled,begin,pack,restore,report};
}
globalThis.VerveShells=(()=>{
 const views=verveInstanceViews();
 const batches=new Map(),active=[];
 const eye=new THREE.Frustum(),sunView=new THREE.Frustum(),vp=new THREE.Matrix4();
 const part=new THREE.Box3(),pose=new THREE.Matrix4();

 // Construction matrices already place the unit box or tube in world space.
 // Use the drawn geometry even for sloped rails whose part box marks the pivot.
 function ranges(mesh,rows){
  const source=mesh.geometry;
  if(!source.boundingBox)source.computeBoundingBox();
  const spans=[];
  const {min,max}=source.boundingBox,matrices=mesh.instanceMatrix.array;
  const sx=(min.x+max.x)*.5,sy=(min.y+max.y)*.5,sz=(min.z+max.z)*.5;
  const ex=(max.x-min.x)*.5,ey=(max.y-min.y)*.5,ez=(max.z-min.z)*.5;
  let span;
  for(let i=0;i<mesh.count;i++){
   // For an affine instance, project the centre and its three half
   // axes. Their absolute extents give the same enclosure as projecting
   // all eight corners, including rotated and sloping rail segments.
   const m=matrices,j=i*16;
   if(m[j+3]===0&&m[j+7]===0&&m[j+11]===0&&m[j+15]===1){
    const x=m[j]*sx+m[j+4]*sy+m[j+8]*sz+m[j+12];
    const y=m[j+1]*sx+m[j+5]*sy+m[j+9]*sz+m[j+13];
    const z=m[j+2]*sx+m[j+6]*sy+m[j+10]*sz+m[j+14];
    const dx=Math.abs(m[j])*ex+Math.abs(m[j+4])*ey+Math.abs(m[j+8])*ez;
    const dy=Math.abs(m[j+1])*ex+Math.abs(m[j+5])*ey+Math.abs(m[j+9])*ez;
    const dz=Math.abs(m[j+2])*ex+Math.abs(m[j+6])*ey+Math.abs(m[j+10])*ez;
    part.min.set(x-dx,y-dy,z-dz);part.max.set(x+dx,y+dy,z+dz);
   }else{
    mesh.getMatrixAt(i,pose);
    part.copy(source.boundingBox).applyMatrix4(pose);
   }
   const p=rows[i];
   if(p.sash){
    const a=p.sash.axis;
    part.min[a]=p.origin;
    part.max[a]=p.origin+p.width+p.sash.travel;
   }
   // Short, contiguous runs keep a window together without sorting any
   // pieces. Split on jumps between storeys or distant parts of the block.
   if(!span||i-span.start>=24||span.box.distanceToPoint(part.min)>4){
    span={start:i,box:new THREE.Box3()};spans.push(span);
   }
   span.box.union(part);span.end=i+1;
  }
  for(const s of spans)s.box.expandByScalar(.002);
  return spans;
 }
 function sources(mesh,spans){
  for(const s of spans){
   s.matrices=mesh.instanceMatrix.array.subarray(16*s.start,16*s.end);
   s.colors=mesh.instanceColor?.array.subarray(3*s.start,3*s.end);
  }
 }
 function register(mesh,rows){
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  const state={mesh,count:mesh.count,spans:ranges(mesh,rows),selected:[],uploads:0,
   matrix:mesh.instanceMatrix.array,color:mesh.instanceColor?.array,
   revision:0,version:mesh.instanceMatrix.version};
  sources(mesh,state.spans);
  batches.set(mesh,state);
  mesh.addEventListener('dispose',()=>batches.delete(mesh));
 }
 function copy(state,n,matrices,colors){
  let offset=0;
  for(let i=0;i<n;i++){
   const s=state.selected[i];
   if(matrices)matrices.set(s.matrices,16*offset);
   if(colors)colors.set(s.colors,3*offset);
   offset+=s.end-s.start;
  }
 }
 // Avoid invalidating static shadow storage for temporary re-packing.
 function revision(mesh){
  const s=batches.get(mesh);
  if(!s)return;
  if(s.current||s.original)return s.revision;
  if(s.version!==mesh.instanceMatrix.version){
   s.version=mesh.instanceMatrix.version;s.revision++;
  }
  return s.revision;
 }
 function select(camera,shadowCamera){
  if(!(globalThis.VerveSite||globalThis.CityView?.coastalReview||globalThis.CityView?.full)||QUALITY.level!==2)return;
  // A fallback city render may also build another light's shadow. The
  // direction of that light is unknown here, so retain every caster.
  if(shadowCamera&&(globalThis.CityView?.coastalReview||
     globalThis.CityView?.full&&typeof helis!=='undefined'&&helis.length))shadowCamera=true;
  views.begin(camera);
  const room=!shadowCamera&&globalThis.NightShift?.volume(camera);
  eye.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(shadowCamera&&shadowCamera!==true)
   sunView.setFromProjectionMatrix(vp.multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse));
  for(const state of batches.values()){
   const {mesh}=state;
   revision(mesh);
   state.submitted=mesh.visible?mesh.count:0;
   if(!mesh.visible||!mesh.count||mesh.castShadow&&shadowCamera===true)continue;
   // Glazing.removeLite moves the last pane into the hole and updates
   // its handle. Build new bounds from that live order after any break.
   if(mesh.count!==state.count){
    if(!mesh.panes)continue;
    state.spans=ranges(mesh,mesh.panes);state.count=mesh.count;
    state.selected.length=0;state.matrix=null;
   }
   if(state.matrix!==mesh.instanceMatrix.array||state.color!==mesh.instanceColor?.array){
    state.matrix=mesh.instanceMatrix.array;state.color=mesh.instanceColor?.array;
    sources(mesh,state.spans);
   }
   let count=0,n=0;
   for(const s of state.spans){
    if((!room||room.intersectsBox(s.box))&&eye.intersectsBox(s.box)||mesh.castShadow&&shadowCamera&&sunView.intersectsBox(s.box)){
     state.selected[n++]=s;count+=s.end-s.start;
    }
   }
   if(count===mesh.count)continue;
   active.push(state);state.submitted=count;
   if(!count){mesh.count=0;mesh.visible=false;continue;}
   views.pack(state,count,n,copy);
  }
 }
 function restore(){
  for(const state of active){
   views.restore(state);
   state.version=state.mesh.instanceMatrix.version;
   state.mesh.visible=true;
  }
  active.length=0;
 }
 // The audit runs after restore(), when the render list's objects point
 // back to their full counts. Lower settings use CityView's counts directly.
 function submitted(mesh){
  if((globalThis.VerveSite||globalThis.CityView?.coastalReview||globalThis.CityView?.full)&&QUALITY.level===2)return batches.get(mesh)?.submitted;
 }
 return {register,select,restore,submitted,revision,report:views.report};
})();
