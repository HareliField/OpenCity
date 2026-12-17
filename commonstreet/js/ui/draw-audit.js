// Read only when requested by the local agent panel. Classify the last *main*
// list (no shadows or post passes). The frame meter spans all passes instead.
function auditSceneDraws(){
 const owners=new Map(),categories=new Map(),sources=new Map(),ranges=new Map();
 const mark=(o,label)=>{if(o)owners.set(o,label);};
 for(const c of cars)mark(c.mesh,'fleet');
 for(const a of [player,...peds,...cops,...guards,...gang,...departmentPeople])mark(a?.c?.root,'people');
 for(const a of CITY_FOREST.sectors)for(const group of a.lods)mark(group,'forest');
 for(const p of PROPS.list){mark(p.display,'detail props');mark(p.mesh,'street props');}
 for(const b of blocks){
  for(const mesh of b.partMeshes||[])mark(mesh,'construction');
  for(const r of b.proxies||[])mark(r.sector.mesh,'building shells');
  for(const mesh of b.suiteDoorBatches||[])mark(mesh,'room doors');
 }
 for(const m of BUILDING_FITTINGS.batches)mark(m,'room fittings');
 for(const f of INTERIORS.fixtures)mark(f.node,'legacy shop stalls');
 for(const [key,b] of StreetFurniture.batches)for(const mesh of b.meshes)mark(mesh,'new assemblies');
 for(const m of OUTDOOR_MODELS)mark(m.display,'outdoor models');
 for(const b of CITY_DETAIL.fallbacks.values())mark(b.mesh,'fallbacks');
 for(const data of Object.values(ACCESS.batches))for(const mesh of data)mark(mesh,'doors');
 function record(set,key,n,instances) {
  const old=set.get(key);
  if(old){old.calls++;old.triangles+=n;old.instances+=instances;}
  else set.set(key,{label:key,calls:1,triangles:n,instances});
 }
 function top(set,field='triangles',n=16){
  return [...set.values()].sort((a,b)=>b[field]-a[field]).slice(0,n);
 }
 function label(m){
  const name=m.name||m.map?.image?.currentSrc?.split('/').pop()||m.map?.name;
  return name||m.type+(m.color?' #'+m.color.getHexString():'');
 }
 const list=renderer.renderLists.get(scene,0);
 const center=new THREE.Vector3();
 for(const {object:o,geometry:g,material:m,group} of [...list.opaque,...list.transparent]){
  if(!o.isMesh)continue;
  let owner;
  for(let node=o;node;node=node.parent)if((owner=owners.get(node)))break;
  const instances=o.isInstancedMesh?(globalThis.VerveShells?.submitted(o)??globalThis.VerveFittingView?.submitted(o)??o.count):1;
  const n=(g.index||g.attributes.position)?.count;
  if(!n||!instances)continue;
  const lo=Math.max(g.drawRange.start,group?.start??0);
  const hi=Math.min(n,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  const tris=Math.max(0,Math.floor((hi-lo)/3))*instances;
  if(!tris)continue;
  const kind=owner||(o.isSkinnedMesh?'skinned':o.isInstancedMesh?'other instances':
   o.matrixAutoUpdate?'other meshes':'static');
  record(categories,kind,tris,instances);
  record(sources,kind+' / '+(o.userData?.partKind||label(m)),tris,instances);
  if(!o.isInstancedMesh&&!o.isSkinnedMesh){
   if(!g.boundingSphere)g.computeBoundingSphere();
   center.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
   const radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
   const d=center.distanceTo(camera.position)-radius;
   record(ranges,d<15?'0–15':d<40?'15–40':d<100?'40–100':d<200?'100–200':'>200',tris,1);
  }
 }
 const meshes=top(categories,'triangles',50);
 return {objects:scene.children.length,bodies:PH.w.bodies.length,awakeCars:PH.cars.filter(c=>c.body.sleepState!==2).length,
  texturePolicy:globalThis.CityTextures?.stats?.(),mobileAuto:!!QUALITY.mobileAuto,busy:!!QUALITY.busy,
  memory:{...renderer.info.memory},scenery:typeof sceneryPool==='undefined'?undefined:sceneryPool.stats(),main:{calls:meshes.reduce((n,r)=>n+r.calls,0),triangles:meshes.reduce((n,r)=>n+r.triangles,0)},
  categories:meshes,mostTriangles:top(sources),mostCalls:top(sources,'calls'),singleMeshRange:top(ranges)};
}
