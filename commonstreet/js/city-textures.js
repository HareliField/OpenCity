/* Optional local ASTC and DXT5 caches. Match the exact bytes of the source and cache.
 * r128's glTF loader uses linear texture storage and decodes color in the
 * material shader. Keep the original sampler, color space and UV handling. */
globalThis.CityTextures=(()=>{
 // Only the explicit control run keeps the previous artwork policy.
 const before=typeof qp!=='undefined'&&(globalThis.CityView?.full||qp.get('district')==='verve')&&qp.get('bench')==='before';
 let codec='none',resized=0,failed=0;
 const sources=new WeakMap();
 function fit(image){
  const scale=512/Math.max(image.width,image.height);
  if(before||!(scale<1))return image;
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(image.width*scale));
  c.height=Math.max(1,Math.round(image.height*scale));
  const g=c.getContext('2d');g.imageSmoothingQuality='high';
  g.drawImage(image,0,0,c.width,c.height);
  sources.set(c,image.width*image.height);resized++;return c;
 }
 function artwork(){
  const loader=new THREE.TextureLoader(),load=loader.load.bind(loader);
  loader.load=(url,done,progress,error)=>load(url,t=>{
   try{t.image=fit(t.image);}catch{failed++;}
   done?.(t);
  },progress,error);
  return loader;
 }
 let table=null,loaded=0,bytes=0,rawBytes=0,discarded=0;
 let blocked=false,generation=0;
 // Only immutable textures backed by local, content-addressed files can
 // discard their upload buffers. Keep dimensions for r128's mip selection.
 const resident=new Map();
 function track(texture,id){
  if(typeof WeakRef==='undefined'||typeof canvas==='undefined')return;
  const ref=new WeakRef(texture);
  texture.addEventListener('dispose',()=>resident.delete(ref));
  texture.onUpdate=t=>{
   for(const level of t.mipmaps){
    discarded+=level.data?.byteLength||0;
    level.data=null;
   }
   resident.set(ref,id);
  };
 }
 const requests=new Map();
 function blocks(id){
  // Several samplers can request the same verified chain in a single load.
  if(!requests.has(id))requests.set(id,fetchBlocks(id).finally(()=>requests.delete(id)));
  return requests.get(id);
 }
 async function fetchBlocks(id){
  const response=await fetch('tex/astc/'+id+'.bin');
  if(!response.ok)throw Error('Texture cache unavailable');
  const data=await response.arrayBuffer();
  if(await hash(data)!==id)throw Error('Texture cache hash mismatch');
  return data;
 }
 async function restore(){
  const epoch=++generation;
  blocked=true;
  const pending=Array.from(resident);
  async function next(){
   while(pending.length&&epoch===generation){
    const [ref,id]=pending.pop(),t=ref.deref();
    if(!t){resident.delete(ref);continue;}
    if(t.mipmaps[0].data)continue;
    const data=await blocks(id);
    if(epoch!==generation||!resident.has(ref))continue;
    t.mipmaps=levelsFor(data,t.image.width,t.image.height);
    t.needsUpdate=true;
   }
  }
  try{
   await Promise.all([next(),next(),next()]);
   if(epoch===generation)blocked=false;
  }catch(error){
   if(epoch!==generation)return;
   console.warn('Waiting for the local texture cache after WebGL recovery',error);
   setTimeout(()=>{if(epoch===generation)restore();},2000);
  }
 }
 if(typeof canvas!=='undefined'&&canvas.addEventListener){
  canvas.addEventListener('webglcontextlost',()=>{generation++;blocked=resident.size>0;});
  canvas.addEventListener('webglcontextrestored',()=>{if(blocked)return restore();});
 }
 const filter=new Map([[9728,THREE.NearestFilter],[9729,THREE.LinearFilter],
  [9984,THREE.NearestMipmapNearestFilter],[9985,THREE.LinearMipmapNearestFilter],
  [9986,THREE.NearestMipmapLinearFilter],[9987,THREE.LinearMipmapLinearFilter]]);
 const wrap=new Map([[33071,THREE.ClampToEdgeWrapping],[33648,THREE.MirroredRepeatWrapping],
  [10497,THREE.RepeatWrapping]]);
 async function prepare(response){
  if(before||!globalThis.crypto?.subtle)return;
  // Static production serves the same verified manifest without Python headers.
  const street=response.headers?.has('X-Commonstreet-512')||
   (typeof location!=='undefined'&&location.protocol==='https:'&&globalThis.CityView?.full);
  if(!street&&!response.headers?.has('X-Commonstreet-ASTC'))return;
  const astc=renderer.extensions.has('WEBGL_compressed_texture_astc');
  if(!astc&&!(street&&renderer.extensions.has('WEBGL_compressed_texture_s3tc')))return;
  try{
   const file=street?'street-'+(astc?'astc':'dxt'):'index';
   const manifest=await fetch('tex/astc/'+file+'.json',{cache:'no-store'});
   if(manifest.ok){
    table=await manifest.json();
    codec=astc?'ASTC':'DXT5';
    await preloadSurfaces(table?.surfaces);
   }
  }catch{ /* An incomplete optional cache always falls back to the original. */ }
 }
 async function hash(bytes){
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
 }
 function levelsFor(data,width,height){
  const levels=[];
  let offset=0;
  for(let w=width,h=height;;w=Math.max(1,w>>1),h=Math.max(1,h>>1)){
   const size=Math.ceil(w/4)*Math.ceil(h/4)*16;
   levels.push({width:w,height:h,data:new Uint8Array(data,offset,size)});
   offset+=size;
   if(w===1&&h===1)break;
  }
  if(offset!==data.byteLength)return;
  return levels;
 }
 // Ordinary TextureLoader images are uploaded bottom-up. These verified
 // blocks were flipped before compression. glTF uses the other orientation.
 const materials=new Map();
 async function preloadSurfaces(entries){
  if(QUALITY.level!==2||!(globalThis.CityView?.full||globalThis.VerveSite)||!entries)return;
  const jobs=Object.entries(entries).filter(([path])=>/^tex\/[a-zA-Z0-9_-]+_[dnr]\.webp$/.test(path));
  async function next(){
   while(jobs.length){
    const [path,entry]=jobs.pop();
    try{
     const [key,w,h,id]=entry;
     if(!/^[a-f0-9]{64}$/.test(key)||!valid(w,h,id))continue;
     const response=await fetch(path);
     if(!response.ok||await hash(await response.arrayBuffer())!==key)continue;
     const levels=levelsFor(await blocks(id),w,h);
     if(levels)materials.set(path,{w,h,id,levels});
    }catch{ /* The normal loader can still read the original image. */ }
   }
  }
  await Promise.all([next(),next(),next(),next()]);
 }
 function surface(path){
  const spec=materials.get(path);
  if(!spec)return;
  materials.delete(path);
  const {levels,w,h,id}=spec;
  const texture=new THREE.CompressedTexture(levels,w,h,codec==='DXT5'?THREE.RGBA_S3TC_DXT5_Format:THREE.RGBA_ASTC_4x4_Format);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.name=path;texture.flipY=false;texture.needsUpdate=true;
  track(texture,id);
  loaded++;bytes+=levels[0].data.buffer.byteLength;rawBytes+=w*h*4;
  return texture;
 }
 function valid(w,h,id){
  return [w,h].every(n=>Number.isInteger(n)&&n>0&&n<=512&&n<=renderer.capabilities.maxTextureSize)&&
   typeof id==='string'&&/^[0-9a-f]{64}$/.test(id);
 }
 async function read(parser,index,source){
  let input;
  if(source.bufferView!==undefined)input=await parser.getDependency('bufferView',source.bufferView);
  else if(/^ctex\/[\w.-]+\.webp$/.test(source.uri)){
   const response=await fetch(parser.options.path+source.uri);
   if(!response.ok)return;
   input=await response.arrayBuffer();
  }else return;
  const entry=table[await hash(input)];
  if(!entry)return;
  const [width,height,id]=entry;
  if(!valid(width,height,id))return;
  const data=await blocks(id),levels=levelsFor(data,width,height);
  if(!levels)return;
  const def=parser.json.textures[index],sampler=parser.json.samplers?.[def.sampler]||{};
  const t=new THREE.CompressedTexture(levels,width,height,codec==='DXT5'?THREE.RGBA_S3TC_DXT5_Format:THREE.RGBA_ASTC_4x4_Format);
  t.name=def.name||'';
  t.magFilter=filter.get(sampler.magFilter)??THREE.LinearFilter;
  t.minFilter=filter.get(sampler.minFilter)??THREE.LinearMipmapLinearFilter;
  t.wrapS=wrap.get(sampler.wrapS)??THREE.RepeatWrapping;
  t.wrapT=wrap.get(sampler.wrapT)??THREE.RepeatWrapping;
  t.needsUpdate=true;
  parser.associations.set(t,{type:'textures',index});
  if(entry[3]&&entry[4])sources.set(t.image,entry[3]*entry[4]);
  track(t,id);
  loaded++;bytes+=data.byteLength;rawBytes+=width*height*4;
  return t;
 }
 function attach(loader){
  if(!loader.register)return;
  globalThis.StreetLab?.observe(loader);
  if(before)return;
  loader.register(parser=>{
   const original=parser.loadTextureImage.bind(parser);
   parser.loadTextureImage=async(index,source,decoder)=>{
    try{
     const texture=table&&await read(parser,index,source);
     if(texture)return texture;
    }catch{ /* Missing, invalid or stale entry. */ }
    const native=await original(index,source,decoder);
    if(native?.image&&!native.isCompressedTexture&&!native.isDataTexture){
     try{native.image=fit(native.image);}catch{failed++;}
    }
    return native;
   };
   return {name:'CityTextureCache'};
  });
 }
 return {prepare,attach,surface,artwork,fit,before,sourcePixels:image=>sources.get(image),trim:()=>materials.clear(),get blocked(){return blocked;},stats:()=>({loaded,bytes,rawBytes,discarded,codec,resized,failed})};
})();
