/* Artwork lookup and shared GLB templates, independent of the scene and simulation. */
const SCENERY_ROOT='models/scenery/';
const sceneryCatalog=Object.create(null);
const sceneryModels=new Map(),sceneryRetries=new Map();
let sceneryCatalogReady;

function sceneryId(id){
 return typeof id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

function validateLibraryModel(record){
 if(!record||typeof record!=='object'||Array.isArray(record))throw Error('Expected a model record');
 const fields=['title','source','credit','redistribution','yaw','anchor','heightScale'];
 for(const key of Object.keys(record))if(!fields.includes(key))throw Error('Unknown model field: '+key);
 for(const key of fields.slice(0,4)){
  if(typeof record[key]!=='string'||!record[key].trim())throw Error('Required model field: '+key);
 }
 if(record.yaw!==undefined&&!Number.isFinite(record.yaw))throw Error('Yaw must be finite');
 if(record.anchor!==undefined&&(!Array.isArray(record.anchor)||record.anchor.length!==2||
   !record.anchor.every(Number.isFinite)))throw Error('Anchor must contain two finite values');
 if(record.heightScale!==undefined&&(!Number.isFinite(record.heightScale)||record.heightScale<=0)){
  throw Error('Height scale must be positive and finite');
 }
 return record;
}

function loadSceneryCatalog(){
 sceneryCatalogReady??=fetch(SCENERY_ROOT+'catalog.json').then(response=>{
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.json();
 }).then(catalog=>Object.assign(sceneryCatalog,catalog)).catch(error=>console.warn('Scenery catalog',error));
 return sceneryCatalogReady;
}

function legacySceneryURL(id){
 const file=sceneryCatalog[id]?.file;
 return file?SCENERY_ROOT+file:null;
}

async function readSceneryRecord(id){
 await loadSceneryCatalog();
 const url=legacySceneryURL(id);
 if(url)return {...sceneryCatalog[id],url};
 const response=await fetch(SCENERY_ROOT+'library/'+id+'.json');
 if(response.status===404)return null;
 if(!response.ok)throw Error('HTTP '+response.status);
 return {...validateLibraryModel(await response.json()),url:SCENERY_ROOT+id+'.glb'};
}

// A template whose geometry was handed to another system (tree batches,
// vehicle assemblies or shared fittings) lives with that system. Street
// placements instead release their loan after crossing an outer radius.
const sceneryPool=(()=>{
 const slots=new Map(),waiting=[];
 let loading=0,released=0,skipped=0,downsized=0;
 const slotsPerLoad=()=>typeof QUALITY==='undefined'?3:QUALITY.mobileAuto?1:QUALITY.level>0?3:2;
 function dispatch(){
  while(waiting.length&&loading<slotsPerLoad()){
   const entry=waiting.shift();
   if(!entry.fixed&&!entry.users){
    skipped++;remove(entry);entry.done(null);continue;
   }
   loading++;
   read(entry).then(root=>{
    if(!root)remove(entry);
    else entry.root=root;
    entry.done(root);
   }).catch(error=>{
    remove(entry);
    sceneryRetries.set(entry.id,performance.now()+10000);
    console.warn('Scenery '+entry.id,error);entry.done(null);
   }).finally(()=>{
    const resume=()=>{loading--;dispatch();};
    if(typeof QUALITY!=='undefined'&&QUALITY.mobileAuto&&waiting.length)
     requestAnimationFrame(resume);
    else resume();
   });
  }
 }
 function remove(entry){
  if(slots.get(entry.id)!==entry)return;
  slots.delete(entry.id);sceneryModels.delete(entry.id);
 }
 function objects(root){
  const materials=new Set(),geometries=new Set(),images=new Map(),maps=new Set();
  root.traverse(o=>{
   if(!o.isMesh)return;
   geometries.add(o.geometry);
   for(const mat of [o.material].flat()){
    if(!mat||materials.has(mat))continue;
    materials.add(mat);
    for(const t of Object.values(mat)){
     if(!t?.isTexture||maps.has(t))continue;
     maps.add(t);
     if(!t.image?.width||!t.image.height)continue;
     const img=images.get(t.image)||{maps:[]};
     img.maps.push(t);
     images.set(t.image,img);
    }
   }
  });
  return {materials,geometries,images,maps};
 }
 // Also cover alternate importers without the normal CityTextures parser.
 async function budget(entry){
  const {images}=entry.resources;
  const beforeRun=globalThis.CityTextures?.before||typeof QUALITY==='undefined';
  for(const [image,{maps}] of images){
   const limit=512;
   const ratio=Math.min(1,limit/Math.max(image.width,image.height));
   const before=image.width*image.height;
   let after=before;
   if(!beforeRun&&ratio<1&&typeof createImageBitmap==='function'&&
      !maps.some(t=>t.isDataTexture||t.isCompressedTexture||t.flipY)){
    try{
     const small=await createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(image.width*ratio)),
      resizeHeight:Math.max(1,Math.round(image.height*ratio)),resizeQuality:'high',
      premultiplyAlpha:'none',colorSpaceConversion:'none'});
     if(small.width&&small.height&&small.width*small.height<before){
      for(const t of maps){t.image=small;t.needsUpdate=true;}
      after=small.width*small.height;
      entry.owned.push(small);downsized++;
     }else if(image!==small)small.close?.();
    }catch{/* A decoder without resize support can keep the original. */}
   }
   const source=globalThis.CityTextures?.sourcePixels?.(image)||before;
   if(source>before)downsized++;
   entry.originalPixels+=source;entry.pixels+=after;
  }
  // The GLTF loader may share ImageBitmaps in THREE.Cache. Let it own
  // every input. Keep explicit disposal only for images created above.
  images.clear();
 }
 async function read(entry){
  const record=await readSceneryRecord(entry.id);
  if(!record){sceneryRetries.set(entry.id,performance.now()+10000);return null;}
  if(!entry.users&&!entry.fixed){skipped++;return null;}
  const loader=new THREE.GLTFLoader();
  globalThis.CityTextures?.attach(loader);
  const gltf=await loader.loadAsync(record.url);
  const model=gltf.scene;
  entry.resources=objects(model);
  try{
   model.rotation.y=record.yaw||0;
   model.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(model);
   const center=bounds.getCenter(new THREE.Vector3());
   const size=bounds.getSize(new THREE.Vector3()).toArray();
   if(!size.every(value=>Number.isFinite(value)&&value>.001))throw Error('Model has invalid dimensions');
   const root=new THREE.Group();
   root.add(model);
   const [ax,az]=record.anchor||[0,0];
   model.position.set(-center.x+ax*size[0],-bounds.min.y,-center.z+az*size[2]);
   model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.receiveShadow=true;
    const materials=[mesh.material].flat();
    mesh.castShadow=materials.some(material=>!material.transparent);
    for(const material of materials)material.envMapIntensity=.76;
   });
   root.userData.dimensions=size;
   root.userData.heightScale=record.heightScale||1;
   if(!entry.users&&!entry.fixed){dispose(entry);return null;}
   await budget(entry);entry.bytes=footprint(entry);
   if(!entry.users&&!entry.fixed){dispose(entry);return null;}
   return root;
  }catch(e){dispose(entry);throw e;}
 }
 function dispose(entry){
  const r=entry.resources;
  if(!r)return;
  for(const geometry of r.geometries)geometry.dispose();
  for(const material of r.materials){
   if(typeof CONSTRUCTION!=='undefined'&&CONSTRUCTION.tintMaterials?.has(material)){
    CONSTRUCTION.tintMaterials.get(material).dispose();
    CONSTRUCTION.tintMaterials.delete(material);
   }
   material.dispose();
  }
  for(const texture of r.maps)texture.dispose();
  for(const image of entry.owned)image.close?.();
  entry.owned.length=0;entry.resources=entry.root=null;released++;
 }
 function get(id,fixed){
  if(!sceneryId(id)||sceneryRetries.get(id)>performance.now())return null;
  let e=slots.get(id);
  if(e){
   if(fixed)e.fixed=true;
   else e.users++;
   return e;
  }
  e={id,fixed,users:fixed?0:1,root:null,resources:null,owned:[],pixels:0,originalPixels:0,last:0};
  e.ready=new Promise(resolve=>{e.done=resolve;});
  slots.set(id,e);sceneryModels.set(id,e.ready);waiting.push(e);
  dispatch();return e;
 }
 function acquire(id){
  const e=get(id,false);
  if(!e)return null;
  let live=true;
  return {ready:e.ready,release(){
   if(!live)return;
   live=false;e.users--;e.last=performance.now();
  }};
 }
 // Charge distinct GPU uploads plus geometry storage. Shared arrays count once.
 function footprint(e){
  let bytes=0;
  const buffers=new Set();
  for(const g of e.resources.geometries){
   for(const a of [g.index,...Object.values(g.attributes)])if(a)buffers.add(a.array.buffer);
  }
  for(const b of buffers)bytes+=b.byteLength;
  for(const t of e.resources.maps){
   const {width:w,height:h}=t.image||{};
   if(w&&h)bytes+=t.isCompressedTexture?t.mipmaps.reduce((n,m)=>n+16*Math.ceil(m.width/4)*Math.ceil(m.height/4),0):
    w*h*4*(t.generateMipmaps?4/3:1);
  }
  return Math.round(bytes);
 }
 function inventory(){
  return Array.from(slots.values(),e=>({id:e.id,state:!e.root?'loading':e.fixed?'shared':e.users?'near':'idle',
    users:e.users,bytes:e.bytes||0})).sort((a,b)=>b.bytes-a.bytes);
 }
 function trim(){
  const now=performance.now();
  const idle=[];
  let idlePixels=0,idleBytes=0;
  for(const e of slots.values())if(e.root&&!e.fixed&&!e.users){
   idle.push(e);idlePixels+=e.pixels;idleBytes+=e.bytes;
  }
  idle.sort((a,b)=>a.last-b.last);
  // A short memory of the last corner prevents a camera turn or a few
  // centimetres of backtracking from forcing a reload.
  const limit=(typeof QUALITY!=='undefined'&&(QUALITY.level===0||QUALITY.mobileAuto)?4:12)*1024**2;
  for(const e of idle){
   const keep=globalThis.CityTextures?.before?idlePixels<=limit&&now-e.last<8000:
    idleBytes<=limit&&now-e.last<2500;
   if(keep)break;
   idleBytes-=e.bytes;
   remove(e);dispose(e);idlePixels-=e.pixels;
  }
 }
 function stats(){
  let live=0,fixed=0,idle=0,pixels=0,originalPixels=0,instances=0;
  for(const e of slots.values()){
   instances+=e.users;
   if(!e.root)continue;
   if(e.fixed)fixed++;else if(e.users)live++;else idle++;
   pixels+=e.pixels;originalPixels+=e.originalPixels;
  }
  return {waiting:waiting.length,loading,live,fixed,idle,instances,released,skipped,downsized,pixels,originalPixels};
 }
 return {acquire,trim,stats,inventory,permanent:id=>get(id,true)?.ready||null};
})();

function requestScenery(id){return sceneryPool.permanent(id);}

// Unloading a location cancels the *attachment*, even when several other
// sites still await the same promise. The settlement cannot resurrect it.
function borrowScenery(owner,id,attach){
 if(owner.artLoan)return;
 const loan=sceneryPool.acquire(id);if(!loan)return;
 owner.artLoan=loan;
 loan.ready.then(template=>{
  if(owner.artLoan!==loan)return;
  if(!template){dropScenery(owner);return;}
  try{attach(template);}
  catch(error){dropScenery(owner);console.warn('Place scenery '+id,error);}
 });
}
function dropScenery(owner){
 const loan=owner.artLoan;
 if(!loan)return;
 owner.artLoan=null;loan.release();
}

function modelInstance(template,dims){
 const node=template.clone(true);
 const size=template.userData.dimensions;
 node.scale.set(dims[0]/size[0],dims[1]/size[1]*template.userData.heightScale,dims[2]/size[2]);
 return node;
}
