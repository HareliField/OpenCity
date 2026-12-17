// Keep one lossless copy of immutable attributes for their next CPU read
// or a graphics restart. A run records a word count and a backward distance.
// Distance zero means the following words are literals, including any NaNs.
globalThis.CityBuffers=(()=>{
 if(!globalThis.CityView?.full)return null;
 const table=new Int32Array(65536);
 function encode(src){
  const n=src.length;
  if(n<8)return null;
  const out=new Uint32Array(n);
  table.fill(-1);
  let i=0,start=0,p=0;
  function literals(end){
   while(start<end){
    const count=Math.min(65535,end-start);
    if(p+count+1>=n)return false;
    out[p++]=count<<16;
    out.set(src.subarray(start,start+count),p);p+=count;start+=count;
   }
   return true;
  }
  while(i+2<n){
   const hash=Math.imul(src[i]^Math.imul(src[i+1],-1640531535),668265263)>>>16;
   const ref=table[hash];table[hash]=i;
   if(ref===-1||i-ref>65535||src[ref]!==src[i]||src[ref+1]!==src[i+1]||src[ref+2]!==src[i+2]){i++;continue;}
   if(!literals(i)||p>=n-1)return null;
   let count=3;
   const end=Math.min(n-i,65535);
   while(count<end&&src[ref+count]===src[i+count])count++;
   out[p++]=count<<16|i-ref;
   i+=count;start=i;
  }
  if(!literals(n)||p>.82*n)return null;
  return out.slice(0,p);
 }
 function decode(packed,n){
  const out=new Uint32Array(n);
  let src=0,k=0;
  while(src<packed.length){
   const header=packed[src++],offset=header&65535,words=header>>>16;
   if(!offset){
    for(let j=0;j<words;j++)out[k++]=packed[src++];
   }else{
    const end=k+words;
    for(;k<end;k++)out[k]=out[k-offset];
   }
  }
  return out;
 }
 // Separate axes put identical ordinates together on stairs, door frames
 // and repeated facades. Shuffle raw words so even -0 survives a reload.
 function split(src){
  const a=new Uint32Array(src.length),n=src.length/3;
  for(let i=0,k=0;i<n;i++){
   a[i]=src[k++];a[n+i]=src[k++];a[2*n+i]=src[k++];
  }
  return a;
 }
 function join(src){
  const a=new Uint32Array(src.length),n=src.length/3;
  for(let i=0,k=0;i<n;i++){
   a[k++]=src[i];a[k++]=src[n+i];a[k++]=src[2*n+i];
  }
  return a;
 }
 // r128 creates a separate no-op closure on each new attribute.
 const emptyUpload=String(new THREE.BufferAttribute(new Float32Array(0),1).onUploadCallback);
 let kept=0,saved=0,expanded=0,reads=0;
 // Only the immutable merged buffers created by CityView use this path.
 // Three r128 retains the array across the upload callback. A fresh GPU
 // allocation, including after context loss, goes through the getter again.
 function retain(a,Type,n,axes,packed){
  let value;
  const size=n*4;
  const previous=a.onUploadCallback;
  function replace(data){
   if(value)expanded-=size;
   saved-=size-packed.byteLength;kept--;
   Object.defineProperty(a,'array',{value:data,writable:true,configurable:true,enumerable:true});
   a.onUploadCallback=previous;
  }
  Object.defineProperty(a,'array',{
   configurable:true,enumerable:true,
   get(){
    if(!value){
     const raw=decode(packed,n);
     value=new Type((axes?join(raw):raw).buffer);
     expanded+=size;reads++;
    }
    return value;
   },
   set:replace
  });
  a.onUploadCallback=function(){
   if(!value)return;
   if(a.version){replace(value);return;}
   expanded-=size;value=null;
  };
  kept++;saved+=size-packed.byteLength;
 }
 function keep(g){
  if(!g.boundingSphere||Object.keys(g.morphAttributes).length)return;
  for(const [name,a] of Object.entries(g.attributes)){
   if(a.usage!==THREE.StaticDrawUsage||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||
      a.version||String(a.onUploadCallback)!==emptyUpload)continue;
   const arr=a.array;
   if(!arr||arr.byteLength<16384||arr.byteLength%4||arr.buffer.byteLength!==arr.byteLength)continue;
   const src=new Uint32Array(arr.buffer),axes=name==='position'&&arr.BYTES_PER_ELEMENT===4&&a.itemSize===3;
   const packed=encode(axes?split(src):src);
   if(packed)retain(a,arr.constructor,src.length,axes,packed);
  }
 }
 return {keep,stats:()=>({kept,saved,reads,expanded})};
})();
