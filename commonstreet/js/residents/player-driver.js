/* Recorded hand, sleeve and bone poses in the vehicle's local frame.
 * Loaded only for the fitted study. Incomplete, stale or unsupported
 * packages leave the live anatomical fitter in control. */
globalThis.PlayerDriver=(()=>{
 const fileDigest='dcae2c6d6f5fc3f22494d0da070a085ebeaa2216df079b72217daee199e3e410';
 const path='assets/residents/coastal-player/driver.bin';
 async function load(lab,source){
  try{
   const bytes=source||await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(path);
   const digest=await crypto.subtle.digest('SHA-256',bytes);
   const hash=Array.from(new Uint8Array(digest),i=>i.toString(16).padStart(2,'0')).join('');
   if(hash!==fileDigest)throw Error('Driver table checksum');
   const size=new DataView(bytes).getUint32(0,true);
   const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
   const body=lab.root.getObjectByName('Body'),p=body.geometry.attributes.position;
   const bones=body.skeleton.bones,model=lab.root.children[0];
   const layers=lab.actionLayers.map(({mesh})=>mesh);
   if(meta.version!==1||meta.actor!==lab.digest||meta.bones!==bones.length||
      meta.skin!==p.count||layers.some((m,i)=>m.name!==meta.layers[i].name||
        m.geometry.attributes.position.count!==meta.layers[i].count))throw Error('Driver binding mismatch');
   const ids=new Uint32Array(bytes,4+size,meta.ids);
   const base=4+size+ids.byteLength;
   const floats=3+16*bones.length;
   const stride=4*Math.ceil((4*floats+2*(ids.length+meta.layers.reduce((n,m)=>n+m.count,0))*3)/4);
   if(base+stride*meta.frames!==bytes.byteLength)throw Error('Driver table length');
   const data=Array.from({length:meta.frames},(_,i)=>{
    const offset=base+i*stride;
    return {bones:new Float32Array(bytes,offset,floats),
     surface:new Int16Array(bytes,offset+floats*4,stride/2-2*floats)};
   });
   const backup=new Float32Array(ids.length*3);
   for(let j=0;j<ids.length;j++)backup.set(p.array.subarray(ids[j]*3,ids[j]*3+3),j*3);
   const head=lab.root.getObjectByName('Bip01_Head'),neutral=new THREE.Matrix4(),nod=new THREE.Matrix4();
   let last=NaN,active=null;
   function reset(){
    if(!active)return;
    for(let j=0;j<ids.length;j++)p.setXYZ(ids[j],backup[3*j],backup[3*j+1],backup[3*j+2]);
    p.needsUpdate=true;last=NaN;active=null;
   }
   function apply(car,time){
    const key=car.hero?.coastal?'coupe':car.type==='miata'?'roadster':null;
    const track=meta.tracks[key],angle=car.steeringWheel?.rotation.z;
    if(!track||!Number.isFinite(angle)||Math.abs(angle)>track.limit+.0001){reset();return false;}
    if(active!==key||angle!==last){
     active=key;last=angle;
     const k=THREE.MathUtils.clamp((1+angle/track.limit)*track.half,0,track.half*2);
     const i=Math.min(Math.floor(k),track.half*2-1);
     const a=data[track.start+i],b=data[track.start+i+1],t=k-i,r=1-t;
     const x=a.bones,y=b.bones;
     model.position.set(r*x[0]+t*y[0],r*x[1]+t*y[1],r*x[2]+t*y[2]);
     for(let j=0;j<bones.length;j++){
      const bone=bones[j],m=bone.matrix.elements;
      for(let h=0,q=3+16*j;h<16;h++,q++)m[h]=r*x[q]+t*y[q];
      bone.matrix.decompose(bone.position,bone.quaternion,bone.scale);
      bone.matrixWorldNeedsUpdate=true;
     }
     neutral.copy(head.matrix);
     const u=a.surface,v=b.surface,lo=r/meta.units,hi=t/meta.units;
     let at=0;
     for(const part of layers){
      const g=part.geometry,pos=g.attributes.position,buffer=pos.array;
      for(let j=0;j<buffer.length;j++,at++)buffer[j]=lo*u[at]+hi*v[at];
      pos.needsUpdate=true;g.computeVertexNormals();
     }
     for(let j=0;j<ids.length;j++){
      const id=3*ids[j];
      for(let h=id;h<id+3;h++,at++)p.array[h]=lo*u[at]+hi*v[at];
     }
     p.needsUpdate=true;
    }
    // Only the head is above the collar in this chain. A quiet glance
    // and the eyelids remain live, without moving either steering grip.
    const turn=.019*Math.sin(time*1.63)+.008*Math.sin(time*3.16);
    head.matrix.multiplyMatrices(neutral,nod.makeRotationX(turn));
    head.matrix.decompose(head.position,head.quaternion,head.scale);
    head.matrixWorldNeedsUpdate=true;
    const blink=Math.abs((time+.9)%3.72-1.8);
    lab.blink(Math.max(0,1-blink/.095));
    lab.root.updateWorldMatrix(true,false);lab.root.updateMatrixWorld(true);
    return true;
   }
   return {apply,reset,tracks:meta.tracks,digest:hash};
  }catch(error){
   console.warn('Driver motion table unavailable. Using the live fitting.',error);
   return null;
  }
 }
 return Object.freeze({load});
})();
