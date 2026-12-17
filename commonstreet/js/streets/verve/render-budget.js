/* High Verve preview. The main drawing buffer, AA samples, map texel
 * density, materials and simulation are independent of these decisions. */
globalThis.VerveFrame=(()=>{
 const full=!!globalThis.CityView?.full;
 if(!globalThis.VerveSite&&!full)return null;
 const T=THREE,area=new T.Box3(),view=new T.Frustum(),vp=new T.Matrix4();
 const candidates=[],crop=new T.Matrix4(),point=new T.Vector4();
 let sunAt=-Infinity,wetAt=-Infinity;
 const slots=new WeakMap(),stats={};
 const steadyPass=typeof qp!=='undefined'&&qp.get('spacing')==='even';
 function report(){return stats;}
 function measure(world,r,c,f){
  if(typeof qp==='undefined'||qp.get('probeFaces')!=='1')return;
  const eye=f?'glass':c===camera?'main':'road';
  const list=r.renderLists.get(world,0),bins=new Map();
  for(const {object:o,geometry:g,material:m,group}of [...list.opaque,...list.transparent]){
   if(!g?.attributes.position)continue;
   let parent=o;while(parent.parent&&parent.parent!==world)parent=parent.parent;
   const first=Math.max(g.drawRange.start,group?.start??0);
   const last=Math.min((g.index||g.attributes.position).count,g.drawRange.start+g.drawRange.count,
    group?group.start+group.count:Infinity);
   const tris=Math.max(0,(last-first)/3)*(o.isInstancedMesh?o.count:1);
   const label=[o.isSkinnedMesh?'skin':o.isInstancedMesh?'batch':m.transparent?'clear':'mesh',
    parent.name||o.name||parent.userData.personId||o.userData.partKind||m.type,m.name||m.map?.name||m.map?.image?.src?.split('/').pop()||m.id].join(' ').slice(0,72);
   const record=bins.get(label)||[label,0,0];
   record[1]+=Math.floor(tris);record[2]++;bins.set(label,record);
  }
  stats[eye]={origin:c.position.toArray().map(v=>Number(v.toFixed(2))),region:slots.get(c),
   draws:list.opaque.length+list.transparent.length,largest:[...bins.values()].sort((a,b)=>b[1]-a[1]).slice(0,15)};
 }
 function begin(c){
  view.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  candidates.length=0;
 }
 function collect(f){
  // Include the ends of both tracks, the recessed pane, and its transom.
  const {x,z}=f.center,n=f.normal;
  const w=f.half+.18,dx=Math.abs(n.z)*w+Math.abs(n.x)*.42,dz=Math.abs(n.x)*w+Math.abs(n.z)*.42;
  area.min.set(x-dx,(f.y0??.10)-.1,z-dz);area.max.set(x+dx,(f.h??3.76)+.1,z+dz);
  if(!view.intersectsBox(area))return false;
  candidates.push(f);
  return true;
 }
 function matches(a,b,e=.002){
  if(!a||!b)return false;
  const n=a.normal;
  return Math.abs(n.dot(b.normal))>.99999&&Math.abs(n.dot(a.center)-n.dot(b.center))<=e;
 }
 function sunlight(t,elapsed){
  if(full){
   // Preserve a moving local light and the first frame after a relocation.
   if(typeof helis!=='undefined'&&helis.some(h=>h.light.intensity>0))
    return !QUALITY.busy||elapsed<=0||elapsed>=.112;
   const fast=typeof player!=='undefined'&&Math.abs(player?.car?.speed||0)>6;
   return elapsed<=0||elapsed>=(fast ? .05 : .105);
  }
  // Keep the previous complete shadow transform and map together. A camera
  // cut, time discontinuity, or sun move always wins in CityView.prepare.
  // The whole peninsula can have three overlapping views. Keep the
  // sun transform fixed between complete maps, with motion invalidation.
  return elapsed>=(globalThis.CompactCity?1/16:1/30)-1e-5||elapsed<=0;
 }
 function lighting(t,refresh){sunAt=refresh?t:-Infinity;}
 function usePrevious(r,c,t,limit,radius=.82){
  return t>r.last&&t-r.last<limit&&r.eye.distanceToSquared(c.position)<radius*radius&&
   Math.abs(r.orientation.dot(c.quaternion))>.99940&&Math.abs(r.cam.fov-c.fov)<1.4&&r.cam.aspect===c.aspect;
 }
 function uptodate(r,c,t,limit,radius,film){
  return Math.abs(film-r.film)<.025&&usePrevious(r,c,t,limit,radius);
 }
 // For dry ground, only water and the wet strand can sample this texture.
 // Bound their reflection rows analytically, keeping the original viewport
 // and texel density. Near shore, in rain and for steep views use the
 // ordinary horizon window.
 function waterReach(r,c,film){
  if(film!==0||!r?.waterBounds?.length)return null;
  let distance=Infinity,rise=0;
  // renderReflection just fitted this frustum to the dry main view.
  // A fountain behind the eye cannot widen a distant sea reflection.
  // Include the complete box, 8 m of wet sand, 0.78 m of travel,
  // 2*acos(.9994) of rotation and up to 1.4 degrees of FOV drift.
  const guard=r.frustum instanceof T.Frustum&&c.isPerspectiveCamera&&c.aspect<=2.5&&
   c.fov>=24&&c.fov<=90&&c.zoom===1&&!c.view?.enabled&&!c.filmOffset;
  for(const b of r.waterBounds){
   const d=b.distanceToPoint(c.position);
   if(guard&&d>12&&!r.frustum.intersectsBox(b)){
    const margin=11+.14*(d+b.max.distanceTo(b.min)+8);
    area.copy(b).expandByScalar(margin);
    if(!r.frustum.intersectsBox(area))continue;
   }
   distance=Math.min(distance,d-8);
   rise=Math.max(rise,Math.abs(b.min.y),Math.abs(b.max.y));
  }
  if(!Number.isFinite(distance)||distance<96)return null;
  return {distance,rise:rise+2};
 }
 function distantRows(rc,h,band){
  const e=rc.matrixWorld.elements,p=rc.projectionMatrix.elements;
  if(!band||Math.abs(e[5])<.5||p[0]<=0||p[5]<=0)return null;
  // For every point visible to the main eye, the ratio of distance
  // to forward depth is bounded by the most oblique viewport corner.
  // Mirroring the receiver can shift it by at most twice its elevation.
  const {distance:d,rise}=band;
  const slope=Math.hypot(1,(1+Math.abs(p[8]))/p[0],(1+Math.abs(p[9]))/p[5]);
  const near=d/slope-2*rise;
  if(near<=1)return null;
  const k=.5*p[5]/e[5],mid=.5-.5*p[9]+k*e[9];
  // The largest shader offset is 0.06 of the full image. Allow
  // additional room for filtering and motion between captures.
  const span=Math.abs(k)*(rise+Math.abs(rc.position.y)+Math.abs(e[1])*(d+2*rise))/near+.086;
  const b=Math.max(0,Math.floor((mid-span)*h)-4),top=Math.min(h,Math.ceil((mid+span)*h)+4);
  return top>b+4&&top-b<h?{b,h:top-b}:null;
 }
 function wet(r,c,t){
  // A thin, broken film is dominated by the diffuse aggregate. Retain
  // the world-projected exposure longer until continuous puddles form.
  const film=climateUniforms.uWetness.value;
  const steady=r.eye.distanceToSquared(c.position)<.009&&Math.abs(r.orientation.dot(c.quaternion))>.99995;
  const exposure=film<.12?.123:film<.33?.093:steady?.095:.069;
  const updateSun=sunAt===t;
  if(full){
   const limit=steady?(film<.33?.155:.105):(film<.33?.108:.074);
   // The first wet road frame can need rows outside the dry sea band.
   const newlyWet=r.film===0&&film>0;
   if(QUALITY.busy&&!newlyWet&&uptodate(r,c,t,updateSun?.19:.126,1.1,film))return false;
   if(!newlyWet&&uptodate(r,c,t,limit+(updateSun?.016:0),film<.33?.78:.48,film))return false;
   r.film=film;wetAt=t;return true;
  }
  if(globalThis.CompactCity&&usePrevious(r,c,t,updateSun?.161:film<.3?.136:steady?.114:.097,1.32))return false;
  if(steadyPass&&updateSun&&usePrevious(r,c,t,film<.33?.172:.14,2.54))return false;
  if(usePrevious(r,c,t,exposure+(updateSun?.033:0),film<.33||updateSun?1.8:1.38))return false;
  wetAt=t;
  return true;
 }
 function glass(r,c,t,f,moved){
  if(!matches(f,r.front)||t<=r.last)return true;
  const shared=wetAt===t||sunAt===t;
  // A new facade must have its own capture, even if it is coplanar.
  if(full&&QUALITY.busy&&f===r.front&&usePrevious(r,c,t,shared?.196:.13,1.1))return false;
  if(full)return f!==r.front||!usePrevious(r,c,t,moved?.071:shared?.14:.105,.42);
  if(globalThis.CompactCity&&usePrevious(r,c,t,shared?.177:.116,1.37))return false;
  if(steadyPass&&shared&&usePrevious(r,c,t,.164,2.67))return false;
  if(!moved&&c.aspect===r.cam.aspect&&Math.abs(c.fov-r.cam.fov)<.25)return t-r.last>(shared?.151:.101);
  // Prefer a pane on a frame without a road or sun refresh. A different
  // plane or turning past the rim still refreshes without delay.
  return !usePrevious(r,c,t,shared?.109:.055,shared?1.87:1.22);
 }
 // Each vertex is in the original reflected camera's homogeneous UV
 // system. Only divide by w after clipping to the visible half-space.
 // A pane can cross behind the eye when walking past its edge.
 function windowFor(f,m,w,h){
  let x0=1,x1=0,y0=1,y1=0;
  const local=Array.from({length:8},()=>new T.Vector4());
  function include(q){
   const x=q.x/q.w,y=q.y/q.w;
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  const near=.001;
  for(const p of candidates){
   if(!matches(f,p,.8))continue;
   const {x,z}=p.center,n=p.normal;
   for(let i=0;i<8;i++){
    const d=(i&1?1:-1)*(p.half+.22),e=(i&2?1:-1)*.41;
    const y=i&4?(p.h??3.76)+.13:(p.y0??.10)-.13;
    const q=local[i].set(x+n.z*d+n.x*e,y,z-n.x*d+n.z*e,1).applyMatrix4(m);
    if(q.w>=near)include(q);
    for(let bit=1;bit<=4;bit*=2)if(i&bit){
     const a=local[i-bit];
     if((a.w>=near)!==(q.w>=near))include(point.copy(a).lerp(q,(near-a.w)/(q.w-a.w)));
    }
   }
  }
  if(!(x0<x1&&y0<y1))return null;
  // Guard both filtering and a small reprojection between refreshes. A
  // cropped render uses the same pixels as the full reflected image.
  const l=Math.max(0,Math.floor((x0-.04)*w)-3),b=Math.max(0,Math.floor((y0-.04)*h)-3);
  const r=Math.min(w,Math.ceil((x1+.04)*w)+3),t=Math.min(h,Math.ceil((y1+.04)*h)+3);
  if(l>=r||b>=t||(!l&&!b&&r===w&&t===h))return null;
  return {l,b,w:r-l,h:t-b};
 }
 // The virtual road eye sits below the lowest receiver. All valid
 // reflected rays aim above the true horizon. Clip only unused rows,
 // with padding for normal perturbation, lookup taps and filter support.
 function roadWindow(rc,w,h){
  if(rc.position.y>-.41)return null;
  const e=rc.matrixWorld.elements,p=rc.projectionMatrix.elements;
  if(!(e[5]<-.18&&p[5]>0&&p[0]>0))return null;
  const across=Math.abs(e[1])*(1+Math.abs(p[8]))/p[0];
  const end=.5+.5*((e[9]-across)*p[5]/e[5]-p[9]);
  const rows=Math.min(h,Math.ceil((end+.045)*h)+4);
  return rows<h&&rows>4?{l:0,b:0,w,h:rows}:null;
 }
 function fit(rc,rt,m,f){
  const W=rt.width,H=rt.height;
  const rows=full&&!f&&QUALITY.level===2&&typeof REFL!=='undefined'&&
   distantRows(rc,H,waterReach(REFL,camera,climateUniforms.uWetness.value));
  const box=f?windowFor(f,m,W,H):rows?{l:0,w:W,...rows}:roadWindow(rc,W,H);
  slots.set(rc,{W,H,...box,plane:f?[f.normal.x,f.normal.z,f.center.x,f.center.z,f.half]:null});
  if(!box)return;
  const {l,b,w,h}=box;
  crop.set(W/w,0,0,(W-2*l-w)/w,0,H/h,0,(H-2*b-h)/h,0,0,1,0,0,0,0,1);
  rc.projectionMatrix.premultiply(crop);
  rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
  const viewport=rt.viewport.clone();
  // Full clear before the viewport draw. The sampled matrix is still the
  // original one, and stale captures cannot bleed across the new boundary.
  rt.viewport.set(l,b,w,h);
  return ()=>rt.viewport.copy(viewport);
 }
 return {begin,collect,matches,sunlight,lighting,wet,glass,windowFor,roadWindow,waterReach,distantRows,fit,measure,report};
})();
